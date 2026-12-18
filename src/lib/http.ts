import { connection, NextResponse } from "next/server";

export function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/**
 * Wrap every API handler. It always runs at request time (Cache Components would
 * otherwise prerender a GET at build time and freeze database data), and
 * unexpected errors become a plain 500 without leaking details.
 */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    await connection();
    try {
      return await fn(...args);
    } catch (e) {
      console.error("[api]", e);
      return fail(500, "Something went wrong on our side.");
    }
  };
}
