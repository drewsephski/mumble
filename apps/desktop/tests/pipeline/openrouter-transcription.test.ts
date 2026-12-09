import { Effect } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("electron", () => ({ app: { isPackaged: false } }));
vi.mock("../../src/main/logger", () => {
  const log = { debug: vi.fn(), error: vi.fn(), info: vi.fn(), warn: vi.fn() };
  return { logger: { transcription: log, main: log, pipeline: log } };
});
vi.mock("../../src/utils/http-client", () => ({ getUserAgent: () => "test" }));
vi.mock("../../src/pipeline/utils/vad-audio-filter", () => ({
  extractSpeechFromVad: (audio: Float32Array) => ({ audio, segments: [] }),
}));

import {
  OPENROUTER_MAI_TRANSCRIBE,
  OPENROUTER_WHISPER_TURBO,
} from "../../src/constants/openrouter-models";
import { OpenRouterTranscriptionProvider } from "../../src/pipeline/providers/transcription/openrouter-provider";
import type { TranscribeContext } from "../../src/pipeline/core/pipeline-types";
import { encodeWav } from "../../src/pipeline/utils/wav";
import { projectionOf, rejectionOf } from "../helpers/error-projection";

const fetchMock = vi.fn<typeof fetch>();
const SIGNED_IN = {
  isAuthenticated: true,
  idToken: null,
  accessToken: null,
  refreshToken: null,
  expiresAt: null,
  userInfo: { sub: "user-1" },
};
let signedIn = false;
let accessToken = "account-token";
const FRAME = new Float32Array(512).fill(0.1);

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });
const requestBody = (call = 0) =>
  JSON.parse(fetchMock.mock.calls[call][1]?.body as string);
const context = (overrides: Partial<TranscribeContext> = {}) =>
  ({
    sessionId: "session-1",
    vocabulary: [],
    languages: ["en"],
    ...overrides,
  }) as TranscribeContext;

const open = (
  modelId: string = OPENROUTER_WHISPER_TURBO,
  apiKey: string | undefined = "test-key",
) => {
  const engine = new OpenRouterTranscriptionProvider({
    settingsService: {
      getOpenRouterConfig: async () => (apiKey ? { apiKey } : undefined),
      getModelProvidersConfig: async () =>
        apiKey ? { openRouter: { apiKey } } : undefined,
    },
    authService: {
      getAuthState: () => Effect.succeed(signedIn ? SIGNED_IN : null),
      getAccessToken: () => Effect.succeed(accessToken),
      refreshTokenIfNeeded: () =>
        Effect.sync(() => {
          accessToken = "renewed-token";
        }),
    },
  });
  return {
    engine,
    session: engine.openSession({ sessionId: "session-1", modelId }),
  };
};

const dictate = async (
  session: ReturnType<typeof open>["session"],
  ctx = context(),
) => {
  await session.transcribe({
    audioData: FRAME,
    speechProbability: 1,
    context: ctx,
  });
  return session.flush(ctx);
};

describe("OpenRouter transcription", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends a WAV with the language and the dictionary as Whisper's prompt", async () => {
    fetchMock.mockResolvedValue(
      reply(200, { text: " Hello Mumble. ", language: "English" }),
    );

    const result = await dictate(
      open().session,
      context({ vocabulary: ["Mumble"] }),
    );

    expect(result).toEqual({ text: "Hello Mumble.", detectedLanguage: "en" });
    const body = requestBody();
    expect(body).toMatchObject({
      model: OPENROUTER_WHISPER_TURBO,
      language: "en",
      provider: { order: ["groq"], allow_fallbacks: true },
    });
    expect(body.prompt).toContain("Mumble");
    expect(body).not.toHaveProperty("keyterms");
    const wav = Buffer.from(body.input_audio.data, "base64");
    expect(wav.toString("latin1", 0, 4)).toBe("RIFF");
    expect(wav.length).toBe(44 + FRAME.length * 2);
  });

  it("sends MAI keyterms, without the ones it would refuse the request for", async () => {
    fetchMock.mockResolvedValue(reply(200, { text: "ok" }));
    const words = Array.from({ length: 1100 }, (_, i) => `word${i}`);

    await dictate(
      open(OPENROUTER_MAI_TRANSCRIBE).session,
      context({ vocabulary: [...words, "x".repeat(51), "Siobhan"] }),
    );

    const { keyterms, prompt } = requestBody();
    expect(prompt).toBeUndefined();
    expect(keyterms).toHaveLength(1000);
    expect(keyterms.at(-1)).toBe("Siobhan");
    expect(keyterms.every((term: string) => term.length <= 50)).toBe(true);
  });

  it("detects the language when the model does not support the chosen one", async () => {
    fetchMock
      .mockResolvedValueOnce(
        reply(400, { error: { message: "Unsupported language: la" } }),
      )
      .mockResolvedValueOnce(reply(200, { text: "salve" }));

    const result = await dictate(
      open().session,
      context({ languages: ["la"] }),
    );

    expect(result.text).toBe("salve");
    expect(requestBody(0).language).toBe("la");
    expect(requestBody(1)).not.toHaveProperty("language");
  });

  it("retries one server error", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(502, {}))
      .mockResolvedValueOnce(reply(200, { text: "back" }));

    expect((await dictate(open().session)).text).toBe("back");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    [401, "User not found.", "OPENROUTER_KEY_REQUIRED"],
    [402, "Insufficient credits", "OPENROUTER_CREDITS_REQUIRED"],
    [403, "Key limit exceeded", "OPENROUTER_CREDITS_REQUIRED"],
    [429, "Rate limited", "OPENROUTER_BUSY"],
  ])("reports status %i as its own error", async (status, message, code) => {
    fetchMock.mockResolvedValue(reply(status, { error: { message } }));

    const error = await rejectionOf(dictate(open().session));

    expect(projectionOf(error).code).toBe(code);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fails on the first frame when no key is set", async () => {
    const { session } = open(OPENROUTER_WHISPER_TURBO, "");

    const error = await rejectionOf(
      session.transcribe({
        audioData: FRAME,
        speechProbability: 1,
        context: context(),
      }),
    );

    expect(projectionOf(error).code).toBe("OPENROUTER_KEY_REQUIRED");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends a piece after a long silence and joins the next one with a space", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(200, { text: "First." }))
      .mockResolvedValueOnce(reply(200, { text: "Second." }));
    const { session } = open();
    const ctx = context();
    const texts: string[] = [];
    for (let i = 0; i < 115; i++) {
      const { text } = await session.transcribe({
        audioData: FRAME,
        speechProbability: i < 20 ? 1 : 0,
        context: ctx,
      });
      if (text) texts.push(text);
    }
    texts.push((await dictate(session, ctx)).text);

    expect(texts.join("")).toBe("First. Second.");
  });

  it("returns nothing for a cancelled recording", async () => {
    const { session } = open();
    await session.transcribe({
      audioData: FRAME,
      speechProbability: 1,
      context: context(),
    });
    session.cancel();

    expect(await session.flush(context())).toEqual({ text: "" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("OpenRouter transcription with a Mumble account", () => {
  const authorization = (call: number) =>
    new Headers(fetchMock.mock.calls[call][1]?.headers).get("authorization");

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    process.env.MUMBLE_CLOUD_URL = "https://cloud.test/";
    signedIn = true;
    accessToken = "account-token";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.MUMBLE_CLOUD_URL;
    signedIn = false;
  });

  it("sends the recording to Mumble Cloud with the account's token", async () => {
    fetchMock.mockResolvedValue(reply(200, { text: "Hello." }));

    await dictate(open(OPENROUTER_WHISPER_TURBO, "").session);

    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://cloud.test/v1/audio/transcriptions",
    );
    expect(authorization(0)).toBe("Bearer account-token");
  });

  it("prefers the user's own key, and never sends it to Mumble Cloud", async () => {
    fetchMock.mockResolvedValue(reply(200, { text: "Hello." }));

    await dictate(open().session);

    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://openrouter.ai/api/v1/audio/transcriptions",
    );
    expect(authorization(0)).toBe("Bearer test-key");
  });

  it("renews a refused token once", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(401, { error: { message: "expired" } }))
      .mockResolvedValueOnce(reply(200, { text: "Hello." }));

    const result = await dictate(open(OPENROUTER_WHISPER_TURBO, "").session);

    expect(result.text).toBe("Hello.");
    expect(authorization(1)).toBe("Bearer renewed-token");
  });

  it.each([
    [401, "AUTH_REQUIRED"],
    [402, "RATE_LIMIT_EXCEEDED"],
    [429, "OPENROUTER_BUSY"],
  ])("explains a %i from Mumble Cloud", async (status, code) => {
    fetchMock.mockImplementation(async () =>
      reply(status, { error: { code: "refused", message: "refused" } }),
    );

    const error = await rejectionOf(
      dictate(open(OPENROUTER_WHISPER_TURBO, "").session),
    );

    expect(projectionOf(error).code).toBe(code);
  });

  it("asks for a sign-in on the first frame when signed out", async () => {
    signedIn = false;
    const { session } = open(OPENROUTER_WHISPER_TURBO, "");

    const error = await rejectionOf(
      session.transcribe({
        audioData: FRAME,
        speechProbability: 1,
        context: context(),
      }),
    );

    expect(projectionOf(error).code).toBe("AUTH_REQUIRED");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("encodeWav", () => {
  it("writes the sizes and sample rate that match the samples", () => {
    const wav = encodeWav(new Float32Array(100), 16000);
    expect(wav.readUInt32LE(4)).toBe(wav.length - 8);
    expect(wav.readUInt32LE(24)).toBe(16000);
    expect(wav.readUInt32LE(40)).toBe(200);
  });
});
