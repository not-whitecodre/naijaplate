// "Today" and "now" always mean Africa/Lagos time.
const TZ = "Africa/Lagos";

export function lagosToday(at: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

/** Weekday as "Mon".."Sun" and time as "HH:MM" in Lagos. */
export function lagosNow(at: Date = new Date()): { weekday: string; hhmm: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { weekday: get("weekday"), hhmm: `${get("hour")}:${get("minute")}` };
}

/** Is a vendor open at this moment? Times are "HH:MM" or "HH:MM:SS". */
export function isOpenAt(
  v: { open_days: string[]; open_from: string | null; open_to: string | null },
  at: Date = new Date(),
): boolean {
  const { weekday, hhmm } = lagosNow(at);
  if (!v.open_days.includes(weekday)) return false;
  if (!v.open_from || !v.open_to) return true;
  return hhmm >= v.open_from.slice(0, 5) && hhmm < v.open_to.slice(0, 5);
}
