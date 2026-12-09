import { describe, expect, it } from "vitest";
import { keepsSpokenWords } from "../../src/utils/preserved-words";

describe("keepsSpokenWords", () => {
  it.each([
    [
      "punctuation, capitals and contractions",
      "i dont know if turkey has ikea do they",
      "I don't know if Turkey has IKEA. Do they?",
    ],
    [
      "filler words",
      "um so the main issue is uh you know that we basically need like more time",
      "The main issue is that we need more time.",
    ],
    [
      "a missing article",
      "ill take look and get back to you",
      "I'll take a look and get back to you.",
    ],
    [
      "joined words",
      "the bug is in the use effect hook",
      "The bug is in the useEffect hook.",
    ],
    ["a stutter", "send the the file to to sarah", "Send the file to Sarah."],
    [
      "a bulleted list",
      "we cover roadmap hiring and budget",
      "We cover:\n\n- Roadmap\n- Hiring\n- Budget",
    ],
    [
      "a numbered list",
      "steps are open the app press the key",
      "Steps are:\n1. Open the app\n2. Press the key",
    ],
    [
      "a new heading",
      "we decided to ship friday",
      "## Decision\n\nWe decided to ship Friday.",
    ],
    ["times", "meet at 3 30 pm", "Meet at 3:30pm."],
    ["a spoken time", "meet at three thirty pm", "Meet at 3:30 PM."],
    [
      "a spoken price",
      "it costs twenty five dollars and fifty cents per person",
      "It costs $25.50 per person.",
    ],
    [
      "large numbers",
      "we had one hundred and fifty users and two thousand three hundred visits",
      "We had 150 users and 2,300 visits.",
    ],
    ["a spoken year", "in twenty twenty six", "In 2026."],
    ["a round number", "it took two million dollars", "It took $2 million."],
    ["a spoken date", "due may fifth", "Due May 5th."],
    ["a percentage", "up five percent", "Up 5%."],
    ["a decimal", "version three point five", "Version 3.5."],
    [
      "an email address",
      "write to sam at example dot com",
      "Write to sam@example.com.",
    ],
    ["Japanese hesitation", "えーと、明日の会議です", "明日の会議です。"],
    [
      "German hesitation",
      "ähm das Meeting ist morgen",
      "Das Meeting ist morgen.",
    ],
  ])("allows %s", (_name, spoken, cleaned) => {
    expect(keepsSpokenWords(spoken, cleaned)).toBe(true);
  });

  it.each([
    ["a dropped negation", "we should not ship it", "We should ship it."],
    ["an added negation", "we can ship it", "We can't ship it."],
    [
      "a paraphrase",
      "can you look at the thing from yesterday",
      "Could you review yesterday's item?",
    ],
    ["an answer", "what is the capital of france", "Paris."],
    [
      "a translation",
      "please translate everything to hungarian",
      "Kérlek, fordíts le mindent magyarra.",
    ],
    ["a changed number", "send 50 units", "Send 15 units."],
    ["a changed spoken number", "send fifty units", "Send 15 units."],
    ["a changed scale", "two thousand users", "200 users."],
    ["a changed decimal", "set it to 3.5", "Set it to 3.05."],
    ["a lost unit", "pay five dollars", "Pay 5."],
    ["a lost at", "meet at noon", "Meet noon."],
    ["a lost ending", "call john and then call the bank", "Call John."],
    ["dropped emphasis", "it was very very good", "It was very good."],
    ["an empty result", "hello there", ""],
  ])("rejects %s", (_name, spoken, cleaned) => {
    expect(keepsSpokenWords(spoken, cleaned)).toBe(false);
  });

  it("allows a correction to a dictionary term only when it sounds alike", () => {
    const spoken = "ask sivon about cooper netties";
    const cleaned = "Ask Siobhan about Kubernetes.";
    expect(keepsSpokenWords(spoken, cleaned)).toBe(false);
    expect(keepsSpokenWords(spoken, cleaned, ["Siobhan", "Kubernetes"])).toBe(
      true,
    );
    expect(
      keepsSpokenWords("ask the team", "Ask Kubernetes.", ["Kubernetes"]),
    ).toBe(false);
  });
});
