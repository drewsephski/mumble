import { useState } from "react";
import { api } from "@/trpc/react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { OnboardingLayout } from "../shared/OnboardingLayout";
import { NavigationButtons } from "../shared/NavigationButtons";
import { ChoiceCard } from "../shared/ui";
import { TELEMETRY_INFO_URL } from "@/constants/github";

interface TelemetryScreenProps {
  onNext: () => void;
  onBack: () => void;
}

/**
 * Wrap-up step, asked after the first dictation: share usage data or not.
 * Telemetry stays off until the user chooses (signed-in users get it on with
 * sign-in instead). Nothing is preselected; the choice saves on Continue.
 */
export function TelemetryScreen({ onNext, onBack }: TelemetryScreenProps) {
  const { t } = useTranslation();
  const telemetryQuery = api.settings.getTelemetrySettings.useQuery();
  const [choice, setChoice] = useState<boolean | null>(null);
  // Back from a later step shows the saved choice.
  const selected = choice ?? telemetryQuery.data?.enabled ?? null;

  const openExternal = api.onboarding.openExternal.useMutation();
  const updateTelemetry = api.settings.updateTelemetrySettings.useMutation({
    onSuccess: onNext,
    onError: (error) => {
      console.error("Failed to save telemetry choice:", error);
      toast.error(t("onboarding.toast.savePreferencesFailed"));
    },
  });

  return (
    <OnboardingLayout
      title={t("onboarding.telemetry.title")}
      subtitle={t("onboarding.telemetry.subtitle")}
      footer={
        <NavigationButtons
          onBack={onBack}
          onNext={() => {
            if (selected !== null)
              updateTelemetry.mutate({ enabled: selected });
          }}
          disableNext={selected === null || updateTelemetry.isPending}
        />
      }
    >
      <div
        role="radiogroup"
        aria-label={t("onboarding.telemetry.title")}
        className="flex w-full flex-col gap-3"
      >
        {([true, false] as const).map((share) => (
          <ChoiceCard
            key={String(share)}
            selected={selected === share}
            onClick={() => setChoice(share)}
          >
            <b className="block text-sm font-semibold">
              {t(
                share
                  ? "onboarding.telemetry.share"
                  : "onboarding.telemetry.decline",
              )}
            </b>
            <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
              {t(
                share
                  ? "onboarding.telemetry.shareDetail"
                  : "onboarding.telemetry.declineDetail",
              )}
            </span>
          </ChoiceCard>
        ))}
        <button
          type="button"
          onClick={() => openExternal.mutate({ url: TELEMETRY_INFO_URL })}
          className="mt-1 self-start text-[13px] font-semibold text-muted-foreground underline decoration-foreground/30 underline-offset-4 hover:text-foreground"
        >
          {t("settings.advanced.telemetry.learnMore")}
        </button>
      </div>
    </OnboardingLayout>
  );
}
