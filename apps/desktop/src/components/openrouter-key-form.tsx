import { useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/trpc/react";

const OPENROUTER_KEYS_URL = "https://openrouter.ai/keys";

/** Checks an OpenRouter key with OpenRouter, then saves it. */
export function OpenRouterKeyForm({ onSaved }: { onSaved?: () => void }) {
  const { t } = useTranslation();
  const utils = api.useUtils();
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const validate = api.models.validateOpenRouterConnection.useMutation();
  const save = api.settings.setOpenRouterConfig.useMutation();
  // Not window.electronAPI.openExternal: the setup window does not have it.
  const openExternal = api.onboarding.openExternal.useMutation();
  const busy = validate.isPending || save.isPending;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const key = apiKey.trim();
    if (!key || busy) return;
    setError(null);
    try {
      const result = await validate.mutateAsync({ apiKey: key });
      if (result.rejected) {
        setError(t("openRouterKey.rejected"));
        return;
      }
      if (!result.success) {
        throw new Error(result.error ?? "");
      }
      await save.mutateAsync({ apiKey: key });
      await Promise.all([
        utils.settings.getModelProvidersConfig.invalidate(),
        utils.settings.getFormatterConfig.invalidate(),
        utils.models.getSyncedProviderModels.invalidate(),
      ]);
      setApiKey("");
      toast.success(t("openRouterKey.saved"));
      onSaved?.();
    } catch (err) {
      setError(
        t("openRouterKey.saveFailed", {
          message: err instanceof Error ? err.message : String(err),
        }),
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-3">
      <div className="space-y-2">
        <Label htmlFor="openrouter-key">{t("openRouterKey.label")}</Label>
        <Input
          id="openrouter-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder={t("openRouterKey.placeholder")}
          value={apiKey}
          aria-invalid={error !== null}
          aria-describedby={error ? "openrouter-key-error" : undefined}
          onChange={(event) => setApiKey(event.target.value)}
        />
        {error && (
          <p
            id="openrouter-key-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="link"
          className="px-0"
          onClick={() => openExternal.mutate({ url: OPENROUTER_KEYS_URL })}
        >
          {t("openRouterKey.getKey")}
          <ExternalLink className="size-4" />
        </Button>
        <Button type="submit" disabled={!apiKey.trim() || busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? t("openRouterKey.checking") : t("openRouterKey.save")}
        </Button>
      </div>
    </form>
  );
}
