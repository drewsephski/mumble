/**
 * Checks that a cleaned-up transcript still says what the user said.
 *
 * Cleanup may change punctuation, capitals, spacing and layout, drop filler
 * words, add a missing article, write English numbers as digits, and correct a
 * word to a dictionary term.
 * Anything else counts as a change of wording. The check is strict on purpose:
 * the fallback is the transcript itself, which is already readable.
 */

const FILLERS = new Set(
  [
    // What the cleanup prompt allows
    "um uh uhm umm erm er ah hmm hm mm mhm like basically so",
    // The same hesitation sounds in other languages
    "äh ähm öh öhm eh em euh えー えーと えっと ええと あのー 음 어 嗯 呃",
  ].flatMap((words) => words.split(" ")),
);
const FILLER_PHRASES = [["you", "know"]];
const ARTICLES = new Set(["a", "an", "the"]);
/** Words whose immediate repetition is a stutter, not emphasis. */
const STUTTERED = new Set(
  "a an the i to and of in on is it we he she they that this for with my".split(
    " ",
  ),
);
const NUMBERS = new Map<string, number>(
  [
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen",
    "zeroth first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth",
  ].flatMap((row) =>
    row.split(" ").map((word, value): [string, number] => [word, value]),
  ),
);
"twenty thirty forty fifty sixty seventy eighty ninety"
  .split(" ")
  .forEach((word, index) => {
    NUMBERS.set(word, (index + 2) * 10);
    NUMBERS.set(word.replace(/y$/, "ieth"), (index + 2) * 10);
  });
const SCALES = new Map([
  ["hundred", 100],
  ["thousand", 1_000],
  ["million", 1_000_000],
  ["billion", 1_000_000_000],
]);
const DIGITS = /^(\d+)(?:st|nd|rd|th)?$/;
/** Spoken words that may turn into a symbol, and that symbol in the text. */
const SYMBOLS: [RegExp, RegExp][] = [
  [/^(?:dollars?|cents?)$/, /\$\d/],
  [/^euros?$/, /€/],
  [/^pounds?$/, /£\d/],
  [/^percent$/, /\d\s?%/],
  [/^(?:point|dot)$/, /[\p{L}\p{N}]\.[\p{L}\p{N}]/u],
  [/^at$/, /[\p{L}\p{N}]@[\p{L}\p{N}]/u],
];
/** The comparison takes spoken × cleaned words of memory. */
const MAX_COMPARED_CELLS = 16_000_000;

const WORD =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]|[\p{L}\p{N}\p{M}]+/gu;
const HEADING = /^\s*#{1,6}\s/;
const LIST_ITEM = /^\s*(?:[-*•]|\d+[.)])\s/;

interface Word {
  text: string;
  /** Layout such as a heading or a list number, which may be new. */
  layout?: boolean;
}

const wordsOf = (text: string): string[] =>
  text.normalize("NFKC").toLowerCase().replace(/['’]/g, "").match(WORD) ?? [];

const cleanedWords = (text: string): Word[] =>
  text.split("\n").flatMap((line): Word[] => {
    if (HEADING.test(line)) {
      return wordsOf(line).map((word) => ({ text: word, layout: true }));
    }
    const marker = line.match(LIST_ITEM)?.[0] ?? "";
    return [
      ...wordsOf(marker).map((word) => ({ text: word, layout: true })),
      ...wordsOf(line.slice(marker.length)).map((word) => ({ text: word })),
    ];
  });

/** How alike two spellings are, from 0 to 1. */
const similarity = (left: string, right: string): number => {
  let previous = Array.from({ length: right.length + 1 }, (_, i) => i);
  for (let i = 1; i <= left.length; i++) {
    const row = [i];
    for (let j = 1; j <= right.length; j++) {
      row[j] = Math.min(
        row[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1),
      );
    }
    previous = row;
  }
  return 1 - previous[right.length] / Math.max(left.length, right.length, 1);
};

/** Writes English number words as digits: "twenty five" becomes "25". */
const withDigits = (words: string[]): string[] => {
  const result: string[] = [];
  let total = 0;
  let group = 0;
  let isOpen = false;
  // A smaller part can follow: "twenty" takes "five", "five" takes nothing.
  let nextBelow = 0;
  const close = () => {
    if (isOpen) {
      result.push(String(total + group));
    }
    total = 0;
    group = 0;
    isOpen = false;
    nextBelow = 0;
  };

  words.forEach((word, index) => {
    const next = words[index + 1];
    const digits = word.match(DIGITS)?.[1];
    const scale = SCALES.get(word);
    const value = NUMBERS.get(word);
    if (digits !== undefined) {
      close();
      if (SCALES.has(next)) {
        group = Number(digits);
        isOpen = true;
      } else {
        result.push(digits);
      }
    } else if (scale !== undefined) {
      group = (isOpen && group > 0 ? group : 1) * scale;
      if (scale > 100) {
        total += group;
        group = 0;
      }
      isOpen = true;
      nextBelow = 100;
    } else if (value !== undefined) {
      if (!isOpen || value === 0 || value >= nextBelow) {
        // "two thousand three hundred": the three starts a new group.
        if (!(isOpen && group === 0 && total > 0 && value > 0)) {
          close();
        }
      }
      group += value;
      isOpen = true;
      nextBelow = value >= 20 ? 10 : 0;
    } else if (
      !(word === "and" && isOpen && NUMBERS.has(next)) &&
      !(word === "a" && SCALES.has(next))
    ) {
      close();
      result.push(word);
    }
  });
  close();
  return result;
};

const withoutFillers = (words: string[]): string[] => {
  if (FILLERS.has(words.join(""))) {
    return [];
  }
  const kept: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const phrase = FILLER_PHRASES.find((filler) =>
      filler.every((word, offset) => words[i + offset] === word),
    );
    if (phrase) {
      i += phrase.length - 1;
    } else if (!FILLERS.has(words[i])) {
      kept.push(words[i]);
    }
  }
  return kept;
};

export function keepsSpokenWords(
  spokenText: string,
  cleanedText: string,
  vocabulary: readonly string[] = [],
): boolean {
  const spoken = wordsOf(spokenText);
  const cleaned = cleanedWords(cleanedText);
  const columns = cleaned.length + 1;
  if ((spoken.length + 1) * columns > MAX_COMPARED_CELLS) {
    return false;
  }

  // Longest common subsequence, from the end so it can be read forwards.
  const common = new Uint16Array((spoken.length + 1) * columns);
  for (let i = spoken.length - 1; i >= 0; i--) {
    for (let j = cleaned.length - 1; j >= 0; j--) {
      common[i * columns + j] =
        spoken[i] === cleaned[j].text
          ? common[(i + 1) * columns + j + 1] + 1
          : Math.max(
              common[(i + 1) * columns + j],
              common[i * columns + j + 1],
            );
    }
  }

  const terms = new Set(vocabulary.map((term) => wordsOf(term).join("")));
  const hasList = cleanedText.split("\n").some((line) => LIST_ITEM.test(line));
  const symbols = SYMBOLS.filter(([, symbol]) => symbol.test(cleanedText)).map(
    ([word]) => word,
  );

  const isAllowed = (removed: string[], added: Word[]): boolean => {
    const spokenPart = withoutFillers(removed).filter(
      (word) => !(hasList && word === "and"),
    );
    const newPart = added.filter((word) => !word.layout).map((w) => w.text);
    const before = spokenPart.join("");
    const after = newPart.join("");
    const spokenSymbolsDropped = spokenPart.filter(
      (word) => !symbols.some((symbol) => symbol.test(word)),
    );
    return (
      before === after ||
      withDigits(spokenSymbolsDropped).join("") ===
        withDigits(newPart).join("") ||
      removed.join("") === added.map((word) => word.text).join("") ||
      (spokenPart.length === 0 &&
        newPart.every((word) => ARTICLES.has(word))) ||
      (terms.has(after) && similarity(before, after) >= 0.4)
    );
  };

  let i = 0;
  let j = 0;
  let removed: string[] = [];
  let added: Word[] = [];
  while (i < spoken.length || j < cleaned.length) {
    if (
      i < spoken.length &&
      j < cleaned.length &&
      spoken[i] === cleaned[j].text
    ) {
      if (!isAllowed(removed, added)) {
        return false;
      }
      removed = [];
      added = [];
      i++;
      j++;
    } else if (
      j === cleaned.length ||
      (i < spoken.length &&
        common[(i + 1) * columns + j] >= common[i * columns + j + 1])
    ) {
      const word = spoken[i];
      const isStutter =
        STUTTERED.has(word) &&
        (spoken[i - 1] === word || spoken[i + 1] === word);
      if (!isStutter) {
        removed.push(word);
      }
      i++;
    } else {
      added.push(cleaned[j]);
      j++;
    }
  }
  return isAllowed(removed, added);
}
