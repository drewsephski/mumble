import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { safeStorage, shell } from "electron";
import { Effect } from "effect";

import { AuthService, runAuthEffect } from "../../src/services/auth-service";
import {
  getLogoutStatus,
  logoutAndClearUserData,
} from "../../src/services/logout";
import { getSettingsSection } from "../../src/db/app-settings";
import { createVocabularyWord, getVocabulary } from "../../src/db/vocabulary";
import { createTestDatabase, type TestDatabase } from "../helpers/test-db";
import { setTestDatabase } from "../setup";
import { logger } from "../../src/main/logger";

const CLOUD = "https://cloud.test";
const ID_TOKEN = `header.${Buffer.from(
  JSON.stringify({ sub: "user-1", email: "ada@example.com" }),
).toString("base64url")}.signature`;

describe("signing in to Mumble Cloud", () => {
  let testDb: TestDatabase;
  let authService: AuthService;
  const fetchMock = vi.fn<typeof fetch>();

  const tokens = (overrides = {}) =>
    new Response(
      JSON.stringify({
        access_token: "access-1",
        refresh_token: "refresh-1",
        id_token: ID_TOKEN,
        token_type: "Bearer",
        expires_in: 3600,
        ...overrides,
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  const form = (call: number) =>
    Object.fromEntries(
      new URLSearchParams(String(fetchMock.mock.calls[call][1]?.body)),
    );
  const openedUrl = () =>
    new URL(String(vi.mocked(shell.openExternal).mock.lastCall?.[0]));

  async function signIn() {
    await runAuthEffect(authService.login());
    const state = openedUrl().searchParams.get("state");
    await runAuthEffect(authService.handleAuthCallback("code-1", state));
  }

  beforeEach(async () => {
    process.env.MUMBLE_CLOUD_URL = `${CLOUD}/`;
    vi.spyOn(safeStorage, "isEncryptionAvailable").mockReturnValue(true);
    testDb = await createTestDatabase();
    setTestDatabase(testDb.db);
    authService = AuthService.createForTests();
    fetchMock.mockReset().mockImplementation(async () => tokens());
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(async () => {
    await Effect.runPromise(authService.shutdown());
    delete process.env.MUMBLE_CLOUD_URL;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    await testDb.close();
  });

  it("signs in through the browser and asks for a token for the server's API", async () => {
    await signIn();

    const url = openedUrl();
    expect(url.origin + url.pathname).toBe(
      `${CLOUD}/api/auth/oauth2/authorize`,
    );
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: "mumble-desktop",
      redirect_uri: "amical-dev://oauth/callback",
      prompt: "login",
      resource: `${CLOUD}/v1`,
      code_challenge_method: "S256",
    });
    expect(fetchMock.mock.calls[0][0]).toBe(`${CLOUD}/api/auth/oauth2/token`);
    expect(form(0)).toMatchObject({
      grant_type: "authorization_code",
      code: "code-1",
      resource: `${CLOUD}/v1`,
    });
    expect(await runAuthEffect(authService.getAccessToken())).toBe("access-1");
  });

  it("stores the tokens encrypted and keeps them out of the log", async () => {
    const logs = [
      vi.spyOn(logger.main, "info"),
      vi.spyOn(logger.main, "debug"),
    ];

    await signIn();

    const stored = JSON.stringify(await getSettingsSection("auth"));
    const logged = JSON.stringify(logs.flatMap((log) => log.mock.calls));
    const state = openedUrl().searchParams.get("state")!;
    for (const secret of ["access-1", "refresh-1", ID_TOKEN]) {
      expect(stored).not.toContain(secret);
      expect(logged).not.toContain(secret);
    }
    expect(logged).not.toContain(state);
  });

  it("asks for a new sign-in when the saved tokens cannot be decrypted", async () => {
    await signIn();
    vi.spyOn(safeStorage, "decryptString").mockImplementation(() => {
      throw new Error("wrong key");
    });

    const state = await runAuthEffect(authService.getAuthState());

    expect(state).toMatchObject({
      isAuthenticated: false,
      accessToken: null,
      userInfo: { sub: "user-1" },
    });
  });

  it("gives Amical's services no token", async () => {
    await signIn();
    expect(await runAuthEffect(authService.getIdToken())).toBeNull();
  });

  it("refreshes with a form for the same API", async () => {
    await signIn();
    fetchMock.mockResolvedValueOnce(
      tokens({ access_token: "access-2", refresh_token: "refresh-2" }),
    );

    await runAuthEffect(authService.refreshTokenIfNeeded(true));

    expect(form(1)).toMatchObject({
      grant_type: "refresh_token",
      refresh_token: "refresh-1",
      resource: `${CLOUD}/v1`,
    });
    expect(await runAuthEffect(authService.getAccessToken())).toBe("access-2");
  });

  it("reports a refused sign-in, but only for the one in progress", async () => {
    const failed = vi.fn();
    authService.on("auth-error", failed);
    await runAuthEffect(authService.login());

    authService.rejectAuthCallback("someone-elses-state", "access_denied");
    expect(failed).not.toHaveBeenCalled();

    authService.rejectAuthCallback(
      openedUrl().searchParams.get("state"),
      "access_denied",
    );
    expect(failed).toHaveBeenCalledOnce();
  });

  it("signs out on the server and keeps the words on this computer", async () => {
    await createVocabularyWord({ word: "Siobhan" });
    await signIn();
    expect(getLogoutStatus()).toEqual({ hasPendingChanges: false });

    await logoutAndClearUserData({ authService });

    expect(fetchMock.mock.lastCall?.[0]).toBe(
      `${CLOUD}/api/auth/oauth2/revoke`,
    );
    expect(form(1)).toMatchObject({
      client_id: "mumble-desktop",
      token: "refresh-1",
    });
    expect(await runAuthEffect(authService.getAccessToken())).toBeNull();
    expect((await getVocabulary()).map(({ word }) => word)).toEqual([
      "Siobhan",
    ]);
  });

  it("signs out even when the server cannot be reached", async () => {
    await signIn();
    fetchMock.mockRejectedValue(new Error("offline"));

    await logoutAndClearUserData({ authService });

    expect(await runAuthEffect(authService.isAuthenticated())).toBe(false);
  });
});
