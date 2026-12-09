import React from "react";
import { OnboardingLayout } from "../shared/OnboardingLayout";
import { NavigationButtons } from "../shared/NavigationButtons";
import { DoneMark, InfoRow } from "../shared/ui";
import { KeycapSentence, KEYS_SENTINEL } from "@/components/keycap-sentence";
import { Cpu, Cloud, Keyboard, Mic } from "lucide-react";
import { ModelType } from "../../../../types/onboarding";
import { findInstalledLocalModel } from "@/constants/models";
import { useTranslation } from "react-i18next";
import { api } from "@/trpc/react";
import { useActiveMicrophone } from "@/hooks/useActiveMicrophone";

interface CompletionScreenProps {
  onComplete: () => void;
  onBack: () => void;
  modelType: ModelType;
}

/**
 * "Done": the setup summary (speech model / shortcut / microphone) and
 * "Start using Mumble". The progress rail has nothing left to say here, so
 * the foot of the field carries the walking figure instead. Mic and shortcut
 * were configured in their own earlier steps; this screen only reflects the
 * final setup.
 */
export function CompletionScreen({
  onComplete,
  onBack,
  modelType,
}: CompletionScreenProps) {
  const { t } = useTranslation();
  const { data: shortcuts } = api.settings.getShortcuts.useQuery();

  const isLocal = modelType === ModelType.Local;
  // Name the model that's actually installed rather than assuming the
  // recommended one.
  const { data: downloadedModels } = api.models.getDownloadedModels.useQuery(
    undefined,
    { enabled: isLocal },
  );
  const installedModel = findInstalledLocalModel(downloadedModels);
  const speechValue = isLocal
    ? t("onboarding.completion.summary.localModel", {
        model: installedModel?.name || installedModel?.id || "Whisper",
      })
    : t("onboarding.completion.summary.cloudModel");
  const SpeechIcon = isLocal ? Cpu : Cloud;

  const shortcutValue = (
    <KeycapSentence
      className="gap-1"
      sentence={t("onboarding.completion.summary.shortcutValue", {
        key: KEYS_SENTINEL,
      })}
      codes={shortcuts?.pushToTalk[0] ?? []}
      kbdClassName="rounded border border-foreground/20 bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground"
    />
  );

  const { label: micValue } = useActiveMicrophone();

  const rows: { icon: typeof Mic; label: string; value: React.ReactNode }[] = [
    {
      icon: SpeechIcon,
      label: t("onboarding.completion.summary.speechModel"),
      value: speechValue,
    },
    {
      icon: Keyboard,
      label: t("onboarding.completion.summary.shortcut"),
      value: shortcutValue,
    },
    {
      icon: Mic,
      label: t("onboarding.completion.summary.microphone"),
      value: micValue,
    },
  ];

  return (
    <OnboardingLayout
      title={t("onboarding.completion.title")}
      subtitle={t("onboarding.completion.subtitle")}
      fieldArt={
        <img
          src="assets/illustrations/illustration-walk.png"
          alt=""
          draggable={false}
          className="pointer-events-none -mb-9 h-[38vh] max-h-[340px] select-none self-end object-contain object-bottom"
        />
      }
      footer={
        <NavigationButtons
          onBack={onBack}
          onComplete={onComplete}
          showBack={true}
          showNext={false}
          showComplete={true}
          completeLabel={t("onboarding.completion.start")}
        />
      }
    >
      <div className="flex w-full flex-col gap-[9px]">
        {rows.map(({ icon: Icon, label, value }) => (
          <InfoRow
            key={label}
            className="gap-[13px] px-[17px] py-3.5"
            tileClassName="size-[34px]"
            icon={<Icon size={20} />}
            title={label}
            description={value}
            trailing={<DoneMark />}
          />
        ))}
      </div>
    </OnboardingLayout>
  );
}
