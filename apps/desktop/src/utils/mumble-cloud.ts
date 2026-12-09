/** The OAuth client the Mumble Cloud server registers for this app. */
export const MUMBLE_CLIENT_ID = "mumble-desktop";

/**
 * Address of the Mumble Cloud server (apps/cloud), or null when this build
 * uses none. It signs people in and runs their requests on its own OpenRouter
 * key, so the key is never in the app.
 */
export function mumbleCloudUrl(): string | null {
  const value = process.env.MUMBLE_CLOUD_URL || __BUNDLED_MUMBLE_CLOUD_URL;
  return value ? value.trim().replace(/\/+$/, "") || null : null;
}

/** The address of the server's OpenRouter routes. Also the `resource` that the
 * app's access tokens are issued for. */
export const mumbleCloudApiUrl = (url: string): string => `${url}/v1`;

/** Whether this build can use Amical's own servers. */
export function amicalCloudAvailable(): boolean {
  return (
    !mumbleCloudUrl() && !!(process.env.API_ENDPOINT || __BUNDLED_API_ENDPOINT)
  );
}

interface SignedInState {
  isAuthenticated: boolean;
  userInfo?: { sub: string };
}

/**
 * The Amical account that history, notes and words belong to and sync with:
 * null when signed out, undefined when the account is not known. Always null
 * with Mumble Cloud, which stores no user data: everything stays on this
 * computer, whoever is signed in.
 */
export function amicalAccountId(
  auth: SignedInState | null | undefined,
): string | null | undefined {
  if (!auth?.isAuthenticated || mumbleCloudUrl()) return null;
  return auth.userInfo?.sub;
}
