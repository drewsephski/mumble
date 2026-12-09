import type { Vocabulary } from "../db/schema";

/**
 * Max dictionary words sent to the language model that cleans up a transcript,
 * and to Amical Cloud, so that the prompt stays bounded. Storage and UI are
 * uncapped; a speech model may take more (see dictionary-usage.ts).
 */
export const MAX_VOCABULARY_HINTS = 200;

/**
 * Pick the vocabulary entries to send as hints during transcription. Filters
 * out replacement-mode entries (those run through the post-format
 * `applyTextReplacements` path instead) and caps the result.
 *
 * Selection: manual words first (newest first), then learned words (newest
 * first) — learned words never push a manual word out.
 * Order sent: least important first, so learned words before manual ones, and
 * oldest before newest in each group. Every consumer with a smaller limit keeps
 * the end of the list: a word the user just added is the last one dropped.
 *
 * TODO: Replace the naive "latest N by date" heuristic with smarter ranking —
 * frequency-weighted (usageCount), context-aware, or LLM-pre-selection — once
 * we have signal to drive that. For now most-recent wins.
 */
export function selectVocabularyHints(
  entries: Vocabulary[],
  limit = MAX_VOCABULARY_HINTS,
): string[] {
  const newestFirst = entries
    .filter((e) => e.replacementWord === null)
    .sort((a, b) => b.dateAdded.getTime() - a.dateAdded.getTime());
  const manual = newestFirst.filter((e) => e.source !== "auto").slice(0, limit);
  const learned = newestFirst
    .filter((e) => e.source === "auto")
    .slice(0, limit - manual.length);
  return [...manual, ...learned].reverse().map((e) => e.word);
}
