import { createHash, randomBytes } from "node:crypto";
import { sql } from "kysely";
import type { Database } from "./database.ts";

const VALID_DAYS = 14;

const hash = (code: string) =>
  createHash("sha256").update(code.trim()).digest("hex");

const normalize = (email: string) => email.trim().toLowerCase();

/** Returns the code. Only its hash is stored, so it cannot be shown again. */
export async function createInvite(
  db: Database,
  email: string,
): Promise<string> {
  const code = randomBytes(18).toString("base64url");
  await sql`delete from invite where email = ${normalize(email)} and used_at is null`.execute(
    db,
  );
  await sql`
    insert into invite (code_hash, email, expires_at)
    values (${hash(code)}, ${normalize(email)},
            now() + make_interval(days => ${VALID_DAYS}))`.execute(db);
  return code;
}

export async function isInviteValid(
  db: Database,
  email: string,
  code: string,
): Promise<boolean> {
  const { rows } = await sql`
    select 1 from invite
    where code_hash = ${hash(code)} and email = ${normalize(email)}
      and used_at is null and expires_at > now()`.execute(db);
  return rows.length > 0;
}

/** Uses the invite up. Of two sign-ups with the same code, one gets true. */
export async function claimInvite(
  db: Database,
  email: string,
  code: string,
): Promise<boolean> {
  const { rows } = await sql`
    update invite set used_at = now()
    where code_hash = ${hash(code)} and email = ${normalize(email)}
      and used_at is null and expires_at > now()
    returning 1 as claimed`.execute(db);
  return rows.length > 0;
}
