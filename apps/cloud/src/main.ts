import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { createAuth, deleteExpired } from "./auth.ts";
import { loadConfig } from "./config.ts";
import { openDatabase } from "./database.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

const config = loadConfig(process.env);
const db = openDatabase(config.databaseUrl);
const auth = await createAuth(config, db);
const app = createApp({ config, db, auth });

const cleanUp = () =>
  deleteExpired(db).catch((error: unknown) =>
    console.error("Could not delete expired rows", error),
  );
await cleanUp();
setInterval(cleanUp, DAY_MS).unref();

const server = serve({ fetch: app.fetch, port: config.port }, () =>
  console.log(`Mumble Cloud is running at ${config.publicUrl}`),
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    server.close(() => {
      void db.destroy().finally(() => process.exit(0));
    });
  });
}
