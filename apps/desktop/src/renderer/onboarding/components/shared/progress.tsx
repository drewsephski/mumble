import { createContext, useContext } from "react";
import type { OnboardingPhase } from "../../../../utils/onboarding-screens";

export interface OnboardingProgress {
  /** Phases of the active flow, in order. */
  phases: OnboardingPhase[];
  currentPhase: OnboardingPhase;
  /** 0..1 across the whole flow. */
  overall: number;
}

const OnboardingProgressContext = createContext<OnboardingProgress | null>(
  null,
);

export const OnboardingProgressProvider = OnboardingProgressContext.Provider;

/** Progress of the flow, provided by the onboarding App. */
export function useOnboardingProgress(): OnboardingProgress | null {
  return useContext(OnboardingProgressContext);
}
