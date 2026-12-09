import { getConnInfo } from "@hono/node-server/conninfo";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { CLIENT_IP_HEADER, type Auth } from "./auth.ts";
import type { Config } from "./config.ts";
import type { Database } from "./database.ts";
import {
  callOpenRouter,
  requestSchemas,
  type UpstreamResponse,
} from "./openrouter.ts";
import { pages } from "./pages.ts";
import { reserve, settle, type UsageKind } from "./usage.ts";

const KILOBYTE = 1024;
const MAX_BODY_BYTES: Record<UsageKind, number> = {
  // 130 seconds of audio as base64, and a full dictionary
  speech: 6 * 1024 * KILOBYTE,
  cleanup: 256 * KILOBYTE,
};

const failure = (
  c: Context,
  status: 400 | 401 | 402 | 413 | 429 | 500 | 502 | 503,
  code: string,
  message: string,
) => c.json({ error: { code, message } }, status);

const tooLarge = (c: Context) =>
  failure(c, 413, "too_large", "The request is too large.");

const upstreamMessage = (body: unknown): string => {
  const message = (body as { error?: { message?: unknown } } | null)?.error
    ?.message;
  return typeof message === "string" ? message : "The request was refused.";
};

export interface AppDependencies {
  config: Config;
  db: Database;
  auth: Auth;
  callUpstream?: typeof callOpenRouter;
}

export function createApp({
  config,
  db,
  auth,
  callUpstream = callOpenRouter,
}: AppDependencies) {
  const app = new Hono();

  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        connectSrc: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
      },
      referrerPolicy: "no-referrer",
      strictTransportSecurity: config.publicUrl.startsWith("https:")
        ? "max-age=31536000"
        : false,
    }),
  );

  app.get("/health", (c) => c.json({ ok: true }));
  app.route("/", pages);

  app.all(
    "/api/auth/*",
    bodyLimit({ maxSize: 64 * KILOBYTE, onError: tooLarge }),
    (c) => {
      const request = new Request(c.req.raw);
      // Overwrite, so a visitor cannot pick the address they are limited by.
      request.headers.delete(CLIENT_IP_HEADER);
      const address = clientAddress(c, config.clientIpHeader);
      if (address) request.headers.set(CLIENT_IP_HEADER, address);
      return auth.auth.handler(request);
    },
  );

  const forward = (kind: UsageKind) => async (c: Context) => {
    const userId = await auth.userIdFrom(c.req.header("authorization"));
    if (!userId) {
      return failure(c, 401, "sign_in_required", "Sign in to Mumble.");
    }

    const json: unknown = await c.req.json().catch(() => null);
    const parsed = requestSchemas[kind].safeParse(json);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return failure(
        c,
        400,
        "invalid_request",
        `${issue?.path.join(".") || "request"}: ${issue?.message}`,
      );
    }

    const reservation = await reserve(db, config.limits, {
      userId,
      kind,
      maxCostUsd: parsed.data.maxCostUsd,
    });
    if (!reservation.ok) {
      switch (reservation.reason) {
        case "too-many-requests":
          return failure(
            c,
            429,
            "too_many_requests",
            "Too many requests. Wait a minute.",
          );
        case "user-limit":
          return failure(
            c,
            402,
            "monthly_limit_reached",
            "You have reached this month's limit.",
          );
        case "total-limit":
          console.error("The monthly spending limit for all users is reached");
          return failure(
            c,
            402,
            "monthly_limit_reached",
            "Mumble Cloud has reached this month's limit.",
          );
      }
    }

    let response: UpstreamResponse;
    try {
      response = await callUpstream(
        config.openRouterApiKey,
        parsed.data,
        c.req.raw.signal,
      );
    } catch (error) {
      // OpenRouter may have done the work, so the booked cost stays.
      console.error("OpenRouter request failed", {
        kind,
        error: error instanceof Error ? error.name : "unknown",
      });
      return failure(c, 502, "upstream_failed", "The request did not finish.");
    }

    const { status, body, costUsd } = response;
    if (status >= 200 && status < 300) {
      if (costUsd !== undefined) await settle(db, reservation.id, costUsd);
      return c.json(body as object);
    }
    await settle(db, reservation.id, 0);
    const message = upstreamMessage(body);
    if (status === 400) return failure(c, 400, "invalid_request", message);
    if (status === 429) {
      return failure(
        c,
        429,
        "too_many_requests",
        "The model is busy. Try again.",
      );
    }
    // A problem with the server's own key or credit is not the user's to see.
    console.error("OpenRouter refused a request", { kind, status, message });
    return failure(c, 503, "unavailable", "Mumble Cloud is not available.");
  };

  for (const [path, kind] of [
    ["/v1/audio/transcriptions", "speech"],
    ["/v1/chat/completions", "cleanup"],
  ] as const) {
    app.post(
      path,
      bodyLimit({ maxSize: MAX_BODY_BYTES[kind], onError: tooLarge }),
      forward(kind),
    );
  }

  app.onError((error, c) => {
    console.error("Request failed", c.req.method, c.req.path, error);
    return failure(c, 500, "internal_error", "Something went wrong.");
  });

  return app;
}

function clientAddress(c: Context, header?: string): string | undefined {
  if (header) return c.req.header(header)?.trim() || undefined;
  try {
    return getConnInfo(c).remote.address;
  } catch {
    return undefined; // not behind a real socket, as in tests
  }
}
