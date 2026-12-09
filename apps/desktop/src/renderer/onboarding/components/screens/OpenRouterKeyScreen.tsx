import { KeyRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { OpenRouterKeyForm } from "@/components/openrouter-key-form";
import { api } from "@/trpc/react";
import { OnboardingLayout } from "../shared/OnboardingLayout";
import { NavigationButtons } from "../shared/NavigationButtons";
import { DoneMark, InfoRow } from "../shared/ui";
import { useApplyOnboardingModel } from "../shared/useApplyOnboardingModel";

interface OpenRouterKeyScreenProps {
  onNext: () => void;
  onBack: () => void;
}

/**
 * Cloud setup step: transcription and cleanup run on the user's OpenRouter
 * key, so Continue unlocks once a key is saved. Most people have never met
 * OpenRouter or an API key, so the screen says what each is and walks
 * through getting one in three numbered steps (a real sequence).
 */
export function OpenRouterKeyScreen({
  onNext,
  onBack,
}: OpenRouterKeyScreenProps) {
  const { t } = useTranslation();
  const { data: config } = api.settings.getModelProvidersConfig.useQuery();
  const hasKey = !!config?.openRouter?.apiKey;
  useApplyOnboardingModel(hasKey);

  const steps = [
    t("onboarding.openRouterKey.steps.account"),
    t("onboarding.openRouterKey.steps.credit"),
    t("onboarding.openRouterKey.steps.key"),
  ];

  return (
    <OnboardingLayout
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
      {hasKey ? (
        <InfoRow
          className="gap-[13px] px-[17px] py-3.5"
          tileClassName="size-[34px]"
          icon={<KeyRound size={18} />}
          title={t("onboarding.openRouterKey.verdict")}
          trailing={<DoneMark />}
        />
      ) : (
        <div className="flex flex-col gap-6">
          <ol className="flex flex-col gap-3">
            {steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-xs font-semibold tabular-nums text-background">
                  {i + 1}
                </span>
                <span className="pt-0.5 text-sm leading-snug">{step}</span>
              </li>
            ))}
          </ol>
          <div className="rounded-2xl border border-border bg-card p-5">
            <OpenRouterKeyForm />
          </div>
          <p className="text-[13px] leading-snug text-muted-foreground">
            {t("onboarding.openRouterKey.alternative")}
          </p>
        </div>
      )}
    </OnboardingLayout>
  );
}
