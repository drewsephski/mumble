import {
  MAX_KEYTERMS,
  MAX_KEYTERM_LENGTH,
  OPENROUTER_MAI_TRANSCRIBE,
} from "../../../constants/openrouter-models";
import {
  AVAILABLE_LANGUAGES,
  baseLanguageCode,
  languageNameWithoutFlag,
} from "../../../constants/languages";
import { logger } from "../../../main/logger";
import type { OpenRouterAccess } from "../../../services/openrouter-access";
import {
  AuthenticationRequired,
  NetworkFailure,
  OpenRouterRefused,
  RateLimited,
  ServerRejected,
} from "../../../types/errors";
import { getUserAgent } from "../../../utils/http-client";
import type {
  TranscribeContext,
  TranscriptionOutput,
} from "../../core/pipeline-types";
import { encodeWav } from "../../utils/wav";
import { buildWhisperPrompt } from "./whisper-prompt";

const BASE_TIMEOUT_MS = 20_000;
const RETRY_DELAY_MS = 300;

export interface OpenRouterTranscriptionRequest {
  access: OpenRouterAccess;
  modelId: string;
  audio: Float32Array;
  sampleRate: number;
  context: TranscribeContext;
  /** Aborts when the recording is cancelled or the engine is disposed. */
  signal: AbortSignal;
}

/**
 * Terms for a model with a real dictionary. The list arrives least important
 * first, so the end is kept when there are too many.
 */
export const keytermsFrom = (vocabulary: readonly string[] = []): string[] => {
  const terms = vocabulary
    .map((word) => word.replace(/\s+/g, " ").trim())
    .filter((word) => word.length > 0 && word.length <= MAX_KEYTERM_LENGTH);
  return [...new Set(terms)].slice(-MAX_KEYTERMS);
};

/** The one configured language, or undefined to let the model detect it. */
const requestLanguage = (
  languages: readonly string[] | undefined,
): string | undefined => {
  if (languages?.length !== 1) {
    return undefined;
  }
  const code = baseLanguageCode(languages[0]);
  // "jw" is Whisper's old name for Javanese; the hosted models use "jv".
  return code === "jw" ? "jv" : code;
};

/** Hosts name the detected language either "en" or "English". */
const detectedLanguageCode = (language: unknown): string | undefined => {
  if (typeof language !== "string" || !language.trim()) {
    return undefined;
  }
  const value = language.trim().toLowerCase();
  if (value === "jv" || value === "javanese") {
    return "jw";
  }
  return AVAILABLE_LANGUAGES.find(
    ({ value: code }) =>
      code !== "auto" &&
      (code === value || languageNameWithoutFlag(code).toLowerCase() === value),
  )?.value;
};

const modelOptions = (
  modelId: string,
  context: TranscribeContext,
): Record<string, unknown> => {
  if (modelId === OPENROUTER_MAI_TRANSCRIBE) {
    const keyterms = keytermsFrom(context.vocabulary);
    return keyterms.length > 0 ? { keyterms } : {};
  }
  const prompt = buildWhisperPrompt({
    vocabulary: context.vocabulary,
    previousTranscription: context.aggregatedTranscription,
    beforeText:
      context.accessibilityContext?.context?.textSelection?.preSelectionText,
  });
  return {
    ...(prompt && { prompt }),
    // Groq is the fastest host and the only one that uses the prompt. The
    // others take over when it is down.
    provider: { order: ["groq"], allow_fallbacks: true },
  };
};

const errorMessageFrom = (body: string): string => {
  try {
    const message = (JSON.parse(body) as { error?: { message?: unknown } })
      .error?.message;
    if (typeof message === "string") {
      return message;
    }
  } catch {
    // Not JSON: a proxy or gateway page.
  }
  return "No error message";
};

const toFailure = (status: number, message: string) => {
  const text = `OpenRouter transcription failed (${status}): ${message}`;
  if (status === 401) {
    return new OpenRouterRefused({
      message: text,
      reason: "key",
      httpStatus: status,
    });
  }
  // A key's own spending limit comes back as 403.
  if (status === 402 || (status === 403 && /limit/i.test(message))) {
    return new OpenRouterRefused({
      message: text,
      reason: "credits",
      httpStatus: status,
    });
  }
  if (status === 429) {
    return new OpenRouterRefused({
      message: text,
      reason: "busy",
      httpStatus: status,
    });
  }
  return new ServerRejected({ message: text, meta: { httpStatus: status } });
};

/** Mumble Cloud's answers: its own sign-in and limits, not OpenRouter's. */
const toAccountFailure = (status: number, message: string) => {
  const text = `Mumble Cloud transcription failed (${status}): ${message}`;
  const meta = { httpStatus: status };
  switch (status) {
    case 401:
      return new AuthenticationRequired({ message: text, meta });
    case 402: // this month's limit
      return new RateLimited({ message: text, meta });
    case 429:
      return new OpenRouterRefused({
        message: text,
        reason: "busy",
        httpStatus: status,
      });
    default:
      return new ServerRejected({ message: text, meta });
  }
};

const delay = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    signal.addEventListener("abort", finish, { once: true });
  });

/**
 * Transcribe one piece of speech. A dropped connection or a server error is
 * tried once more; a timeout is not, because the user has waited long enough
 * and the recording stays in History.
 */
export async function transcribeWithOpenRouter(
  request: OpenRouterTranscriptionRequest,
): Promise<TranscriptionOutput> {
  const { access, modelId, audio, sampleRate, context, signal } = request;
  const audioMs = (audio.length / sampleRate) * 1000;
  const timeout = AbortSignal.timeout(BASE_TIMEOUT_MS + audioMs / 2);
  const requestSignal = AbortSignal.any([signal, timeout]);
  const payload: Record<string, unknown> = {
    model: modelId,
    input_audio: {
      data: encodeWav(audio, sampleRate).toString("base64"),
      format: "wav",
    },
    // The plain format leaves out the detected language.
    response_format: "verbose_json",
    ...modelOptions(modelId, context),
  };
  const language = requestLanguage(context.languages);
  if (language) {
    payload.language = language;
  }

  let token = await access.getToken();
  let renewed = false;
  let retried = false;
  for (;;) {
    let status: number;
    let body: string;
    try {
      const response = await fetch(`${access.baseUrl}/audio/transcriptions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": getUserAgent(),
        },
        body: JSON.stringify(payload),
        signal: requestSignal,
      });
      status = response.status;
      body = await response.text();
    } catch (error) {
      if (!requestSignal.aborted && !retried) {
        retried = true;
        logger.transcription.warn("OpenRouter connection failed, retrying", {
          error,
        });
        await delay(RETRY_DELAY_MS, requestSignal);
        continue;
      }
      throw new NetworkFailure({
        message:
          timeout.aborted && !signal.aborted
            ? "OpenRouter transcription timed out"
            : "OpenRouter transcription request failed",
        cause: error,
      });
    }

    if (status >= 200 && status < 300) {
      let result: { text?: unknown; language?: unknown };
      try {
        result = JSON.parse(body);
      } catch {
        result = {};
      }
      if (typeof result.text !== "string") {
        throw new ServerRejected({
          message: "OpenRouter returned a transcription without text",
          meta: { httpStatus: status },
        });
      }
      return {
        text: result.text.trim(),
        detectedLanguage: detectedLanguageCode(result.language),
      };
    }

    const message = errorMessageFrom(body);
    // Each model supports its own set of languages. Without the hint it still
    // detects what was spoken.
    if (status === 400 && payload.language && /language/i.test(message)) {
      logger.transcription.warn(
        "Language not supported by the speech model, detecting it instead",
        { modelId, language: payload.language },
      );
      delete payload.language;
      continue;
    }
    if (status >= 500 && !retried) {
      retried = true;
      logger.transcription.warn("OpenRouter server error, retrying", {
        status,
        message,
      });
      await delay(RETRY_DELAY_MS, requestSignal);
      continue;
    }
    if (access.source === "account") {
      if (status === 401 && !renewed) {
        renewed = true;
        token = await access.getToken({ renew: true });
        continue;
      }
      throw toAccountFailure(status, message);
    }
    throw toFailure(status, message);
  }
}
