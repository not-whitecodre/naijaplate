import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

async function check(): Promise<boolean> {
  try {
    const { error } = await db().from("areas").select("area_id", { head: true, count: "exact" });
    return !error;
  } catch {
    return false;
  }
}

export default async function Health() {
  const dbOk = await check();
  const model = Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_MODEL);
  return (
    <main style={{ padding: 24, fontFamily: "system-ui" }}>
      <h1>Health</h1>
      <p>App: alive</p>
      <p>Database reachable: {dbOk ? "Yes" : "No"}</p>
      <p>Model configured: {model ? "Yes" : "No"}</p>
    </main>
  );
}
