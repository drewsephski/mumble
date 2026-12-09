import { mumbleCloudApiUrl, mumbleCloudUrl } from "../utils/mumble-cloud";
import { AuthenticationRequired, OpenRouterRefused } from "../types/errors";
import { runAuthEffect, type AuthService } from "./auth-service";
import type { SettingsService } from "./settings-service";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1";

/** How requests reach OpenRouter: directly with the user's own key, or through
 * Mumble Cloud, which adds its key to the requests of signed-in users. */
export interface OpenRouterAccess {
  source: "key" | "account";
  baseUrl: string;
  /** The bearer token. `renew` replaces one that the server refused. */
  getToken(options?: { renew: boolean }): Promise<string>;
}

export interface OpenRouterAccessDependencies {
  settingsService: Pick<
    SettingsService,
    "getOpenRouterConfig" | "getModelProvidersConfig"
  >;
  authService: Pick<
    AuthService,
    "getAuthState" | "getAccessToken" | "refreshTokenIfNeeded"
  >;
}

const withKey = (apiKey: string): OpenRouterAccess => ({
  source: "key",
  baseUrl: OPENROUTER_API_URL,
  getToken: async () => apiKey,
});

/**
 * A key the user saved in Settings wins, then the signed-in account, then the
 * developer's OPENROUTER_API_KEY. Null when there is none of them.
 */
export async function findOpenRouterAccess({
  settingsService,
  authService,
}: OpenRouterAccessDependencies): Promise<OpenRouterAccess | null> {
  const savedKey = (await settingsService.getModelProvidersConfig())?.openRouter
    ?.apiKey;
  if (savedKey) return withKey(savedKey);

  const cloudUrl = mumbleCloudUrl();
  if (
    cloudUrl &&
    (await runAuthEffect(authService.getAuthState()))?.isAuthenticated
  ) {
    return {
      source: "account",
      baseUrl: mumbleCloudApiUrl(cloudUrl),
      getToken: async (options) => {
        if (options?.renew) {
          await runAuthEffect(authService.refreshTokenIfNeeded(true));
        }
        const token = await runAuthEffect(authService.getAccessToken());
        if (!token) throw signInRequired();
        return token;
      },
    };
  }

  const key = (await settingsService.getOpenRouterConfig())?.apiKey;
  return key ? withKey(key) : null;
}

/** What to ask the user for when there is no access. */
export const openRouterAccessRequired = () =>
  mumbleCloudUrl()
    ? signInRequired()
    : new OpenRouterRefused({
        message: "No OpenRouter API key is set",
        reason: "key",
      });

const signInRequired = () =>
  new AuthenticationRequired({ message: "Sign in to Mumble required" });
