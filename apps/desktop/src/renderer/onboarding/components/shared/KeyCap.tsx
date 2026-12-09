import { getKeyFromKeycode, keycodeToLegend } from "@/utils/keycode-map";
import { keycapCase } from "@/components/keycap-sentence";
import { cn } from "@/lib/utils";
import { Globe } from "lucide-react";

/**
 * A single keyboard keycap: the glyph (or the Fn globe) top-right, the word
 * bottom-left, single characters large and centred. Turns yellow and presses down while `active`, used to show the
 * configured dictation shortcut lighting up while physically held.
 */
export function KeyCap({
  keycode,
  active,
}: {
  keycode: number;
  active: boolean;
}) {
  const { glyph, word, right } = keycodeToLegend(keycode);
  // The globe mirrors the physical Fn key on Mac keyboards.
  const corner =
    getKeyFromKeycode(keycode) === "Fn" ? <Globe size={15} /> : glyph;
  const isSingleCharacter = word.length === 1;
  return (
    <div
      className={cn(
        "relative flex h-[78px] min-w-[78px] select-none whitespace-nowrap rounded-2xl border border-foreground/20 bg-background px-3.5 pb-[15px] pt-3 text-foreground shadow-[inset_0_-4px_0_0_color-mix(in_oklab,var(--foreground)_16%,transparent)] transition-all duration-150",
        isSingleCharacter ? "items-center justify-center" : "items-end",
        active &&
          "translate-y-0.5 border-ink bg-brand text-brand-foreground shadow-[inset_0_-2px_0_0_var(--ink)]",
      )}
    >
      {corner && (
        <span
          className={cn(
            "absolute right-3.5 top-3 text-[15px] font-medium leading-none [&_svg]:size-[15px]",
            active ? "text-brand-foreground/80" : "text-muted-foreground",
          )}
        >
          {corner}
        </span>
      )}
      <span
        className={
          isSingleCharacter
            ? "text-[22px] font-semibold leading-none"
            : "text-[13px] font-medium leading-none [word-spacing:0.2em]"
        }
      >
        {keycapCase(right ? `Right ${word}` : word)}
      </span>
    </div>
  );
}
