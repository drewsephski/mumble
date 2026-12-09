import { useState } from "react";
import { Globe, Lightbulb } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SplitScreen, PreviewPanel, CardActions } from "../shared/SplitScreen";
import { NavigationButtons } from "../shared/NavigationButtons";
import { ObButton } from "../shared/ui";
import { ChangeModal } from "../shared/ChangeModal";
import { LanguageSettings } from "@/renderer/main/pages/settings/dictation/components/LanguageSettings";
import { languageNameWithoutFlag } from "@/constants/languages";
import { api } from "@/trpc/react";

interface SpokenLanguageScreenProps {
  onNext: () => void;
  onBack: () => void;
}

/**
 * "Which languages do you speak?" — shows the languages Amical will transcribe
 * as chips, with a "Change languages" action that hosts the real
 * <LanguageSettings/> inside the shared ChangeModal. Closing the modal
 * invalidates getDictationSettings so the chips refresh.
 */
export function SpokenLanguageScreen({
  onNext,
  onBack,
}: SpokenLanguageScreenProps) {
  const { t } = useTranslation();
  const utils = api.useUtils();
  const { data: dictationSettings } =
    api.settings.getDictationSettings.useQuery();
  const [modalOpen, setModalOpen] = useState(false);

  const languages = dictationSettings?.languages ?? [];
  const autoDetectEnabled = dictationSettings?.autoDetectEnabled ?? false;
  const canContinue = autoDetectEnabled || languages.length > 0;

  const handleModalOpenChange = (open: boolean) => {
    setModalOpen(open);
    if (!open) {
      utils.settings.getDictationSettings.invalidate();
    }
  };

  const langChip =
    "inline-flex items-center gap-1.5 rounded-full border border-foreground/25 px-4 py-2 text-sm font-semibold text-foreground";

  return (
    <SplitScreen
      title={t("onboarding.spokenLanguage.title")}
      subtitle={t("onboarding.spokenLanguage.subtitle")}
      hint={
        <>
          <Lightbulb size={15} />
          <span>{t("onboarding.spokenLanguage.hint")}</span>
        </>
      }
      footer={
        <NavigationButtons
          showBack
          onBack={onBack}
          onNext={onNext}
          disableNext={!canContinue}
        />
      }
    >
      <PreviewPanel>
        <div className="relative flex min-h-[38px] max-w-[320px] flex-wrap items-center justify-center gap-2">
          {autoDetectEnabled ? (
            <span className={langChip}>
              {t("onboarding.spokenLanguage.autoDetect")}
            </span>
          ) : languages.length ? (
            languages.map((code) => (
              <span key={code} className={langChip}>
                {languageNameWithoutFlag(code)}
              </span>
            ))
          ) : (
            <span className="text-[13px] text-muted-foreground/70">
              {t("onboarding.spokenLanguage.none")}
            </span>
          )}
        </div>
        <CardActions>
          <ObButton variant="soft" onClick={() => setModalOpen(true)}>
            <Globe size={16} />
            {t("onboarding.spokenLanguage.change")}
          </ObButton>
        </CardActions>
      </PreviewPanel>

      <ChangeModal
        open={modalOpen}
        onOpenChange={handleModalOpenChange}
        title={t("onboarding.spokenLanguage.change")}
      >
        <LanguageSettings inModal />
      </ChangeModal>
    </SplitScreen>
  );
}
