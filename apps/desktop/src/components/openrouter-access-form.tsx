import { ExternalLink, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { OpenRouterKeyForm } from "@/components/openrouter-key-form";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";

/** The two ways to use OpenRouter models in a Mumble Cloud build: sign in, or
 * add a key of one's own. The caller watches for the sign-in to finish. */
export function OpenRouterAccessForm({ onSaved }: { onSaved?: () => void }) {
  const { t } = useTranslation();
  const login = api.auth.login.useMutation({
    onSuccess: () => toast.info(t("onboarding.signIn.toast.loginInBrowser")),
    onError: (error) => {
      console.error("Failed to start sign-in:", error);
      toast.error(t("onboarding.signIn.error.loginStartFailed"));
    },
  });

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Button
          className="w-full"
          disabled={login.isPending}
          onClick={() => login.mutate()}
        >
          {login.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ExternalLink className="size-4" />
          )}
          {t("openRouterAccess.signIn")}
        </Button>
        <p className="text-xs text-muted-foreground">
          {t("openRouterAccess.fine")}
        </p>
      </div>
      <div className="space-y-3 border-t pt-4">
        <p className="text-sm font-medium">{t("openRouterAccess.ownKey")}</p>
        <OpenRouterKeyForm onSaved={onSaved} />
      </div>
    </div>
  );
}
