import { AVAILABLE_MODELS } from "../constants/models";
import {
  MAX_KEYTERMS,
  MAX_KEYTERM_LENGTH,
  OPENROUTER_MAI_TRANSCRIBE,
} from "../constants/openrouter-models";
import {
  MAX_PREVIOUS_CONTEXT_BYTES,
  MAX_PROMPT_BYTES,
  utf8ByteLength,
} from "../pipeline/providers/transcription/whisper-prompt";
import { MAX_VOCABULARY_HINTS } from "./vocabulary-hints";

/**
 * How many dictionary words a speech model can use. The words come least
 * important first, as `selectVocabularyHints` returns them.
 */
export function countUsableWords(
  modelId: string,
  words: readonly string[],
): number {
  if (modelId === OPENROUTER_MAI_TRANSCRIBE) {
    return Math.min(
      words.filter((word) => word.length <= MAX_KEYTERM_LENGTH).length,
      MAX_KEYTERMS,
    );
  }
  if (modelId === "amical-cloud") {
    return Math.min(words.length, MAX_VOCABULARY_HINTS);
  }
  if (AVAILABLE_MODELS.find(({ id }) => id === modelId)?.type !== "whisper") {
    return 0;
  }

  // Whisper reads the words in a short prompt that also holds the end of the
  // previous text, after ". ".
  let remaining = MAX_PROMPT_BYTES - MAX_PREVIOUS_CONTEXT_BYTES - 2;
  let count = 0;
  for (const word of [...words].reverse()) {
    remaining -= utf8ByteLength(word) + (count > 0 ? 2 : 0);
    if (remaining < 0) break;
    count++;
  }
  return count;
}
