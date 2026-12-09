import { describe, expect, it } from "vitest";
import {
  OPENROUTER_MAI_TRANSCRIBE,
  OPENROUTER_WHISPER_TURBO,
} from "../../src/constants/openrouter-models";
import { buildWhisperPrompt } from "../../src/pipeline/providers/transcription/whisper-prompt";
import { parseWords } from "../../src/renderer/main/pages/settings/vocabulary/parse-words";
import { countUsableWords } from "../../src/utils/dictionary-usage";

const words = (count: number) =>
  Array.from({ length: count }, (_, i) => `Word${String(i).padStart(4, "0")}`);

describe("countUsableWords", () => {
  it("counts up to 1,000 words for MAI and leaves out ones that are too long", () => {
    expect(
      countUsableWords(OPENROUTER_MAI_TRANSCRIBE, [
        ...words(5),
        "x".repeat(51),
      ]),
    ).toBe(5);
    expect(countUsableWords(OPENROUTER_MAI_TRANSCRIBE, words(1500))).toBe(1000);
  });

  it("counts what Whisper's prompt really holds beside the previous text", () => {
    const vocabulary = words(500);
    const usable = countUsableWords(OPENROUTER_WHISPER_TURBO, vocabulary);
    const prompt = buildWhisperPrompt({
      vocabulary,
      previousTranscription: "previous text ".repeat(100),
    });

    expect(usable).toBeGreaterThan(0);
    expect(usable).toBeLessThan(500);
    expect(prompt?.match(/Word\d{4}/g)).toHaveLength(usable);
  });

  it("counts all of a short list", () => {
    expect(countUsableWords(OPENROUTER_WHISPER_TURBO, words(3))).toBe(3);
  });
});

describe("parseWords", () => {
  it("splits lines and commas, trims, and removes duplicates", () => {
    expect(parseWords('Siobhan\r\n  tRPC , "Mumble"\n\nSiobhan')).toEqual({
      words: ["Siobhan", "tRPC", "Mumble"],
      tooLong: 0,
    });
  });

  it("keeps phrases together and counts words that are too long", () => {
    expect(parseWords(`New  York\n${"x".repeat(61)}`)).toEqual({
      words: ["New York"],
      tooLong: 1,
    });
  });
});
