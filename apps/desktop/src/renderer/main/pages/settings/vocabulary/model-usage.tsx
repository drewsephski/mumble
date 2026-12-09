import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";

/** Says how many dictionary words the speech model can use, and offers a
 * model that can use more. */
export function DictionaryModelUsage() {
  const { t } = useTranslation();
  const utils = api.useUtils();
  const { data: usage } = api.vocabulary.getModelUsage.useQuery();
  api.models.onSelectionChanged.useSubscription(undefined, {
    onData: () => void utils.vocabulary.getModelUsage.invalidate(),
  });
  const alternative = usage?.alternative;
  const switchModel = api.models.setSelectedModel.useMutation({
    onSuccess: () => {
      void utils.models.getSelectedModel.invalidate();
      void utils.vocabulary.getModelUsage.invalidate();
      toast.success(
        t("settings.vocabulary.modelUsage.switched", {
          model: alternative?.name,
        }),
      );
    },
    onError: (error) =>
      toast.error(
        t("settings.vocabulary.modelUsage.switchFailed", {
          message: error.message,
        }),
      ),
  });

  if (!usage || usage.words === 0) return null;

  const { model, words, usable } = usage;
  return (
    <div className="mb-4 flex items-center justify-between gap-4 text-sm text-muted-foreground">
      <p role="status">
        {usable === 0
          ? t("settings.vocabulary.modelUsage.none", { model })
          : usable < words
            ? t("settings.vocabulary.modelUsage.some", { model, usable, words })
            : t("settings.vocabulary.modelUsage.all", { model, words })}
      </p>
      {alternative && (
        <Button
          variant="outline"
          size="sm"
          disabled={switchModel.isPending}
          onClick={() => switchModel.mutate({ modelId: alternative.id })}
        >
          {t("settings.vocabulary.modelUsage.switch", {
            model: alternative.name,
          })}
        </Button>
      )}
    </div>
  );
}
