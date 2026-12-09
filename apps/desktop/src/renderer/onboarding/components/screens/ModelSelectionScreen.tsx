import { useState } from "react";
import { OnboardingLayout } from "../shared/OnboardingLayout";
import { NavigationButtons } from "../shared/NavigationButtons";
import { ChoiceCard } from "../shared/ui";
import { useSystemRecommendation } from "../../hooks/useSystemRecommendation";
import { useLocalModelSupported } from "@/hooks/useLocalModelSupported";
import {
  ModelType,
  type ModelRecommendation,
} from "../../../../types/onboarding";
import { Cloud, Cpu, Check, Lock, Minus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { api } from "@/trpc/react";

interface ModelSelectionScreenProps {
  onNext: (
    modelType: ModelType,
    recommendation?: ModelRecommendation & { followed: boolean },
  ) => void;
  onBack: () => void;
  initialSelection?: ModelType;
}

/** Benefit line (check). */
function BulletLine({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2 text-[13px] leading-snug text-foreground/85">
      <Check size={14} strokeWidth={2.5} className="mt-0.5 shrink-0" />
      <span>{text}</span>
    </li>
  );
}

/** Caveat line (dash): something to know, not a selling point. */
function CaveatLine({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2 text-[13px] leading-snug text-muted-foreground">
      <Minus size={14} strokeWidth={2.5} className="mt-0.5 shrink-0" />
      <span>{text}</span>
    </li>
  );
}

function OptionHeading({
  icon,
  name,
  tag,
  badge,
}: {
  icon: React.ReactNode;
  name: string;
  tag: React.ReactNode;
  badge?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0 [&_svg]:size-5">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="text-heading text-xl">{name}</h3>
          {badge && (
            <span className="rounded-full bg-foreground px-2.5 py-1 text-[11px] font-semibold leading-none text-background">
              {badge}
            </span>
          )}
        </div>
        <div className="mt-1 text-[13px] leading-snug text-muted-foreground">
          {tag}
        </div>
      </div>
    </div>
  );
}

/**
 * The one real question of setup: Local or Cloud? Records the choice; the
 * branch's own setup (download / key / sign-in) runs on the next screen.
 *
 * The preselected, "Recommended" option is the one that gets this user
 * dictating with the least effort: Cloud when a Mumble account covers it,
 * otherwise whatever the hardware check suggests (Local on a capable machine,
 * since it needs no account or key), and Cloud when Local can't run here.
 */
export function ModelSelectionScreen({
  onNext,
  onBack,
  initialSelection,
}: ModelSelectionScreenProps) {
  const { t } = useTranslation();
  const { data: authStatus } = api.auth.getAuthStatus.useQuery();
  const { recommendation } = useSystemRecommendation();
  const { localSupported } = useLocalModelSupported();

  const recommended: ModelType =
    !authStatus?.isMumbleCloud &&
    localSupported &&
    recommendation?.suggested === ModelType.Local
      ? ModelType.Local
      : ModelType.Cloud;

  // Until the user picks, the selection follows the recommendation (which can
  // arrive a moment after the first paint).
  const [picked, setPicked] = useState<ModelType | undefined>(initialSelection);
  const selectedModel =
    picked === ModelType.Local && !localSupported
      ? ModelType.Cloud
      : (picked ?? recommended);

  // i18next returns the key string (not an array) when a key is missing or
  // when returnObjects is unsupported, so guard before iterating to avoid a
  // render-time `.map`/`.slice` crash on locales that drift from `en`.
  const toStringArray = (value: unknown): string[] =>
    Array.isArray(value) ? (value as string[]) : [];

  const cloudBullets = toStringArray(
    t("onboarding.modelSelection.cards.cloud.bullets", {
      returnObjects: true,
    }),
  );
  const localBullets = toStringArray(
    t("onboarding.modelSelection.cards.local.bullets", {
      returnObjects: true,
    }),
  );
  const localCaveats = toStringArray(
    t("onboarding.modelSelection.cards.local.caveats", {
      returnObjects: true,
    }),
  );

  const handleNext = () => {
    // Pass the full recommendation so it persists with the choice: followed
    // is meaningless in telemetry without what was suggested.
    onNext(
      selectedModel,
      recommendation
        ? {
            ...recommendation,
            followed: recommendation.suggested === selectedModel,
          }
        : undefined,
    );
  };

  const badge = t("onboarding.modelSelection.recommended");

  const localCard = (
    <ChoiceCard
      key="local"
      selected={selectedModel === ModelType.Local}
      disabled={!localSupported}
      onClick={() => setPicked(ModelType.Local)}
    >
      <OptionHeading
        icon={<Cpu />}
        name={t("onboarding.modelSelection.cards.local.name")}
        badge={
          localSupported && recommended === ModelType.Local ? badge : undefined
        }
        tag={
          localSupported ? (
            t("onboarding.modelSelection.cards.local.tag")
          ) : (
            <span className="inline-flex items-center gap-1.5 font-medium text-warn">
              <Lock size={12} />
              {t("onboarding.modelSelection.localUnsupported")}
            </span>
          )
        }
      />
      <ul className="mt-3.5 flex flex-col gap-1.5 pl-8">
        {localBullets.map((bullet, i) => (
          <BulletLine key={`b${i}`} text={bullet} />
        ))}
        <CaveatLine
          text={t("onboarding.modelSelection.cards.local.caveatLead")}
        />
        {localCaveats.map((caveat, i) => (
          <CaveatLine key={`c${i}`} text={caveat} />
        ))}
      </ul>
    </ChoiceCard>
  );

  const cloudCard = (
    <ChoiceCard
      key="cloud"
      selected={selectedModel === ModelType.Cloud}
      onClick={() => setPicked(ModelType.Cloud)}
    >
      <OptionHeading
        icon={<Cloud />}
        name={t("onboarding.modelSelection.cards.cloud.name")}
        badge={recommended === ModelType.Cloud ? badge : undefined}
        tag={t("onboarding.modelSelection.cards.cloud.tag")}
      />
      <ul className="mt-3.5 flex flex-col gap-1.5 pl-8">
        {cloudBullets.map((bullet, i) => (
          <BulletLine key={i} text={bullet} />
        ))}
        <CaveatLine
          text={t(
            authStatus?.isMumbleCloud
              ? "onboarding.modelSelection.cards.cloud.caveatAccount"
              : "onboarding.modelSelection.cards.cloud.caveat",
          )}
        />
      </ul>
    </ChoiceCard>
  );

  return (
    <OnboardingLayout
      title={t("onboarding.modelSelection.title")}
      subtitle={t("onboarding.modelSelection.subtitle")}
      footer={<NavigationButtons onBack={onBack} onNext={handleNext} />}
    >
      <div
        role="radiogroup"
        aria-label={t("onboarding.modelSelection.title")}
        className="flex flex-col gap-3"
      >
        {/* The recommended option goes first. */}
        {recommended === ModelType.Local
          ? [localCard, cloudCard]
          : [cloudCard, localCard]}
      </div>
    </OnboardingLayout>
  );
}
