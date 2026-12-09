import { createHash, randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { Kysely, PGliteDialect } from "kysely";
import { vi } from "vitest";
import { createApp } from "../src/app.ts";
import { createAuth, DESKTOP_CLIENT_ID } from "../src/auth.ts";
import type { Config } from "../src/config.ts";
import type { callOpenRouter } from "../src/openrouter.ts";
import { createInvite } from "../src/invites.ts";

export const URL_BASE = "http://localhost:8787";
export const REDIRECT = "amical://oauth/callback";
export const PASSWORD = "correct horse battery";
export const SERVER_KEY = "sk-or-the-server-key";

export async function startServer(limits: Partial<Config["limits"]> = {}) {
  const config: Config = {
    publicUrl: URL_BASE,
    port: 8787,
    databaseUrl: "unused",
    authSecret: "test-secret-test-secret-test-secret",
    openRouterApiKey: SERVER_KEY,
    clientIpHeader: "x-test-ip",
    limits: {
      monthlyPerUserUsd: 3,
      monthlyTotalUsd: 20,
      requestsPerMinute: 30,
      ...limits,
    },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = new Kysely<any>({
    dialect: new PGliteDialect({ pglite: new PGlite() }),
  });
  let resetToken: string | undefined;
  const auth = await createAuth(config, db, {
    sendResetToken: (token) => (resetToken = token),
  });
  const callUpstream = vi.fn<typeof callOpenRouter>(async () => ({
    status: 200,
    body: { text: "hello", usage: { cost: 0.0001 } },
    costUsd: 0.0001,
  }));
  const app = createApp({ config, db, auth, callUpstream });

  let visitor = 0;
  const post = (path: string, body: unknown, headers = {}) =>
    app.request(`${URL_BASE}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: URL_BASE,
        // A new address each time, except where a test sets one.
        "x-test-ip": `203.0.113.${++visitor % 250}`,
        ...headers,
      },
      body: JSON.stringify(body),
    });

  const signUp = async (email: string, extra: Record<string, unknown> = {}) =>
    post("/api/auth/sign-up/email", {
      email,
      name: "Test Person",
      password: PASSWORD,
      invite: await createInvite(db, email),
      ...extra,
    });

  /** What the desktop app sends to open the sign-in page. */
  const openSignIn = async (changes: Record<string, string> = {}) => {
    const verifier = randomBytes(32).toString("base64url");
    const query = new URLSearchParams({
      client_id: DESKTOP_CLIENT_ID,
      redirect_uri: REDIRECT,
      response_type: "code",
      scope: "openid profile email offline_access",
      prompt: "login",
      state: "state-1",
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256",
      resource: `${URL_BASE}/v1`,
      ...changes,
    });
    const response = await app.request(
      `${URL_BASE}/api/auth/oauth2/authorize?${query}`,
      { headers: { "x-test-ip": `198.51.100.${++visitor % 250}` } },
    );
    const location = response.headers.get("location") ?? "";
    return { verifier, response, location };
  };

  const token = (fields: Record<string, string>) =>
    app.request(`${URL_BASE}/api/auth/oauth2/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "x-test-ip": `192.0.2.${++visitor % 250}`,
      },
      body: new URLSearchParams({
        client_id: DESKTOP_CLIENT_ID,
        resource: `${URL_BASE}/v1`,
        ...fields,
      }),
    });

  const signIn = async (email: string, password = PASSWORD) => {
    const { verifier, location } = await openSignIn();
    const oauth_query = new URL(location, URL_BASE).search.slice(1);
    const response = await post("/api/auth/sign-in/email", {
      email,
      password,
      oauth_query,
    });
    const result = (await response.json()) as { url?: string };
    const code = new URL(result.url ?? "").searchParams.get("code")!;
    const exchanged = await token({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT,
      code_verifier: verifier,
    });
    return {
      code,
      verifier,
      tokens: (await exchanged.json()) as Record<string, string>,
    };
  };

  return {
    app,
    db,
    auth,
    config,
    post,
    signUp,
    signIn,
    openSignIn,
    token,
    callUpstream,
    resetTokenFor: async (email: string) => {
      await auth.auth.api.requestPasswordReset({ body: { email } });
      return resetToken!;
    },
  };
}

export type Server = Awaited<ReturnType<typeof startServer>>;

export function wav(seconds: number): string {
  const data = Buffer.alloc(Math.round(seconds * 32_000));
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(16_000, 24);
  header.writeUInt32LE(32_000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]).toString("base64");
}

export const speech = (extra: Record<string, unknown> = {}, seconds = 1) => ({
  model: "openai/whisper-large-v3-turbo",
  input_audio: { data: wav(seconds), format: "wav" },
  ...extra,
});
