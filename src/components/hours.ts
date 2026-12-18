/* Opening-hours words. Times arrive as "HH:MM" (24 h). */

function parts(t: string) {
  const [h, m] = t.split(":").map(Number);
  return { h: h || 0, m: m || 0 };
}

/** "7:00 am" */
export function timeLabel(t: string) {
  const { h, m } = parts(t);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** "6:30–10:30 am" when both halves share am/pm, else "11:00 am–2:00 pm". */
export function hoursLabel(from: string | null, to: string | null) {
  if (!from || !to) return null;
  const a = timeLabel(from);
  const b = timeLabel(to);
  const sa = a.slice(-2);
  return sa === b.slice(-2) ? `${a.slice(0, -3)}–${b}` : `${a}–${b}`;
}
