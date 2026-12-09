export const MAX_WORD_LENGTH = 60;

/** Splits pasted text into dictionary words: one per line, or separated by
 * commas, semicolons or tabs. */
export function parseWords(text: string): { words: string[]; tooLong: number } {
  const entries = [
    ...new Set(
      text
        .split(/[\n\r,;\t、，；]+/)
        .map((entry) =>
          entry
            .replace(/^﻿/, "")
            .trim()
            .replace(/^"(.*)"$/, "$1")
            .replace(/\s+/g, " ")
            .trim(),
        )
        .filter(Boolean),
    ),
  ];
  const words = entries.filter((entry) => entry.length <= MAX_WORD_LENGTH);
  return { words, tooLong: entries.length - words.length };
}
