import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SquiggleRule } from "@/components/brand-mark";
import { Lockup } from "../shared/Frame";
import { ObButton } from "../shared/ui";

interface WelcomeScreenProps {
  onNext: () => void;
}

/**
 * Welcome: the README poster as the first screen. The whole window is the
 * bold field (yellow, ink in dark); the whispering figure bleeds off the left
 * edge and the squiggle leaves her hand and runs on as a line of text. One
 * button, no questions.
 *
 * Geometry: the figure is 92% of the window height and pushed a quarter of that
 * off-canvas, which puts her fingertips at `--edge` and her mouth 58% down.
 * The squiggle and the copy are placed from those two numbers so the line
 * always starts at her hand, on tall and short displays alike.
 */
export function WelcomeScreen({ onNext }: WelcomeScreenProps) {
  const { t } = useTranslation();

  return (
    <section
      className="absolute inset-0 overflow-hidden bg-ob-field text-ob-field-foreground"
      style={{ "--edge": "calc(0.566 * 92vh)" } as CSSProperties}
    >
      <img
        src="assets/illustrations/illustration-whisper.png"
        alt=""
        draggable={false}
        className="pointer-events-none absolute bottom-0 left-[calc(-0.27*92vh)] h-[92vh] max-w-none select-none"
      />

      <div className="absolute bottom-[calc(42vh+52px)] left-[calc(var(--edge)+52px)] right-10 animate-ob-rise">
        <Lockup />
        <h1 className="text-display mt-7 text-[68px]">
          <span className="block">{t("onboarding.welcome.headline1")}</span>
          <span className="block">{t("onboarding.welcome.headline2")}</span>
        </h1>
      </div>

      <SquiggleRule
        draw
        className="absolute left-[calc(var(--edge)+8px)] right-14 top-[calc(58vh-26px)] h-[52px] text-ob-field-mark"
      />

      <div className="absolute left-[calc(var(--edge)+52px)] right-10 top-[calc(58vh+58px)] animate-ob-rise">
        <p className="max-w-[460px] text-pretty text-[17px] leading-relaxed text-ob-field-foreground/90">
          {t("onboarding.welcome.body")}
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
          <ObButton
            variant="field"
            className="px-7 py-4 text-base"
            onClick={onNext}
          >
            {t("onboarding.welcome.start")}
            <ArrowRight />
          </ObButton>
          <span className="max-w-[220px] text-[13px] leading-snug text-ob-field-foreground/80">
            {t("onboarding.welcome.note")}
          </span>
        </div>
      </div>
    </section>
  );
}
