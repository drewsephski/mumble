import { Check, KeyRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { OpenRouterKeyForm } from "@/components/openrouter-key-form";
import { api } from "@/trpc/react";
import { OnboardingLayout } from "../shared/OnboardingLayout";
import { NavigationButtons } from "../shared/NavigationButtons";
import { InfoRow } from "../shared/ui";
import { useApplyOnboardingModel } from "../shared/useApplyOnboardingModel";
import { OnboardingScreen } from "../../../../types/onboarding";

interface OpenRouterKeyScreenProps {
  onNext: () => void;
  onBack: () => void;
}

/** Cloud setup step: transcription and cleanup run on the user's OpenRouter
 * key, so Continue unlocks once a key is saved. */
export function OpenRouterKeyScreen({
  onNext,
  onBack,
}: OpenRouterKeyScreenProps) {
  const { t } = useTranslation();
  const { data: config } = api.settings.getModelProvidersConfig.useQuery();
  const hasKey = !!config?.openRouter?.apiKey;
  useApplyOnboardingModel(hasKey);

  return (
    <OnboardingLayout
      screen={OnboardingScreen.OpenRouterKey}
      title={t("onboarding.openRouterKey.title")}
      subtitle={t("onboarding.openRouterKey.subtitle")}
      footer={
        <NavigationButtons
          onBack={onBack}
          onNext={onNext}
          disableNext={!hasKey}
        />
      }
    >
      <div className="w-full max-w-[420px] animate-ob-rise">
        {hasKey ? (
          <InfoRow
            className="gap-[13px] px-[17px] py-3.5"
            tileClassName="size-[34px]"
            icon={<KeyRound size={18} />}
            title={t("onboarding.openRouterKey.verdict")}
            trailing={
              <Check
                size={17}
                className="text-emerald-600 dark:text-emerald-400"
              />
            }
          />
        ) : (
          <OpenRouterKeyForm />
        )}
      </div>
    </OnboardingLayout>
  );
}
