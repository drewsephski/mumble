import { sql } from "kysely";
import { beforeAll, describe, expect, it } from "vitest";
import {
  PASSWORD,
  REDIRECT,
  URL_BASE,
  speech,
  startServer,
  type Server,
} from "./helpers.ts";

const claims = (jwt: string) =>
  JSON.parse(Buffer.from(jwt.split(".")[1]!, "base64url").toString());

describe("sign-in", () => {
  let server: Server;
  const dictate = (token?: string) =>
    server.post(
      "/v1/audio/transcriptions",
      speech(),
      token ? { Authorization: `Bearer ${token}` } : {},
    );

  beforeAll(async () => {
    server = await startServer();
    expect((await server.signUp("ada@example.com")).status).toBe(200);
  });

  it("gives the app tokens that work for dictation", async () => {
    const { tokens } = await server.signIn("ada@example.com");

    expect(claims(tokens.id_token!)).toMatchObject({
      email: "ada@example.com",
      name: "Test Person",
    });
    expect(tokens.refresh_token).toBeTruthy();
    expect(Number(tokens.expires_in)).toBe(3600);
    expect((await dictate(tokens.access_token)).status).toBe(200);
  });

  it("refuses dictation without a valid access token", async () => {
    const { tokens } = await server.signIn("ada@example.com");
    const [header, payload] = tokens.access_token!.split(".");

    expect((await dictate()).status).toBe(401);
    expect((await dictate("nonsense")).status).toBe(401);
    expect((await dictate(`${header}.${payload}.AAAA`)).status).toBe(401);
    // Issued for the app, not for this API.
    expect((await dictate(tokens.id_token)).status).toBe(401);
    expect((await dictate(tokens.refresh_token)).status).toBe(401);
  });

  it("refuses a token that was not requested for dictation", async () => {
    const { verifier, location } = await server.openSignIn();
    const signedIn = await server.post("/api/auth/sign-in/email", {
      email: "ada@example.com",
      password: PASSWORD,
      oauth_query: new URL(location, URL_BASE).search.slice(1),
    });
    const { url } = (await signedIn.json()) as { url: string };
    const response = await server.token({
      grant_type: "authorization_code",
      code: new URL(url).searchParams.get("code")!,
      redirect_uri: REDIRECT,
      code_verifier: verifier,
      resource: "https://elsewhere.example/v1",
    });
    expect(response.status).toBe(400);
  });

  it("sends the code only to the app's own address", async () => {
    const { location, response } = await server.openSignIn({
      redirect_uri: "https://evil.example/callback",
    });
    expect(response.status).toBeGreaterThanOrEqual(300);
    expect(location).not.toContain("evil.example");
  });

  it("needs the matching PKCE verifier, and a code works once", async () => {
    const first = await server.signIn("ada@example.com");
    const reused = await server.token({
      grant_type: "authorization_code",
      code: first.code,
      redirect_uri: REDIRECT,
      code_verifier: first.verifier,
    });
    expect(reused.status).toBeGreaterThanOrEqual(400);

    const { location } = await server.openSignIn();
    const signedIn = await server.post("/api/auth/sign-in/email", {
      email: "ada@example.com",
      password: PASSWORD,
      oauth_query: new URL(location, URL_BASE).search.slice(1),
    });
    const { url } = (await signedIn.json()) as { url: string };
    const stolen = await server.token({
      grant_type: "authorization_code",
      code: new URL(url).searchParams.get("code")!,
      redirect_uri: REDIRECT,
      code_verifier: "x".repeat(43),
    });
    expect(stolen.status).toBeGreaterThanOrEqual(400);
  });

  it("refuses a changed sign-in request", async () => {
    const { location } = await server.openSignIn();
    const query = new URL(location, URL_BASE).searchParams;
    query.set("redirect_uri", "https://evil.example/callback");
    const response = await server.post("/api/auth/sign-in/email", {
      email: "ada@example.com",
      password: PASSWORD,
      oauth_query: query.toString(),
    });
    expect(response.status).toBe(400);
  });

  it("refreshes, also after the browser session is gone", async () => {
    const { tokens } = await server.signIn("ada@example.com");
    await sql`delete from session`.execute(server.db);

    const response = await server.token({
      grant_type: "refresh_token",
      refresh_token: tokens.refresh_token!,
    });
    expect(response.status).toBe(200);
    const next = (await response.json()) as Record<string, string>;
    expect(next.refresh_token).not.toBe(tokens.refresh_token);
    expect((await dictate(next.access_token)).status).toBe(200);
  });

  it("slows down password guessing, whatever address the guesser claims", async () => {
    const guess = (claimed: string) =>
      server.post(
        "/api/auth/sign-in/email",
        { email: "ada@example.com", password: "wrong wrong wrong" },
        { "x-test-ip": "198.18.0.1", "x-mumble-client-ip": claimed },
      );
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 7; attempt++) {
      statuses.push((await guess(`10.0.0.${attempt}`)).status);
    }
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses.slice(5)).toEqual([429, 429]);
  });
});

describe("accounts", () => {
  let server: Server;
  beforeAll(async () => {
    server = await startServer();
  });
  const userCount = async () =>
    (await sql`select id from "user"`.execute(server.db)).rows.length;

  it("needs an invite made for that email", async () => {
    expect(
      (await server.signUp("eve@example.com", { invite: "x" })).status,
    ).toBe(403);
    expect(
      (await server.signUp("eve@example.com", { invite: undefined })).status,
    ).toBe(403);
    // A valid invite, for somebody else.
    expect(
      (await server.signUp("bob@example.com", { email: "eve@example.com" }))
        .status,
    ).toBe(403);
    expect(await userCount()).toBe(0);
  });

  it("uses an invite once", async () => {
    const { createInvite } = await import("../src/invites.ts");
    const invite = await createInvite(server.db, "ada@example.com");
    expect((await server.signUp("ada@example.com", { invite })).status).toBe(
      403,
    ); // replaced by the newer invite
    expect((await server.signUp("ada@example.com")).status).toBe(200);
    expect(await userCount()).toBe(1);
  });

  it("does not reveal who has an account", async () => {
    const taken = await server.signUp("ada@example.com", { invite: "guess" });
    const free = await server.signUp("new@example.com", { invite: "guess" });
    expect([taken.status, await taken.text()]).toEqual([
      free.status,
      await free.text(),
    ]);
  });

  it("signs the app out when the password is reset", async () => {
    const { tokens } = await server.signIn("ada@example.com");
    const token = await server.resetTokenFor("ada@example.com");
    const reset = await server.post("/api/auth/reset-password", {
      token,
      newPassword: "a different password",
    });
    expect(reset.status).toBe(200);
    const refreshed = await server.token({
      grant_type: "refresh_token",
      refresh_token: tokens.refresh_token!,
    });
    expect(refreshed.status).toBeGreaterThanOrEqual(400);
  });

  it("stops a removed user at once", async () => {
    await server.signUp("gone@example.com");
    const { tokens } = await server.signIn("gone@example.com");
    const dictate = () =>
      server.post("/v1/audio/transcriptions", speech(), {
        Authorization: `Bearer ${tokens.access_token}`,
      });
    expect((await dictate()).status).toBe(200);
    await sql`delete from "user" where email = 'gone@example.com'`.execute(
      server.db,
    );
    expect((await dictate()).status).toBe(401);
  });
});
