import {
  DEFAULT_SPEECH_MODEL,
  isOpenRouterSpeechModel,
} from "../../../constants/openrouter-models";
import { logger } from "../../../main/logger";
import {
  findOpenRouterAccess,
  openRouterAccessRequired,
  type OpenRouterAccess,
  type OpenRouterAccessDependencies,
} from "../../../services/openrouter-access";
import {
  CloudDisposed,
  NetworkFailure,
  isDictationError,
} from "../../../types/errors";
import type {
  OpenTranscriptionSessionOptions,
  TranscribeContext,
  TranscribeParams,
  TranscriptionEngine,
  TranscriptionOutput,
  TranscriptionProviderSession,
} from "../../core/pipeline-types";
import { extractSpeechFromVad } from "../../utils/vad-audio-filter";
import { transcribeWithOpenRouter } from "./openrouter-transcription-client";

const SAMPLE_RATE = 16000;
const FRAME_SIZE = 512; // 32ms at 16kHz
const FRAME_MS = (FRAME_SIZE / SAMPLE_RATE) * 1000;
const SPEECH_PROBABILITY_THRESHOLD = 0.2;
const MIN_AUDIO_MS = 500;
/** A silence this long ends a piece at any length. */
const LONG_SILENCE_MS = 3000;
/** From this length on, a piece ends at the next short pause... */
const PREFERRED_PIECE_MS = 30_000;
const SHORT_PAUSE_MS = 500;
/** ...and at this length it ends even in the middle of speech. */
const MAX_PIECE_MS = 120_000;

// Scripts that are written without spaces between words.
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}　-〿＀-￯]/u;

/** The service joins pieces without a separator, so a later piece brings its
 * own space, except between scripts that do not use one. */
const spaceBefore = (previousText: string, text: string): string => {
  const last = [...previousText].at(-1);
  if (!last || !text) {
    return "";
  }
  return UNSPACED.test(last) || UNSPACED.test([...text][0]) ? "" : " ";
};

class OpenRouterProviderSession implements TranscriptionProviderSession {
  readonly name = "openrouter";

  private frames: Float32Array[] = [];
  private speechProbabilities: number[] = [];
  private silentFrames = 0;
  private lastText = "";
  private readonly cancellation = new AbortController();

  constructor(
    readonly sessionId: string,
    private readonly modelId: string,
    private readonly access: Promise<OpenRouterAccess>,
    private readonly engineSignal: AbortSignal,
  ) {}

  async transcribe(params: TranscribeParams): Promise<TranscriptionOutput> {
    const { audioData, speechProbability = 1, context } = params;
    if (this.cancellation.signal.aborted) {
      return { text: "" };
    }
    this.assertAvailable();
    // Fail on the first frame when there is no key or account, not after the
    // user has dictated.
    const access = await this.access;

    this.frames.push(audioData);
    this.speechProbabilities.push(speechProbability);
    this.silentFrames =
      speechProbability > SPEECH_PROBABILITY_THRESHOLD
        ? 0
        : this.silentFrames + 1;

    return this.isPieceComplete()
      ? this.transcribePiece(access, context)
      : { text: "" };
  }

  async flush(
    context: TranscribeContext,
    signal?: AbortSignal,
  ): Promise<TranscriptionOutput> {
    if (
      this.cancellation.signal.aborted ||
      signal?.aborted ||
      this.frames.length === 0
    ) {
      return { text: "" };
    }
    this.assertAvailable();
    return this.transcribePiece(await this.access, context, signal);
  }

  cancel(): void {
    this.cancellation.abort();
    this.resetBuffers();
  }

  private assertAvailable(): void {
    if (this.engineSignal.aborted) {
      throw new CloudDisposed({
        message: "OpenRouter transcription engine has been disposed",
      });
    }
  }

  private isPieceComplete(): boolean {
    const audioMs = this.frames.length * FRAME_MS;
    const silenceMs = this.silentFrames * FRAME_MS;
    return (
      (audioMs >= MIN_AUDIO_MS && silenceMs > LONG_SILENCE_MS) ||
      (audioMs >= PREFERRED_PIECE_MS && silenceMs >= SHORT_PAUSE_MS) ||
      audioMs >= MAX_PIECE_MS
    );
  }

  private async transcribePiece(
    access: OpenRouterAccess,
    context: TranscribeContext,
    flushSignal?: AbortSignal,
  ): Promise<TranscriptionOutput> {
    // Detach the piece before the request, so later frames start a new one.
    const { audio } = extractSpeechFromVad(
      this.joinFrames(),
      this.speechProbabilities,
    );
    this.resetBuffers();
    if (audio.length === 0) {
      return { text: "" };
    }

    const signal = AbortSignal.any([
      this.cancellation.signal,
      this.engineSignal,
      ...(flushSignal ? [flushSignal] : []),
    ]);
    const startedAt = performance.now();
    try {
      const result = await transcribeWithOpenRouter({
        access,
        modelId: this.modelId,
        audio,
        sampleRate: SAMPLE_RATE,
        context,
        signal,
      });
      if (signal.aborted) {
        return { text: "" };
      }
      logger.transcription.info("OpenRouter transcription completed", {
        sessionId: this.sessionId,
        modelId: this.modelId,
        audioMs: Math.round((audio.length / SAMPLE_RATE) * 1000),
        durationMs: Math.round(performance.now() - startedAt),
        textLength: result.text.length,
      });
      const text = spaceBefore(this.lastText, result.text) + result.text;
      this.lastText = result.text || this.lastText;
      return { ...result, text };
    } catch (error) {
      if (signal.aborted) {
        return { text: "" };
      }
      logger.transcription.error("OpenRouter transcription failed", {
        sessionId: this.sessionId,
        modelId: this.modelId,
        error,
      });
      throw isDictationError(error)
        ? error
        : new NetworkFailure({
            message: "OpenRouter transcription failed",
            cause: error,
          });
    }
  }

  private joinFrames(): Float32Array {
    const joined = new Float32Array(
      this.frames.reduce((total, frame) => total + frame.length, 0),
    );
    let offset = 0;
    for (const frame of this.frames) {
      joined.set(frame, offset);
      offset += frame.length;
    }
    return joined;
  }

  private resetBuffers(): void {
    this.frames = [];
    this.speechProbabilities = [];
    this.silentFrames = 0;
  }
}

/**
 * Speech-to-text through OpenRouter, with the user's own key or their Mumble
 * account. There is nothing to load or keep open: each session collects its
 * audio and sends it in pieces cut at pauses.
 */
export class OpenRouterTranscriptionProvider implements TranscriptionEngine {
  readonly name = "openrouter";

  private readonly disposal = new AbortController();

  constructor(private readonly dependencies: OpenRouterAccessDependencies) {}

  openSession(
    options: OpenTranscriptionSessionOptions,
  ): TranscriptionProviderSession {
    if (this.disposal.signal.aborted) {
      throw new CloudDisposed({
        message: "OpenRouter transcription engine has been disposed",
      });
    }
    // Read once per session, so a settings change never splits a recording.
    const access = this.findAccess();
    void access.catch(() => undefined);
    return new OpenRouterProviderSession(
      options.sessionId,
      options.modelId && isOpenRouterSpeechModel(options.modelId)
        ? options.modelId
        : DEFAULT_SPEECH_MODEL,
      access,
      this.disposal.signal,
    );
  }

  async dispose(): Promise<void> {
    this.disposal.abort();
  }

  private async findAccess(): Promise<OpenRouterAccess> {
    const access = await findOpenRouterAccess(this.dependencies);
    if (!access) throw openRouterAccessRequired();
    return access;
  }
}
