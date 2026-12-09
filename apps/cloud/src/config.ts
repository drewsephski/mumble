import { z } from "zod";

const isLocal = (url: URL) =>
  url.hostname === "localhost" || url.hostname === "127.0.0.1";

const optional = z
  .string()
  .optional()
  .transform((value) => value?.trim() || undefined);

const schema = z.object({
  PUBLIC_URL: z.url().transform((value, ctx) => {
    const url = new URL(value);
    if (url.protocol !== "https:" && !isLocal(url)) {
      ctx.addIssue("must use https, except on localhost");
    }
    if (url.pathname !== "/" || url.search || url.hash) {
      ctx.addIssue("must be only the address, such as https://example.com");
    }
    return url.origin;
  }),
  PORT: z.coerce.number().int().positive().default(8787),
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  OPENROUTER_API_KEY: z.string().trim().min(1),
  MONTHLY_LIMIT_PER_USER_USD: z.coerce.number().positive().default(3),
  MONTHLY_LIMIT_TOTAL_USD: z.coerce.number().positive().default(20),
  REQUESTS_PER_MINUTE_PER_USER: z.coerce.number().int().positive().default(30),
  CLIENT_IP_HEADER: optional,
});

export interface Config {
  publicUrl: string;
  port: number;
  databaseUrl: string;
  authSecret: string;
  openRouterApiKey: string;
  limits: Limits;
  clientIpHeader?: string;
}

export interface Limits {
  monthlyPerUserUsd: number;
  monthlyTotalUsd: number;
  requestsPerMinute: number;
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const result = schema.safeParse(env);
  if (!result.success) {
    // Names and reasons only: a value here can be a secret.
    const problems = result.error.issues.map(
      (issue) => `  ${issue.path.join(".")}: ${issue.message}`,
    );
    throw new Error(`Invalid configuration:\n${problems.join("\n")}`);
  }
  const value = result.data;
  return {
    publicUrl: value.PUBLIC_URL,
    port: value.PORT,
    databaseUrl: value.DATABASE_URL,
    authSecret: value.BETTER_AUTH_SECRET,
    openRouterApiKey: value.OPENROUTER_API_KEY,
    limits: {
      monthlyPerUserUsd: value.MONTHLY_LIMIT_PER_USER_USD,
      monthlyTotalUsd: value.MONTHLY_LIMIT_TOTAL_USD,
      requestsPerMinute: value.REQUESTS_PER_MINUTE_PER_USER,
    },
    clientIpHeader: value.CLIENT_IP_HEADER,
  };
}
