import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { api } from "@/trpc/react";
import { useOnboardingState } from "./hooks/useOnboardingState";
import { OnboardingProgressProvider } from "./components/shared/progress";
import { useTranslation } from "react-i18next";
import { usePostHog } from "@/renderer/lib/posthog";

// Screens
import { WelcomeScreen } from "./components/screens/WelcomeScreen";
import { PermissionsScreen } from "./components/screens/PermissionsScreen";
import { ModelSelectionScreen } from "./components/screens/ModelSelectionScreen";
import { OpenRouterKeyScreen } from "./components/screens/OpenRouterKeyScreen";
import { SignInScreen } from "./components/screens/SignInScreen";
import { TelemetryScreen } from "./components/screens/TelemetryScreen";
import { DownloadScreen } from "./components/screens/DownloadScreen";
import { MicTestScreen } from "./components/screens/MicTestScreen";
import { ShortcutScreen } from "./components/screens/ShortcutScreen";
import { SpokenLanguageScreen } from "./components/screens/SpokenLanguageScreen";
import { DictationTestScreen } from "./components/screens/DictationTestScreen";
import { DraftIntroScreen } from "./components/screens/DraftIntroScreen";
import { DraftShortcutScreen } from "./components/screens/DraftShortcutScreen";
import { DraftTestScreen } from "./components/screens/DraftTestScreen";
import { CompletionScreen } from "./components/screens/CompletionScreen";

// Screen-ordering helpers
import {
  getActiveOnboardingScreens,
  phasesForScreens,
  SCREEN_PHASE,
} from "../../utils/onboarding-screens";

// Types
import {
  OnboardingScreen,
  ModelType,
  type OnboardingState,
  type OnboardingPreferences,
} from "../../types/onboarding";
import { useRecordingSettingsSync } from "@/hooks/useRecordingSettingsSync";
import { useDictationSettingsSync } from "@/hooks/useDictationSettingsSync";

interface PermissionStatus {
  microphone: "granted" | "denied" | "not-determined";
  accessibility: boolean;
}

/**
 * Main onboarding app with navigation state machine
 * Implements T026, T027, T028, T029 - Navigation & State Machine
 */
export function App() {
  usePostHog("onboarding");
  // The tray menu can change the microphone chain and the languages.
  useRecordingSettingsSync();
  useDictationSettingsSync();
  const { t } = useTranslation();
  // State management
  const [currentScreen, setCurrentScreen] = useState<OnboardingScreen>(
    OnboardingScreen.Welcome,
  );
  const [permissions, setPermissions] = useState<PermissionStatus>({
    microphone: "not-determined",
    accessibility: false,
  });
  const [platform, setPlatform] = useState<string>("");
  const [preferences, setPreferences] = useState<
    Partial<OnboardingPreferences>
  >({});

  // Hooks
  const { state, isLoading, savePreferences, completeOnboarding } =
    useOnboardingState();

  // Ref to hold stable reference to savePreferences (avoids infinite loop in useEffect)
  const savePreferencesRef = useRef(savePreferences);
  savePreferencesRef.current = savePreferences;

  // Ref to ensure initialization only runs once (prevents re-running on dependency changes)
  const hasInitialized = useRef(false);

  // tRPC queries
  const featureFlagsQuery = api.onboarding.getFeatureFlags.useQuery();
  const skippedScreensQuery = api.onboarding.getSkippedScreens.useQuery();

  // A signed-in user who picks Local skips the telemetry step.
  const authStatusQuery = api.auth.getAuthStatus.useQuery();
  const mumbleCloud = !!authStatusQuery.data?.isMumbleCloud;
  const [signedIn, setSignedIn] = useState(false);
  api.auth.onAuthStateChange.useSubscription(undefined, {
    onData: (authState) => setSignedIn(authState.isAuthenticated),
    onError: (error) => console.error("Auth state subscription error:", error),
  });
  const utils = api.useUtils();

  // Effective model type: the in-progress selection, falling back to persisted
  // state so a mid-flow resume still resolves the cloud-only steps. Defaults to
  // Cloud (the longer, recommended path) until the user explicitly picks Local,
  // so the progress bar's denominator stays stable across the model-selection
  // boundary (it advances rather than regressing when Cloud is chosen).
  const resolveModelType = (selected: ModelType | undefined) =>
    selected ?? state?.selectedModelType ?? ModelType.Cloud;
  const effectiveModelType = resolveModelType(preferences.selectedModelType);

  // Helper so navigation can compute screens from a freshly-merged model type
  // (React state from setPreferences is not visible synchronously).
  const computeActiveScreens = useCallback(
    (modelType: ModelType) =>
      getActiveOnboardingScreens({
        modelType,
        flags: featureFlagsQuery.data,
        skipped: (skippedScreensQuery.data as OnboardingScreen[]) || [],
        signedIn,
        mumbleCloud,
      }),
    [featureFlagsQuery.data, skippedScreensQuery.data, signedIn, mumbleCloud],
  );

  // Get active screens. The cloud-only dictation steps are inserted only when
  // the cloud model is (or has been) selected.
  const getActiveScreens = useCallback(
    () => computeActiveScreens(effectiveModelType),
    [computeActiveScreens, effectiveModelType],
  );

  // Check permissions and return fresh values (for internal use during initialization)
  const checkPermissionsWithResult = useCallback(async () => {
    const [micStatus, accessStatus] = await Promise.all([
      utils.onboarding.checkMicrophonePermission.fetch(),
      utils.onboarding.checkAccessibilityPermission.fetch(),
    ]);

    setPermissions({
      microphone: micStatus as "granted" | "denied" | "not-determined",
      accessibility: accessStatus,
    });

    return { micStatus, accessStatus };
  }, [utils]);

  // Check permissions (public API for components)
  const checkPermissions = useCallback(async () => {
    await checkPermissionsWithResult();
  }, [checkPermissionsWithResult]);

  // Initialize platform and permissions (runs once when state is ready)
  useEffect(() => {
    // Wait for state to be ready before initializing
    if (isLoading) return;

    // Skip if already initialized (prevents re-running when dependencies change)
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initialize = async () => {
      // Check initial permissions and platform
      // Use fresh results directly to avoid race condition
      const [{ micStatus, accessStatus }, platformResult] = await Promise.all([
        checkPermissionsWithResult(),
        utils.onboarding.getPlatform.fetch(),
      ]);
      setPlatform(platformResult);

      const hasMissingPermissions =
        micStatus !== "granted" ||
        (platformResult === "darwin" && !accessStatus);
      const hasCompletedOnboarding = !!state?.completedVersion;

      // If onboarding is being re-opened due to permission loss after completion,
      // force users to the permissions screen instead of resuming stale screens.
      if (hasCompletedOnboarding && hasMissingPermissions) {
        setCurrentScreen(OnboardingScreen.Permissions);
        return;
      }

      // Resume from last visited screen if available
      if (state?.lastVisitedScreen) {
        // Smart resume: if last screen was permissions and permissions now granted, skip to next
        // Use FRESH permission values, not stale React state
        if (
          state.lastVisitedScreen === OnboardingScreen.Permissions &&
          micStatus === "granted" &&
          (accessStatus || platformResult !== "darwin")
        ) {
          // Permissions granted, skip to next screen
          const activeScreens = getActiveScreens();
          const permissionsIndex = activeScreens.indexOf(
            OnboardingScreen.Permissions,
          );
          if (
            permissionsIndex !== -1 &&
            permissionsIndex < activeScreens.length - 1
          ) {
            setCurrentScreen(activeScreens[permissionsIndex + 1]);
          }
        } else {
          // Resume from the last visited screen — but only if it's still part
          // of the active flow (the model branch or feature flags may have
          // changed since it was saved). Otherwise stay on Welcome.
          const resumeScreen = state.lastVisitedScreen as OnboardingScreen;
          if (getActiveScreens().includes(resumeScreen)) {
            setCurrentScreen(resumeScreen);
          }
        }
      }
    };

    initialize();
  }, [
    isLoading,
    checkPermissionsWithResult,
    utils,
    state?.lastVisitedScreen,
    getActiveScreens,
  ]);

  // Save current screen for resume capability (telemetry tracked in backend)
  useEffect(() => {
    if (currentScreen !== OnboardingScreen.Welcome) {
      // Don't save Welcome screen, start from there if no progress
      // Use ref to avoid dependency on savePreferences which changes identity on mutation state
      savePreferencesRef.current({
        lastVisitedScreen: currentScreen,
      });
    }
  }, [currentScreen]);

  // Navigation functions (T028 - Back navigation)
  const navigateBack = useCallback(() => {
    const activeScreens = getActiveScreens();
    const currentIndex = activeScreens.indexOf(currentScreen);

    if (currentIndex > 0) {
      setCurrentScreen(activeScreens[currentIndex - 1]);
    }
  }, [currentScreen, getActiveScreens]);

  // The single advance implementation (T027 - Screen sequence logic).
  const advance = useCallback(
    (activeScreens: OnboardingScreen[]) => {
      const currentIndex = activeScreens.indexOf(currentScreen);
      if (currentIndex !== -1 && currentIndex < activeScreens.length - 1) {
        setCurrentScreen(activeScreens[currentIndex + 1]);
      }
    },
    [currentScreen],
  );

  const navigateNext = useCallback(
    () => advance(getActiveScreens()),
    [advance, getActiveScreens],
  );

  // Save preferences and navigate
  const handleSaveAndContinue = (
    newPreferences: Partial<OnboardingPreferences>,
  ) => {
    // Merge with existing preferences
    const updatedPreferences = { ...preferences, ...newPreferences };
    setPreferences(updatedPreferences);

    // Navigate immediately for responsive UX. Compute from the freshly-merged
    // model type — setPreferences is not visible to navigateNext synchronously,
    // so selecting Cloud here must not be evaluated against the stale value
    // (which would skip the cloud-only steps).
    advance(
      computeActiveScreens(
        resolveModelType(updatedPreferences.selectedModelType),
      ),
    );

    // Save to backend in background (non-blocking)
    // Preferences are already in React state, final completion will persist everything
    savePreferences(newPreferences).catch((error) => {
      console.error("Failed to save preferences:", error);
      // Error is already handled by the hook with toast
    });
  };

  // The Draft chapter is optional: its intro offers a way past all four
  // screens, landing on whatever follows the chapter in the active flow.
  const skipDraftChapter = useCallback(() => {
    const activeScreens = getActiveScreens();
    const currentIndex = activeScreens.indexOf(currentScreen);
    const next = activeScreens.find(
      (screen, index) =>
        index > currentIndex && SCREEN_PHASE[screen] !== "draft",
    );
    if (next) setCurrentScreen(next);
  }, [currentScreen, getActiveScreens]);

  // Windows and Linux colour the corner under the window controls; the
  // welcome poster is the only screen with the bold field up there.
  const setChromeTone = api.onboarding.setChromeTone.useMutation();
  const setChromeToneRef = useRef(setChromeTone.mutate);
  setChromeToneRef.current = setChromeTone.mutate;
  const chromeTone =
    currentScreen === OnboardingScreen.Welcome ? "field" : "stage";
  useEffect(() => {
    setChromeToneRef.current({ tone: chromeTone });
  }, [chromeTone]);

  // Handle model selection (telemetry tracked in backend). The screen sends
  // the full recommendation with `followed` resolved against the choice.
  const handleModelSelection = (
    modelType: ModelType,
    recommendation?: OnboardingPreferences["modelRecommendation"],
  ) => {
    handleSaveAndContinue({
      selectedModelType: modelType,
      modelRecommendation: recommendation,
    });
  };

  // Handle completion (T039)
  const handleComplete = async () => {
    try {
      // Prepare final state
      const finalState: OnboardingState = {
        completedVersion: 1,
        completedAt: new Date().toISOString(),
        skippedScreens: skippedScreensQuery.data || [],
        // The survey answers are no longer asked for; anything saved by an
        // earlier version is passed through untouched.
        featureInterests: preferences.featureInterests,
        discoverySource: preferences.discoverySource,
        selectedModelType: effectiveModelType,
        modelRecommendation: preferences.modelRecommendation,
      };

      // Complete onboarding (will also track completion event)
      await completeOnboarding(finalState);
    } catch (error) {
      console.error("Failed to complete onboarding:", error);
    }
  };

  // Progress-rail inputs: the phases of the active flow, the current one, and
  // how far through the whole flow the user is.
  const progress = useMemo(() => {
    const activeScreens = getActiveScreens();
    const index = activeScreens.indexOf(currentScreen);
    return {
      phases: phasesForScreens(activeScreens),
      currentPhase: SCREEN_PHASE[currentScreen],
      overall:
        index <= 0 || activeScreens.length < 2
          ? 0
          : index / (activeScreens.length - 1),
    };
  }, [getActiveScreens, currentScreen]);

  // Show loading state
  if (
    isLoading ||
    featureFlagsQuery.isLoading ||
    skippedScreensQuery.isLoading
  ) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-ob-field text-ob-field-foreground">
        <div className="flex flex-col items-center">
          <div className="mb-4 size-8 animate-spin rounded-full border-2 border-ob-field-foreground border-t-transparent" />
          <p className="text-sm font-medium">{t("onboarding.app.loading")}</p>
        </div>
      </div>
    );
  }

  // Render current screen
  const renderScreen = () => {
    switch (currentScreen) {
      case OnboardingScreen.Welcome:
        return <WelcomeScreen onNext={navigateNext} />;

      case OnboardingScreen.Permissions:
        return (
          <PermissionsScreen
            onNext={navigateNext}
            onBack={navigateBack}
            permissions={permissions}
            platform={platform}
            checkPermissions={checkPermissions}
          />
        );

      case OnboardingScreen.ModelSelection:
        return (
          <ModelSelectionScreen
            onNext={handleModelSelection}
            onBack={navigateBack}
            initialSelection={preferences.selectedModelType}
          />
        );

      case OnboardingScreen.SignIn:
        return <SignInScreen onNext={navigateNext} onBack={navigateBack} />;

      case OnboardingScreen.OpenRouterKey:
        return (
          <OpenRouterKeyScreen onNext={navigateNext} onBack={navigateBack} />
        );

      case OnboardingScreen.Telemetry:
        return <TelemetryScreen onNext={navigateNext} onBack={navigateBack} />;

      case OnboardingScreen.Download:
        return <DownloadScreen onNext={navigateNext} onBack={navigateBack} />;

      case OnboardingScreen.MicTest:
        return <MicTestScreen onNext={navigateNext} onBack={navigateBack} />;

      case OnboardingScreen.Shortcut:
        return <ShortcutScreen onNext={navigateNext} onBack={navigateBack} />;

      case OnboardingScreen.SpokenLanguage:
        return (
          <SpokenLanguageScreen onNext={navigateNext} onBack={navigateBack} />
        );

      // key forces a remount between the two try-it steps — they're the same
      // component type at the same tree position, so without it React reuses
      // the instance and the email transcript carries into the notes step.
      case OnboardingScreen.DictationEmail:
        return (
          <DictationTestScreen
            key="email"
            variant="email"
            onNext={navigateNext}
            onBack={navigateBack}
          />
        );

      case OnboardingScreen.DictationNotes:
        return (
          <DictationTestScreen
            key="notes"
            variant="notes"
            onNext={navigateNext}
            onBack={navigateBack}
          />
        );

      case OnboardingScreen.DictationLocal:
        return (
          <DictationTestScreen
            key="local"
            variant="simple"
            onNext={navigateNext}
            onBack={navigateBack}
          />
        );

      case OnboardingScreen.DraftIntro:
        return (
          <DraftIntroScreen
            onNext={navigateNext}
            onBack={navigateBack}
            onSkipChapter={skipDraftChapter}
          />
        );

      case OnboardingScreen.DraftShortcut:
        return (
          <DraftShortcutScreen onNext={navigateNext} onBack={navigateBack} />
        );

      // key forces a remount between the two draft try-its (same reason as the
      // dictation try-its above).
      case OnboardingScreen.DraftCompose:
        return (
          <DraftTestScreen
            key="draft-compose"
            variant="compose"
            onNext={navigateNext}
            onBack={navigateBack}
          />
        );

      case OnboardingScreen.DraftSelection:
        return (
          <DraftTestScreen
            key="draft-selection"
            variant="selection"
            onNext={navigateNext}
            onBack={navigateBack}
          />
        );

      case OnboardingScreen.Completion:
        return (
          <CompletionScreen
            onComplete={handleComplete}
            onBack={navigateBack}
            modelType={effectiveModelType}
          />
        );

      default:
        return <div>{t("onboarding.app.unknownScreen")}</div>;
    }
  };

  return (
    <OnboardingProgressProvider value={progress}>
      <div className="relative h-screen overflow-hidden bg-ob-stage text-sm text-foreground antialiased">
        {renderScreen()}
        {/* native titlebar drag region, over the top of both panes (the
            traffic lights / window controls are drawn by the system) */}
        <div className="absolute inset-x-0 top-0 z-20 h-10 [-webkit-app-region:drag]" />
      </div>
    </OnboardingProgressProvider>
  );
}
