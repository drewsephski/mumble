import { OnboardingScreen, ModelType } from "../types/onboarding";
import type { OnboardingFeatureFlags } from "../types/onboarding";

/**
 * Canonical onboarding screen order.
 *
 * The flow asks one question (Local or Cloud?), does that branch's setup
 * (SignIn or OpenRouterKey for cloud, Download for local), then goes straight
 * for the first dictation. Mic/Shortcut/Language are SHARED across both
 * branches (see getActiveOnboardingScreens). Nothing asks who the user is or
 * where they came from: the survey screens are no longer part of the flow.
 */
const BASE_ORDER: OnboardingScreen[] = [
  OnboardingScreen.Welcome, // the poster: one button, no questions
  OnboardingScreen.ModelSelection,
  OnboardingScreen.SignIn, // cloud-only setup with Mumble Cloud
  OnboardingScreen.OpenRouterKey, // cloud-only setup without it
  OnboardingScreen.Download, // local-only setup
  // Both grants are exercised seconds later (mic -> meter, accessibility ->
  // keycap/PTT), so they are asked for right before they are used.
  OnboardingScreen.Permissions, // shared
  OnboardingScreen.MicTest, // shared
  OnboardingScreen.Shortcut, // shared
  OnboardingScreen.SpokenLanguage, // shared
  OnboardingScreen.DictationEmail, // cloud-only try-it
  OnboardingScreen.DictationNotes, // cloud-only try-it
  OnboardingScreen.DictationLocal, // local-only try-it (verbatim, no formatting demo)
  // Draft chapter: generation rides the cloud pipeline, so all four are
  // cloud-only. Ordered learn -> configure -> compose try-it -> selection
  // try-it, after the dictation try-its (draft builds on "you can dictate").
  // The intro offers a way past the whole chapter.
  OnboardingScreen.DraftIntro,
  OnboardingScreen.DraftShortcut,
  OnboardingScreen.DraftCompose,
  OnboardingScreen.DraftSelection,
  // Asked last, once the user has dictated something and knows what they are
  // being asked to help improve. A sign-in turns it on, so signed-in users
  // skip this.
  OnboardingScreen.Telemetry, // shared wrap-up
  OnboardingScreen.Completion,
];

const CLOUD_ONLY = new Set<OnboardingScreen>([
  OnboardingScreen.SignIn,
  OnboardingScreen.OpenRouterKey,
  OnboardingScreen.DictationEmail,
  OnboardingScreen.DictationNotes,
  OnboardingScreen.DraftIntro,
  OnboardingScreen.DraftShortcut,
  OnboardingScreen.DraftCompose,
  OnboardingScreen.DraftSelection,
]);

const LOCAL_ONLY = new Set<OnboardingScreen>([
  OnboardingScreen.Download,
  OnboardingScreen.DictationLocal,
]);

/** Stable phase ids — display labels live under `onboarding.phases.*` in i18n. */
export type OnboardingPhase =
  | "getStarted"
  | "setUp"
  | "configure"
  | "tryIt"
  | "draft"
  | "done";

/** i18n key for a phase's display label (a row of the progress rail). */
export function phaseLabelKey(
  phase: OnboardingPhase,
): `onboarding.phases.${OnboardingPhase}` {
  return `onboarding.phases.${phase}`;
}

/**
 * Phase ("chapter") each screen belongs to. Drives the labelled progress rail.
 */
export const SCREEN_PHASE: Record<OnboardingScreen, OnboardingPhase> = {
  [OnboardingScreen.Welcome]: "getStarted",
  [OnboardingScreen.Permissions]: "configure",
  [OnboardingScreen.DiscoverySource]: "getStarted",
  [OnboardingScreen.ModelSelection]: "setUp",
  [OnboardingScreen.SignIn]: "setUp",
  [OnboardingScreen.OpenRouterKey]: "setUp",
  [OnboardingScreen.Telemetry]: "done",
  [OnboardingScreen.Download]: "setUp",
  [OnboardingScreen.MicTest]: "configure",
  [OnboardingScreen.Shortcut]: "configure",
  [OnboardingScreen.SpokenLanguage]: "configure",
  [OnboardingScreen.DictationEmail]: "tryIt",
  [OnboardingScreen.DictationNotes]: "tryIt",
  [OnboardingScreen.DictationLocal]: "tryIt",
  [OnboardingScreen.DraftIntro]: "draft",
  [OnboardingScreen.DraftShortcut]: "draft",
  [OnboardingScreen.DraftCompose]: "draft",
  [OnboardingScreen.DraftSelection]: "draft",
  [OnboardingScreen.Completion]: "done",
};

/**
 * Ordered phase list for a set of active screens (drives the number/order of
 * phase segments). Derived so the rail always matches the screens actually
 * shown — a screen list with an entire phase skipped gets no empty segment.
 */
export function phasesForScreens(
  screens: OnboardingScreen[],
): OnboardingPhase[] {
  return [...new Set(screens.map((screen) => SCREEN_PHASE[screen]))];
}

/**
 * Compute the active onboarding screens for the current model selection,
 * feature flags, and explicitly-skipped screens. The cloud setup (SignIn or OpenRouterKey) and
 * try-it steps appear only for cloud; the local setup (Download) appears only
 * for local; Mic/Shortcut/Language are shared.
 */
export function getActiveOnboardingScreens(opts: {
  modelType: ModelType | undefined;
  flags: OnboardingFeatureFlags | undefined;
  skipped: OnboardingScreen[];
  /** A sign-in turns telemetry on with no opt-out, so the telemetry step is
   *  only for users who are not signed in. Not so with Mumble Cloud. */
  signedIn?: boolean;
  /** People sign in to Mumble Cloud instead of adding an OpenRouter key. */
  mumbleCloud?: boolean;
}): OnboardingScreen[] {
  const skipped = new Set(opts.skipped);
  const isCloud = opts.modelType === ModelType.Cloud;
  const isLocal = opts.modelType === ModelType.Local;

  return BASE_ORDER.filter((screen) => {
    if (skipped.has(screen)) return false;
    if (CLOUD_ONLY.has(screen) && !isCloud) return false;
    if (LOCAL_ONLY.has(screen) && !isLocal) return false;
    if (
      screen === OnboardingScreen.Telemetry &&
      opts.signedIn &&
      !opts.mumbleCloud
    )
      return false;
    if (screen === OnboardingScreen.SignIn && !opts.mumbleCloud) return false;
    if (screen === OnboardingScreen.OpenRouterKey && opts.mumbleCloud)
      return false;

    if (opts.flags) {
      if (screen === OnboardingScreen.Welcome && opts.flags.skipWelcome)
        return false;
      if (screen === OnboardingScreen.ModelSelection && opts.flags.skipModels)
        return false;
    }

    return true;
  });
}
