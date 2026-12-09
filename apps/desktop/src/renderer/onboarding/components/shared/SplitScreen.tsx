import React from "react";
import { OnboardingFrame } from "./Frame";

/**
 * The Configure / try-it screen anatomy (mic, shortcut, language, dictation,
 * Draft): headline, subtitle and one passive hint on the bold field, and on
 * the stage the instrument (PreviewPanel or the compose sheet). The advance
 * is always the footer's Continue, in the same place on every step; the
 * instrument holds only its own "change" action.
 */
export function SplitScreen({
  title,
  subtitle,
  hint,
  railExtra,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  hint?: React.ReactNode;
  /** Optional field content below the headline (e.g. the Draft intro copy). */
  railExtra?: React.ReactNode;
  /** The instrument (preview card or sheet). */
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <OnboardingFrame
      title={title}
      subtitle={subtitle}
      hint={hint}
      fieldExtra={railExtra}
      footer={footer}
      stageClassName="animate-ob-rise"
    >
      {children}
    </OnboardingFrame>
  );
}

/** The instrument, its verdict line and its "change" action, set directly on the stage. */
export function PreviewPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex flex-col items-center justify-center gap-6 py-6">
      {children}
    </div>
  );
}

/**
 * The single verdict line under every instrument: the verify-by-eye
 * prompt. These steps gate on the user's judgment, not on a
 * detected state, so there is no programmatic "passed" rendering.
 */
export function Verdict({ children }: { children: React.ReactNode }) {
  return (
    <p className="relative min-h-5 text-center text-sm font-medium text-muted-foreground">
      {children}
    </p>
  );
}

/** The row under the instrument that holds its "change" action. */
export function CardActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mt-1 flex flex-wrap items-center justify-center gap-2.5">
      {children}
    </div>
  );
}
