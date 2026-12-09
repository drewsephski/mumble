import { z } from "zod";

const BASE_URL = "https://openrouter.ai/api/v1";

const WHISPER_TURBO = "openai/whisper-large-v3-turbo";
const MAI_TRANSCRIBE = "microsoft/mai-transcribe-2.5";
const CLEANUP_MODEL = "anthropic/claude-haiku-5.5";

// The highest price of each model on any of its hosts, rounded up. Used only
// to book a request's cost before OpenRouter reports the real one.
const SPEECH_USD_PER_HOUR: Record<string, number> = {
  [WHISPER_TURBO]: 0.05,
  [MAI_TRANSCRIBE]: 0.12,
};
const CLEANUP_INPUT_USD_PER_TOKEN = 0.1e-6;
const CLEANUP_OUTPUT_USD_PER_TOKEN = 0.5e-6;
/** Some hosts bill at least this much audio. */
const MIN_BILLED_SECONDS = 10;

const WAV_HEADER_BYTES = 44;
const BYTES_PER_SECOND = 16_000 * 2;
/** The app cuts a recording into pieces of at most two minutes. */
const MAX_AUDIO_SECONDS = 130;

/** Seconds of a 16 kHz mono 16-bit WAV file, or null for anything else. */
export function wavSeconds(wav: Buffer): number | null {
  const isExpected =
    wav.length > WAV_HEADER_BYTES &&
    wav.toString("latin1", 0, 4) === "RIFF" &&
    wav.toString("latin1", 8, 16) === "WAVEfmt " &&
    wav.readUInt16LE(20) === 1 &&
    wav.readUInt16LE(22) === 1 &&
    wav.readUInt32LE(24) === 16_000 &&
    wav.readUInt16LE(34) === 16;
  return isExpected ? (wav.length - WAV_HEADER_BYTES) / BYTES_PER_SECOND : null;
}

// Requests are rebuilt from the fields below, so nothing else a client sends
// reaches OpenRouter: no other model, no tools, no web search.
const speechRequest = z
  .object({
    model: z.enum([WHISPER_TURBO, MAI_TRANSCRIBE]),
    input_audio: z.object({ data: z.string(), format: z.literal("wav") }),
    language: z
      .string()
      .regex(/^[a-z]{2,3}$/)
      .optional(),
    prompt: z.string().max(896).optional(),
    keyterms: z.array(z.string().min(1).max(50)).max(1000).optional(),
  })
  .transform((request, ctx) => {
    const audio = Buffer.from(request.input_audio.data, "base64");
    const seconds = wavSeconds(audio);
    if (seconds === null || seconds > MAX_AUDIO_SECONDS) {
      ctx.addIssue("input_audio must be a short 16 kHz mono WAV file");
      return z.NEVER;
    }
    const isWhisper = request.model === WHISPER_TURBO;
    return {
      path: "/audio/transcriptions",
      maxCostUsd:
        (Math.max(seconds, MIN_BILLED_SECONDS) / 3600) *
        SPEECH_USD_PER_HOUR[request.model]!,
      body: {
        model: request.model,
        input_audio: { data: audio.toString("base64"), format: "wav" },
        response_format: "verbose_json",
        ...(request.language && { language: request.language }),
        ...(isWhisper && request.prompt && { prompt: request.prompt }),
        ...(isWhisper && {
          provider: { order: ["groq"], allow_fallbacks: true },
        }),
        ...(!isWhisper &&
          request.keyterms?.length && { keyterms: request.keyterms }),
      } as Record<string, unknown>,
    };
  });

const textContent = z.union([
  z.string(),
  z
    .array(z.object({ type: z.literal("text"), text: z.string() }))
    .transform((parts) => parts.map((part) => part.text).join("")),
]);

const cleanupRequest = z
  .object({
    model: z.literal(CLEANUP_MODEL),
    messages: z
      .array(
        z.object({
          role: z.enum(["system", "user", "assistant"]),
          content: textContent,
        }),
      )
      .min(1)
      .max(10),
    temperature: z.number().min(0).max(1).optional(),
    max_tokens: z.number().int().min(1).max(5000).default(5000),
  })
  .transform((request) => {
    const characters = request.messages.reduce(
      (total, message) => total + message.content.length,
      0,
    );
    return {
      path: "/chat/completions",
      // At most one token per character in practice, usually far fewer.
      maxCostUsd:
        characters * CLEANUP_INPUT_USD_PER_TOKEN +
        request.max_tokens * CLEANUP_OUTPUT_USD_PER_TOKEN,
      body: {
        model: request.model,
        messages: request.messages,
        max_tokens: request.max_tokens,
        reasoning: { effort: "none" },
        ...(request.temperature !== undefined && {
          temperature: request.temperature,
        }),
      } as Record<string, unknown>,
    };
  });

export const requestSchemas = {
  speech: speechRequest,
  cleanup: cleanupRequest,
};

export interface UpstreamRequest {
  path: string;
  maxCostUsd: number;
  body: Record<string, unknown>;
}

export interface UpstreamResponse {
  status: number;
  body: unknown;
  /** What OpenRouter charged, when it said so. */
  costUsd?: number;
}

const TIMEOUT_MS = 90_000;

export async function callOpenRouter(
  apiKey: string,
  { path, body }: UpstreamRequest,
  signal: AbortSignal,
): Promise<UpstreamResponse> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  const parsed: unknown = await response.json().catch(() => null);
  const cost = (parsed as { usage?: { cost?: unknown } } | null)?.usage?.cost;
  return {
    status: response.status,
    body: parsed,
    ...(typeof cost === "number" && cost >= 0 && { costUsd: cost }),
  };
}
