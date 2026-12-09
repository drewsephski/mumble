import type { AppSettingsData } from "../schema";
import {
  DEFAULT_CLEANUP_MODEL,
  DEFAULT_SPEECH_MODEL,
} from "../../constants/openrouter-models";
import {
  getOpenRouterLanguageModelSelectionKey,
  getSpeechModelSelectionKey,
} from "../../utils/model-selection";

// v17 -> v18: speech-to-text runs through OpenRouter by default. Installs
// that never picked a speech model get the default one, and transcript cleanup
// when no formatting model was picked either. Installs with a speech model keep
// everything as it is, so text from a local model never starts going online.
export function migrateToV18(data: unknown): AppSettingsData {
  const oldData = data as AppSettingsData;
  if (oldData.modelProvidersConfig?.defaultSpeechModel) {
    return oldData;
  }

  const cleanupModel = getOpenRouterLanguageModelSelectionKey(
    DEFAULT_CLEANUP_MODEL.id,
  );
  return {
    ...oldData,
    formatterConfig: oldData.formatterConfig?.modelId
      ? oldData.formatterConfig
      : {
          enabled: true,
          modelId: cleanupModel,
          fallbackModelId: cleanupModel,
        },
    modelProvidersConfig: {
      ...oldData.modelProvidersConfig,
      defaultSpeechModel: getSpeechModelSelectionKey(DEFAULT_SPEECH_MODEL),
    },
  };
}
