import fs from "node:fs";
import path from "node:path";
import { Effect } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ModelService } from "../../src/services/model-service";
import { createTestDatabase, type TestDatabase } from "../helpers/test-db";
import { setTestDatabase } from "../setup";

const AMICAL_CLOUD = "system-amical::speech::amical-cloud";

/** Starts the model service on settings that use Amical Cloud, signed in. */
const start = async (downloaded: boolean) => {
  let speechModel: string | undefined = AMICAL_CLOUD;
  let formatter: Record<string, unknown> = {
    enabled: true,
    modelId: AMICAL_CLOUD,
  };
  const settings = {
    getDefaultSpeechModel: async () => speechModel,
    setDefaultSpeechModel: async (value?: string) => {
      speechModel = value;
    },
    getFormatterConfig: async () => formatter,
    setFormatterConfig: async (value: Record<string, unknown>) => {
      formatter = value;
    },
    getDefaultLanguageModel: async () => undefined,
    getDefaultEmbeddingModel: async () => undefined,
  };
  const auth = { isAuthenticated: () => Effect.succeed(true), on: vi.fn() };
  const service = new (ModelService as unknown as new (
    settings: unknown,
    auth: unknown,
  ) => ModelService)(settings, auth);
  const internals = service as unknown as {
    modelsDirectory: string;
    initialize(): Promise<void>;
  };
  const file = path.join(internals.modelsDirectory, "ggml-large-v3-turbo.bin");
  fs.rmSync(file, { force: true });
  if (downloaded) fs.writeFileSync(file, "model");
  try {
    await internals.initialize();
  } finally {
    fs.rmSync(file, { force: true });
  }
  return { model: await service.getSelectedModel(), formatter };
};

describe("starting on settings that use Amical Cloud, signed in", () => {
  let testDb: TestDatabase;

  beforeEach(async () => {
    testDb = await createTestDatabase();
    setTestDatabase(testDb.db as never);
    vi.stubEnv("MUMBLE_CLOUD_URL", "");
    vi.stubGlobal("__BUNDLED_API_ENDPOINT", "");
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    await testDb.close();
  });

  it("switches to the downloaded model when this build has no Amical servers", async () => {
    vi.stubEnv("API_ENDPOINT", "");

    const { model, formatter } = await start(true);

    expect(model).toBe("whisper-large-v3-turbo");
    expect(formatter.modelId).toBeUndefined();
  });

  it("switches to the default model when nothing is downloaded", async () => {
    vi.stubEnv("API_ENDPOINT", "");

    expect((await start(false)).model).toBe("openai/whisper-large-v3-turbo");
  });

  it("stays on Amical Cloud when this build has its servers", async () => {
    vi.stubEnv("API_ENDPOINT", "https://api.example.com");

    expect((await start(true)).model).toBe("amical-cloud");
  });
});
