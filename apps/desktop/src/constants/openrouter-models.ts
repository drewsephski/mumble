/** Speech models the app calls through OpenRouter with the user's own key. */
export const OPENROUTER_WHISPER_TURBO = "openai/whisper-large-v3-turbo";
export const OPENROUTER_MAI_TRANSCRIBE = "microsoft/mai-transcribe-2.5";

/** The speech model of a new install. */
export const DEFAULT_SPEECH_MODEL = OPENROUTER_WHISPER_TURBO;

/** OpenRouter rejects a request with more `keyterms` than this. */
export const MAX_KEYTERMS = 1000;

/** MAI rejects the whole request when one term is longer than this. */
export const MAX_KEYTERM_LENGTH = 50;

const OPENROUTER_SPEECH_MODELS: readonly string[] = [
  OPENROUTER_WHISPER_TURBO,
  OPENROUTER_MAI_TRANSCRIBE,
];

export const isOpenRouterSpeechModel = (
  modelId: string | null | undefined,
): boolean => !!modelId && OPENROUTER_SPEECH_MODELS.includes(modelId);

/** The language model that cleans up transcripts unless the user picks one. */
export const DEFAULT_CLEANUP_MODEL = {
  id: "anthropic/claude-haiku-5.5",
  name: "Claude Haiku 5.5",
} as const;
