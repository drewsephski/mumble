import { sql } from "kysely";
import type { Limits } from "./config.ts";
import type { Database } from "./database.ts";

export type UsageKind = "speech" | "cleanup";

export type Reservation =
  | { ok: true; id: string }
  | { ok: false; reason: "too-many-requests" | "user-limit" | "total-limit" };

// Any constant works; it only has to be the same for every reservation.
const RESERVATION_LOCK = 7_270_001;

/**
 * Books the highest price a request can have before it is sent. Reservations
 * run one at a time, so parallel requests cannot pass a limit together.
 */
export async function reserve(
  db: Database,
  limits: Limits,
  request: { userId: string; kind: UsageKind; maxCostUsd: number },
): Promise<Reservation> {
  const { userId, kind, maxCostUsd } = request;
  return db.transaction().execute(async (tx) => {
    await sql`select pg_advisory_xact_lock(${RESERVATION_LOCK})`.execute(tx);
    const { rows } = await sql<{ recent: number; mine: number; all: number }>`
      select
        count(*) filter (where user_id = ${userId}
          and created_at > now() - interval '1 minute')::int as recent,
        coalesce(sum(cost_usd) filter (where user_id = ${userId}), 0) as mine,
        coalesce(sum(cost_usd), 0) as all
      from usage_record
      where created_at >= date_trunc('month', now(), 'UTC')`.execute(tx);
    const spent = rows[0] ?? { recent: 0, mine: 0, all: 0 };
    if (spent.recent >= limits.requestsPerMinute) {
      return { ok: false, reason: "too-many-requests" };
    }
    if (spent.mine + maxCostUsd > limits.monthlyPerUserUsd) {
      return { ok: false, reason: "user-limit" };
    }
    if (spent.all + maxCostUsd > limits.monthlyTotalUsd) {
      return { ok: false, reason: "total-limit" };
    }
    const inserted = await sql<{ id: string }>`
      insert into usage_record (user_id, kind, cost_usd)
      values (${userId}, ${kind}, ${maxCostUsd})
      returning id::text as id`.execute(tx);
    return { ok: true, id: inserted.rows[0]!.id };
  });
}

/** Replaces the booked price with the real one. */
export async function settle(
  db: Database,
  id: string,
  costUsd: number,
): Promise<void> {
  await sql`update usage_record set cost_usd = ${costUsd} where id = ${id}`.execute(
    db,
  );
}
