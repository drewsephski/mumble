import React from "react";
import { OnboardingFrame } from "./Frame";

interface OnboardingLayoutProps {
  title: string;
  subtitle?: string;
  /** Replaces the progress rail at the foot of the field (completion art). */
  fieldArt?: React.ReactNode;
  children: React.ReactNode;
  /** Footer nav (Back + Continue). Pinned to the bottom of the stage. */
  footer?: React.ReactNode;
}

/**
 * Layout for the PASSIVE onboarding screens (model, key, sign-in, download,
 * permissions, telemetry, done): the ones with a normal footer Continue. The
 * headline sits on the bold field; the content is centred on the stage in a
 * readable column. (Configure/try-it screens use SplitScreen.)
 */
export function OnboardingLayout({
  title,
  subtitle,
  fieldArt,
  children,
  footer,
}: OnboardingLayoutProps) {
  return (
    <OnboardingFrame
      title={title}
      subtitle={subtitle}
      fieldArt={fieldArt}
      footer={footer}
    >
      <div className="mx-auto flex w-full max-w-[560px] animate-ob-rise flex-col">
        {children}
      </div>
    </OnboardingFrame>
  );
}
