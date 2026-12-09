import React from "react";
import { LogoTile } from "@/components/brand-mark";
import { cn } from "@/lib/utils";
import { PhaseProgress } from "./PhaseProgress";

/** The Mumble lockup as the README sets it on a field: ink tile on yellow,
 *  yellow tile on ink. */
export function Lockup({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoTile
        className="size-9"
        tile="var(--ob-field-mark)"
        mark="var(--ob-field)"
      />
      <span className="text-heading text-[22px] leading-none">Mumble</span>
    </div>
  );
}

/**
 * The anatomy of every setup step after the welcome poster.
 *
 * Left, the bold field (README yellow, ink in dark): lockup, the step's
 * headline and help, then the labelled progress rail (or `fieldArt`).
 * Right, the paper stage with the one thing to do and the footer nav.
 */
export function OnboardingFrame({
  title,
  subtitle,
  hint,
  fieldExtra,
  fieldArt,
  children,
  footer,
  stageClassName,
}: {
  title: string;
  subtitle?: string;
  /** One passive line of help under the subtitle (icon + text). */
  hint?: React.ReactNode;
  /** Extra copy under the headline (e.g. the Draft intro contrast). */
  fieldExtra?: React.ReactNode;
  /** Replaces the progress rail at the foot of the field. */
  fieldArt?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  stageClassName?: string;
}) {
  return (
    <section className="absolute inset-0 flex">
      <aside className="relative flex w-[400px] shrink-0 flex-col overflow-hidden bg-ob-field px-10 pb-9 pt-[68px] text-ob-field-foreground">
        <Lockup />
        <div className="flex min-h-0 flex-1 flex-col justify-start pb-6 pt-[16vh]">
          <div className="animate-ob-rise">
            <h1 className="text-display hyphens-auto text-[40px]">{title}</h1>
            {subtitle && (
              <p className="mt-4 text-[15px] leading-relaxed text-ob-field-foreground/85">
                {subtitle}
              </p>
            )}
            {fieldExtra}
            {hint && (
              <div className="mt-6 flex items-start gap-[9px] border-t border-ob-field-foreground/20 pt-4 text-[13px] leading-snug text-ob-field-foreground/85 [&_svg]:mt-px [&_svg]:size-[15px] [&_svg]:shrink-0">
                {hint}
              </div>
            )}
          </div>
        </div>
        {fieldArt ?? <PhaseProgress />}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col bg-ob-stage px-12 pt-14">
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col justify-center",
            stageClassName,
          )}
        >
          {children}
        </div>
        {footer}
      </div>
    </section>
  );
}
