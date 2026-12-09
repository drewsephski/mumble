import { oauthProvider } from "@better-auth/oauth-provider";
import { oauthProviderResourceClient } from "@better-auth/oauth-provider/resource-client";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { getMigrations } from "better-auth/db/migration";
import { jwt } from "better-auth/plugins";
import { sql } from "kysely";
import type { Config } from "./config.ts";
import { createOwnTables, type Database } from "./database.ts";
import { claimInvite, isInviteValid } from "./invites.ts";

/** The desktop app. It is public: it has no secret and proves itself with PKCE. */
export const DESKTOP_CLIENT_ID = "mumble-desktop";
const DESKTOP_REDIRECT_URIS = [
  "amical://oauth/callback",
  "amical-dev://oauth/callback",
];
const SCOPES = ["openid", "profile", "email", "offline_access"];

/** Set by this server on every request, never taken from the visitor. */
export const CLIENT_IP_HEADER = "x-mumble-client-ip";

export const MIN_PASSWORD_LENGTH = 12;

/** Access tokens are issued for this address and refused anywhere else. */
export const apiResource = (publicUrl: string) => `${publicUrl}/v1`;

const inviteRequired = () =>
  new APIError("FORBIDDEN", {
    code: "INVITE_REQUIRED",
    message: "This invite code doesn't match the email, or it has expired.",
  });

const inviteFrom = (body: unknown): { email: string; invite: string } => {
  const { email, invite } = (body ?? {}) as Record<string, unknown>;
  if (typeof email !== "string" || typeof invite !== "string") {
    throw inviteRequired();
  }
  return { email, invite };
};

/** Signs the user out of every copy of the app. */
export async function revokeAppTokens(
  db: Database,
  userId: string,
): Promise<void> {
  await sql`delete from "oauthAccessToken" where "userId" = ${userId}`.execute(
    db,
  );
  await sql`delete from "oauthRefreshToken" where "userId" = ${userId}`.execute(
    db,
  );
}

const buildOptions = (
  config: Config,
  db: Database,
  sendResetToken?: (token: string) => void,
) => {
  const { publicUrl } = config;
  return {
    appName: "Mumble",
    baseURL: publicUrl,
    secret: config.authSecret,
    database: { db, type: "postgres" },
    telemetry: { enabled: false },
    // The OAuth provider issues the tokens; this one would skip its checks.
    disabledPaths: ["/token"],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      revokeSessionsOnPasswordReset: true,
      // Better Auth leaves the app signed in after a password reset.
      onPasswordReset: ({ user }) => revokeAppTokens(db, user.id),
      // Only the command line can ask for a reset, so this stays unset in the
      // server and its public endpoint refuses.
      ...(sendResetToken && {
        sendResetPassword: async ({ token }) => sendResetToken(token),
      }),
    },
    // The browser session only has to last through one sign-in.
    session: { expiresIn: 60 * 60, disableSessionRefresh: true },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
        "/reset-password": { window: 60, max: 5 },
      },
    },
    advanced: {
      cookiePrefix: "mumble",
      useSecureCookies: publicUrl.startsWith("https:"),
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
    },
    hooks: {
      // Runs before Better Auth looks the email up, so without an invite the
      // answer is the same whether or not the account exists.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;
        const { email, invite } = inviteFrom(ctx.body);
        if (!(await isInviteValid(db, email, invite))) throw inviteRequired();
      }),
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user, ctx) => {
            const { invite } = inviteFrom(ctx?.body);
            if (!(await claimInvite(db, user.email, invite))) {
              throw inviteRequired();
            }
          },
        },
      },
    },
    plugins: [
      jwt({ disableSettingJwtHeader: true }),
      oauthProvider({
        loginPage: "/sign-in",
        // Never shown: the one registered app is ours and skips consent.
        consentPage: "/sign-in",
        scopes: SCOPES,
        grantTypes: ["authorization_code", "refresh_token"],
        resources: [apiResource(publicUrl)],
        enforcePerClientResources: false,
        accessTokenExpiresIn: 60 * 60,
        // A refresh whose answer was lost on the network can be repeated.
        // Without this, the repeat would sign the user out everywhere.
        refreshTokenReuseInterval: 60,
        customIdTokenClaims: ({ user }) => ({
          name: user.name,
          email: user.email,
        }),
      }),
    ],
  } satisfies BetterAuthOptions;
};

export interface AuthOptions {
  /** Command line only: receives the token of a requested password reset. */
  sendResetToken?: (token: string) => void;
}

/** Creates or updates the tables, then starts Better Auth. */
export async function createAuth(
  config: Config,
  db: Database,
  { sendResetToken }: AuthOptions = {},
) {
  const options = buildOptions(config, db, sendResetToken);
  await (await getMigrations(options)).runMigrations();
  await createOwnTables(db);

  const auth = betterAuth(options);
  await registerDesktopApp(auth);
  const verifier = oauthProviderResourceClient(auth).getActions();

  return {
    auth,
    /** The user an access token belongs to, or null when it is not valid. */
    async userIdFrom(authorization: string | undefined) {
      const token = authorization?.match(/^Bearer (\S+)$/i)?.[1];
      if (!token) return null;
      let subject: string | undefined;
      try {
        const payload = await verifier.verifyBearerToken(token, {
          verifyOptions: { audience: apiResource(config.publicUrl) },
        });
        subject = payload.sub;
      } catch (error) {
        if (isAPIError(error) && error.statusCode < 500) return null;
        throw error;
      }
      if (!subject) return null;
      // A removed user's token stays valid for up to an hour, so look.
      const { rows } =
        await sql`select 1 from "user" where id = ${subject}`.execute(db);
      return rows.length > 0 ? subject : null;
    },
  };
}

export type Auth = Awaited<ReturnType<typeof createAuth>>;

async function registerDesktopApp(
  auth: ReturnType<typeof betterAuth<ReturnType<typeof buildOptions>>>,
): Promise<void> {
  const { adapter } = await auth.$context;
  const where = [{ field: "clientId", value: DESKTOP_CLIENT_ID }];
  const now = new Date();
  const client = {
    name: "Mumble",
    redirectUris: DESKTOP_REDIRECT_URIS,
    scopes: SCOPES,
    grantTypes: ["authorization_code", "refresh_token"],
    responseTypes: ["code"],
    tokenEndpointAuthMethod: "none",
    applicationType: "native",
    requirePKCE: true,
    skipConsent: true,
    disabled: false,
    updatedAt: now,
  };
  const existing = await adapter.findOne({ model: "oauthClient", where });
  if (existing) {
    await adapter.update({ model: "oauthClient", where, update: client });
  } else {
    await adapter.create({
      model: "oauthClient",
      data: { ...client, clientId: DESKTOP_CLIENT_ID, createdAt: now },
    });
  }
}

/** Better Auth never deletes expired rows. */
export async function deleteExpired(db: Database): Promise<void> {
  for (const table of [
    "oauthAccessToken",
    "oauthRefreshToken",
    "session",
    "verification",
  ]) {
    await sql`delete from ${sql.table(table)} where "expiresAt" < now() - interval '1 day'`.execute(
      db,
    );
  }
  await sql`delete from invite where expires_at < now() - interval '30 days'`.execute(
    db,
  );
}
