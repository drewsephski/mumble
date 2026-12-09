import { sql } from "kysely";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { loadConfig } from "../src/config.ts";
import { SERVER_KEY, speech, startServer, type Server } from "./helpers.ts";

const cleanup = (extra: Record<string, unknown> = {}) => ({
  model: "anthropic/claude-haiku-5.5",
  messages: [{ role: "user", content: "um hello" }],
  ...extra,
});

describe("OpenRouter access", () => {
  let server: Server;
  let accessToken: string;
  const send = (path: string, body: unknown, token = accessToken) =>
    server.post(path, body, { Authorization: `Bearer ${token}` });
  const transcribe = (body: unknown = speech()) =>
    send("/v1/audio/transcriptions", body);
  const spent = async () => {
    const { rows } = await sql<{
      cost_usd: number;
    }>`select cost_usd from usage_record order by id`.execute(server.db);
    return rows.map((row) => row.cost_usd);
  };

  beforeAll(async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    server = await startServer({
      monthlyPerUserUsd: 1,
      monthlyTotalUsd: 1.5,
      requestsPerMinute: 4,
    });
    await server.signUp("ada@example.com");
    accessToken = (await server.signIn("ada@example.com")).tokens.access_token!;
  });
  beforeEach(async () => {
    await sql`delete from usage_record`.execute(server.db);
    server.callUpstream.mockClear();
  });

  it("uses the server's key and never returns it", async () => {
    const response = await transcribe(speech({ prompt: "Mumble" }));
    expect(response.status).toBe(200);
    expect(server.callUpstream.mock.calls[0]![0]).toBe(SERVER_KEY);
    expect(server.callUpstream.mock.calls[0]![1].body).toMatchObject({
      model: "openai/whisper-large-v3-turbo",
      prompt: "Mumble",
      provider: { order: ["groq"], allow_fallbacks: true },
    });
    const everything =
      JSON.stringify([...response.headers]) + (await response.text());
    expect(everything).not.toContain(SERVER_KEY);
  });

  it("only runs the app's models, without extras", async () => {
    expect((await transcribe(speech({ model: "openai/gpt-5" }))).status).toBe(
      400,
    );
    const chat = "/v1/chat/completions";
    expect(
      (await send(chat, cleanup({ model: "anthropic/claude-opus-5.5" })))
        .status,
    ).toBe(400);
    expect((await send(chat, cleanup({ max_tokens: 100_000 }))).status).toBe(
      400,
    );
    expect(server.callUpstream).not.toHaveBeenCalled();

    const extras = { tools: [{}], plugins: [{ id: "web" }], models: ["x"] };
    expect((await send(chat, cleanup(extras))).status).toBe(200);
    expect(Object.keys(server.callUpstream.mock.calls[0]![1].body)).toEqual([
      "model",
      "messages",
      "max_tokens",
      "reasoning",
    ]);
  });

  it("refuses audio that is not a short recording", async () => {
    expect((await transcribe(speech({}, 131))).status).toBe(400);
    const notWav = {
      data: Buffer.from("hi").toString("base64"),
      format: "wav",
    };
    expect((await transcribe(speech({ input_audio: notWav }))).status).toBe(
      400,
    );
    const huge = { data: "A".repeat(7 * 1024 * 1024), format: "wav" };
    expect((await transcribe(speech({ input_audio: huge }))).status).toBe(413);
    expect(server.callUpstream).not.toHaveBeenCalled();
  });

  it("records the price OpenRouter reports", async () => {
    await transcribe();
    expect(await spent()).toEqual([0.0001]);
  });

  it("charges nothing for a refused request and keeps the booking when unsure", async () => {
    server.callUpstream.mockResolvedValueOnce({
      status: 402,
      body: { error: { message: "Insufficient credits for key sk-or" } },
    });
    const refused = await transcribe();
    expect(refused.status).toBe(503);
    expect(await refused.text()).not.toContain("credits");

    server.callUpstream.mockRejectedValueOnce(new Error("timeout"));
    expect((await transcribe()).status).toBe(502);
    const costs = await spent();
    expect(costs[0]).toBe(0);
    expect(costs[1]).toBeGreaterThan(0);
  });

  it("stops at a user's monthly limit, and starts over next month", async () => {
    const { rows } = await sql<{
      id: string;
    }>`select id from "user"`.execute(server.db);
    const id = rows[0]!.id;
    await sql`insert into usage_record (user_id, kind, cost_usd, created_at)
      values (${id}, 'speech', 5, now() - interval '32 days')`.execute(
      server.db,
    );
    expect((await transcribe()).status).toBe(200);
    await sql`insert into usage_record (user_id, kind, cost_usd)
      values (${id}, 'speech', 0.99995)`.execute(server.db);
    expect((await transcribe()).status).toBe(402);
  });

  it("stops at the limit for everyone together", async () => {
    await sql`insert into usage_record (user_id, kind, cost_usd)
      values ('somebody-else', 'speech', 1.5)`.execute(server.db);
    expect((await transcribe()).status).toBe(402);
    expect(server.callUpstream).not.toHaveBeenCalled();
  });

  it("limits requests per minute, also when they arrive together", async () => {
    const responses = await Promise.all(
      Array.from({ length: 7 }, () => transcribe()),
    );
    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([200, 200, 200, 200, 429, 429, 429]);
  });
});

describe("configuration", () => {
  const env = {
    PUBLIC_URL: "https://cloud.example.com",
    DATABASE_URL: "postgres://localhost/x",
    BETTER_AUTH_SECRET: "s".repeat(32),
    OPENROUTER_API_KEY: "sk-or-secret",
  };

  it("needs https outside this computer", () => {
    expect(loadConfig(env).publicUrl).toBe("https://cloud.example.com");
    expect(() =>
      loadConfig({ ...env, PUBLIC_URL: "http://cloud.example.com" }),
    ).toThrow("https");
  });

  it("does not print secrets when something is wrong", () => {
    const load = () => loadConfig({ ...env, BETTER_AUTH_SECRET: "tooshort" });
    expect(load).toThrow("BETTER_AUTH_SECRET");
    expect(load).not.toThrow("tooshort");
  });
});
