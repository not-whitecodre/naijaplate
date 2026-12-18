import "server-only";
import { db, must } from "./db";

/**
 * Agent calls cost real money, and sample accounts are open to anyone with the link.
 * Plans and chat are limited by counting recent agent runs in the database (works
 * across server instances). Cheap, and never blocks normal use.
 */
export async function tooManyRecentRuns(userId: string, max: number, windowMinutes: number): Promise<boolean> {
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();
  const rows = must(await db().from("agent_runs").select("run_id").eq("user_id", userId).gte("started_at", since).limit(max + 1)) as unknown[];
  return rows.length >= max;
}

// Best-effort per server instance, for calls that don't record a run (the menu reader).
const hits = new Map<string, number[]>();
export function tooManyRecentCalls(key: string, max: number, windowMinutes: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMinutes * 60_000);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  hits.set(key, [...recent, now]);
  return false;
}

export const BUSY = "Lots of requests right now. Please try again in a minute.";
