import { useTranslation } from "react-i18next";
import type { ParseKeys } from "i18next";
import { KeycapSentence, KEYS_SENTINEL } from "@/components/keycap-sentence";
import { cn } from "@/lib/utils";

/**
 * The coach bubble: floats bottom-center above the sheet's footer, clear of
 * where the dictated text lands (it grows from the top of the sheet).
 * Instruction-only (users dictate in their own language) with the REAL
 * configured shortcut as keycap chips. Passive — dictation is driven by
 * physically holding the shortcut. It turns yellow while recording and is ink
 * otherwise, in both themes, like the sheet it sits on.
 */
export function CoachBubble({
  ctaKey,
  recording,
  shortcut,
}: {
  ctaKey: ParseKeys;
  recording: boolean;
  shortcut: number[];
}) {
  const { t } = useTranslation();
  return (
    <div
      className={cn(
        "absolute bottom-[76px] left-1/2 z-10 -translate-x-1/2 select-none rounded-2xl px-4 py-3 transition-colors duration-150",
        recording ? "bg-sun text-ink" : "bg-foreground text-background",
      )}
    >
      <KeycapSentence
        className="whitespace-nowrap text-[13.5px] font-bold"
        sentence={t(ctaKey, { keys: KEYS_SENTINEL })}
        codes={shortcut}
        kbdClassName={cn(
          "rounded-[5px] border px-1.5 py-0.5 font-mono text-[11.5px] font-semibold",
          recording
            ? "border-ink/25 bg-ink/10"
            : "border-background/25 bg-background/15",
        )}
      />
    </div>
  );
}
