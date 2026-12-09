import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SquiggleRule } from "@/components/brand-mark";
import { cn } from "@/lib/utils";
import {
  phaseLabelKey,
  type OnboardingPhase,
} from "../../../../utils/onboarding-screens";
import { useOnboardingProgress } from "./progress";

/**
 * The labelled progress rail at the foot of the bold field: the brand squiggle
 * running into a line that grows with overall progress, and under it the
 * phases of this flow by name. Done phases get a check, the current one is
 * set in full strength, upcoming ones are dimmed. No numeric count: the Local
 * flow has one phase fewer than Cloud, which reads as a row not being there.
 */
export function PhaseProgress() {
  const { t } = useTranslation();
  const progress = useOnboardingProgress();
  if (!progress) return null;
  const { phases, currentPhase, overall } = progress;
  // The welcome phase is the poster itself, so it has no row of its own.
  const rows: OnboardingPhase[] = phases.filter(
    (phase) => phase !== "getStarted",
  );
  const currentIndex = rows.indexOf(currentPhase);

  return (
    <nav aria-label={t("onboarding.progress.label")} className="shrink-0">
      <SquiggleRule
        className="h-[18px] text-ob-field-mark"
        progress={overall}
      />
      <ol className="mt-5 flex flex-col gap-2.5">
        {rows.map((phase, i) => {
          const done = i < currentIndex;
          const current = i === currentIndex;
          return (
            <li
              key={phase}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex items-center gap-2.5 text-[13px] leading-none",
                current
                  ? "font-semibold text-ob-field-foreground"
                  : done
                    ? "text-ob-field-foreground/85"
                    : "text-ob-field-foreground/70",
              )}
            >
              <span
                className={cn(
                  "grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px]",
                  done
                    ? "border-ob-field-foreground bg-ob-field-foreground text-ob-field"
                    : current
                      ? "border-ob-field-foreground"
                      : "border-ob-field-foreground/40",
                )}
                aria-hidden
              >
                {done ? (
                  <Check size={11} strokeWidth={3.5} />
                ) : current ? (
                  <span className="size-2 rounded-full bg-ob-field-foreground" />
                ) : null}
              </span>
              {t(phaseLabelKey(phase))}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
