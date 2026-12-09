import { Kysely, PostgresDialect, sql } from "kysely";
import pg from "pg";

// Better Auth owns most of the tables, so queries here are written as SQL.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Database = Kysely<any>;

export const openDatabase = (url: string): Database =>
  new Kysely({
    dialect: new PostgresDialect({
      pool: new pg.Pool({ connectionString: url, max: 10 }),
    }),
  });

/** Tables that are not Better Auth's. */
export async function createOwnTables(db: Database): Promise<void> {
  await sql`
    create table if not exists invite (
      code_hash text primary key,
      email text not null,
      created_at timestamptz not null default now(),
      expires_at timestamptz not null,
      used_at timestamptz
    )`.execute(db);
  // No foreign key to the user: what a removed user spent still counts towards
  // the month's total.
  await sql`
    create table if not exists usage_record (
      id bigint generated always as identity primary key,
      user_id text not null,
      kind text not null,
      cost_usd double precision not null,
      created_at timestamptz not null default now()
    )`.execute(db);
  await sql`
    create index if not exists usage_record_created_at
    on usage_record (created_at)`.execute(db);
}
