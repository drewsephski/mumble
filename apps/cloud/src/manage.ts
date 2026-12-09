import { sql } from "kysely";
import { createAuth, revokeAppTokens } from "./auth.ts";
import { loadConfig } from "./config.ts";
import { openDatabase } from "./database.ts";
import { createInvite } from "./invites.ts";

const USAGE = `Usage:
  pnpm manage invite <email>          Make a sign-up link, valid for 14 days
  pnpm manage users                   List users and what they spent this month
  pnpm manage reset-password <email>  Make a password reset link, valid for 1 hour
  pnpm manage remove <email>          Delete a user and sign them out`;

const [command, email] = process.argv.slice(2);
if (!command || (command !== "users" && !email?.includes("@"))) {
  console.error(USAGE);
  process.exit(1);
}

const config = loadConfig(process.env);
const db = openDatabase(config.databaseUrl);
let resetToken: string | undefined;
const { auth } = await createAuth(config, db, {
  sendResetToken: (token) => {
    resetToken = token;
  },
});

const findUser = async (address: string) => {
  const { rows } = await sql<{ id: string }>`
    select id from "user" where email = ${address.trim().toLowerCase()}`.execute(
    db,
  );
  return rows[0];
};

// Codes go after the #, which browsers do not send to servers.
const link = (page: string, values: Record<string, string>) =>
  `${config.publicUrl}${page}#${new URLSearchParams(values)}`;

async function run(): Promise<void> {
  if (command === "users") {
    const { rows } = await sql`
      select u.email, u."createdAt"::date::text as joined,
        round(coalesce(sum(r.cost_usd), 0)::numeric, 4)::text
          as "spent this month (USD)",
        count(r.id)::int as requests
      from "user" u
      left join usage_record r on r.user_id = u.id
        and r.created_at >= date_trunc('month', now(), 'UTC')
      group by u.id order by u."createdAt"`.execute(db);
    console.table(rows);
    return;
  }

  const address = email!;
  if (command === "invite") {
    if (await findUser(address)) throw new Error(`${address} has an account.`);
    const invite = await createInvite(db, address);
    console.log(`Send this link to ${address}. It works once, for 14 days:`);
    console.log(link("/sign-up", { email: address, invite }));
    return;
  }

  const user = await findUser(address);
  if (!user) throw new Error(`No user has the email ${address}.`);
  if (command === "reset-password") {
    await auth.api.requestPasswordReset({ body: { email: address } });
    if (!resetToken) throw new Error("Could not make a reset link.");
    console.log(`Send this link to ${address}. It works once, for 1 hour:`);
    console.log(link("/reset-password", { token: resetToken }));
    return;
  }
  if (command === "remove") {
    await revokeAppTokens(db, user.id);
    await sql`delete from "user" where id = ${user.id}`.execute(db);
    console.log(`Removed ${address}.`);
    return;
  }
  throw new Error(USAGE);
}

try {
  await run();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await db.destroy();
}
