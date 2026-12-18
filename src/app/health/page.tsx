import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";

// Cache Components is on: nothing is cached unless asked, but request-time work
// must call connection() inside a <Suspense> boundary.
async function Status() {
  await connection();
  let dbOk = false;
  try {
    const { error } = await db().from("areas").select("area_id", { head: true, count: "exact" });
    dbOk = !error;
  } catch {
    dbOk = false;
  }
  const model = Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_MODEL);
  return (
    <>
      <p>Database reachable: {dbOk ? "Yes" : "No"}</p>
      <p>Model configured: {model ? "Yes" : "No"}</p>
    </>
  );
}

export default function Health() {
  return (
    <main style={{ padding: 24, fontFamily: "system-ui" }}>
      <h1>Health</h1>
      <p>App: alive</p>
      <Suspense fallback={<p>Checking…</p>}>
        <Status />
      </Suspense>
    </main>
  );
}
