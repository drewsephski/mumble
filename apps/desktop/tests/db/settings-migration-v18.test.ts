import { describe, expect, it } from "vitest";
import {
  CURRENT_SETTINGS_VERSION,
  migrateSettings,
} from "../../src/db/settings-migrations";
import { migrateToV18 } from "../../src/db/settings-migrations/v18";

const WHISPER_TURBO =
  "system-openrouter::speech::openai/whisper-large-v3-turbo";
const CLEANUP = "system-openrouter::language::anthropic/claude-haiku-5.5";

describe("migrateToV18", () => {
  it("gives an install without a speech model OpenRouter speech and cleanup", () => {
    const migrated = migrateToV18({
      formatterConfig: { enabled: false },
      modelProvidersConfig: { defaultSpeechModel: "" },
    });

    expect(migrated.modelProvidersConfig?.defaultSpeechModel).toBe(
      WHISPER_TURBO,
    );
    expect(migrated.formatterConfig).toEqual({
      enabled: true,
      modelId: CLEANUP,
      fallbackModelId: CLEANUP,
    });
  });

  it("changes nothing for an install with a speech model", () => {
    const settings = {
      formatterConfig: { enabled: false },
      modelProvidersConfig: {
        defaultSpeechModel: "system-local-whisper::speech::whisper-medium",
      },
    };
    expect(migrateToV18(settings)).toEqual(settings);
  });

  it("keeps a formatting model that was already picked", () => {
    const formatterConfig = {
      enabled: false,
      modelId: "system-ollama::language::other",
    };
    expect(migrateToV18({ formatterConfig }).formatterConfig).toEqual(
      formatterConfig,
    );
  });

  it("is registered as the current migration", () => {
    expect(CURRENT_SETTINGS_VERSION).toBe(18);
    expect(
      migrateSettings({}, 17).modelProvidersConfig?.defaultSpeechModel,
    ).toBe(WHISPER_TURBO);
  });
});
