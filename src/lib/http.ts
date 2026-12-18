import { NextResponse } from "next/server";

export function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/** Wrap a handler so unexpected errors become a plain 500 without leaking details. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      console.error("[api]", e);
      return fail(500, "Something went wrong on our side.");
    }
  };
}
