import { NextResponse } from "next/server";
import { db, must } from "@/lib/db";
import { handle } from "@/lib/http";
import type { DemoUser } from "@/lib/contract";

type Row = {
  user_id: string;
  role: DemoUser["role"];
  display_name: string;
  eater_profiles: { daily_budget_ngn: number; home_cooking: string; avoid_tags: string[]; areas: { name: string } } | null;
  vendors: { vendor_type: string; areas: { name: string } | null }[];
  suppliers: { areas: { name: string } | null } | { areas: { name: string } | null }[] | null;
};

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export const GET = handle(async () => {
  const rows = must(
    await db()
      .from("users")
      .select("user_id, role, display_name, eater_profiles(daily_budget_ngn, home_cooking, avoid_tags, areas(name)), vendors(vendor_type, areas(name)), suppliers(areas(name))")
      .eq("is_demo", true)
      .order("role")
      .order("user_id"),
  ) as unknown as Row[];

  const users: DemoUser[] = rows.map((r) => {
    let blurb = "";
    if (r.role === "eater" && r.eater_profiles) {
      const p = r.eater_profiles;
      const cook = p.home_cooking === "never" ? "doesn't cook" : `cooks ${p.home_cooking}`;
      const avoid = p.avoid_tags.length ? `, avoids ${p.avoid_tags.join(", ")}` : "";
      blurb = `${naira(p.daily_budget_ngn)} a day, ${p.areas.name}, ${cook}${avoid}`;
    } else if (r.role === "vendor" && r.vendors[0]) {
      const v = r.vendors[0];
      blurb = `${v.vendor_type[0].toUpperCase()}${v.vendor_type.slice(1)}${v.areas ? `, ${v.areas.name}` : ""}`;
    }
    else if (r.role === "supplier") {
      const s = Array.isArray(r.suppliers) ? r.suppliers[0] : r.suppliers;
      blurb = `Sells ingredients${s?.areas ? `, ${s.areas.name}` : ""}`;
    }
    return { userId: r.user_id, role: r.role, displayName: r.display_name, blurb };
  });
  return NextResponse.json(users);
});
