import { ImageResponse } from "next/og";

/*
  Share images (1200×630) for links on WhatsApp, LinkedIn and X. Most people
  see them as a ~300 px thumbnail, so: one big headline, few words, high
  contrast. Drawn with shapes only, using the bundled default font (the site's
  fonts aren't local files). Satori needs display:flex on any div with more
  than one child.
*/
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

type Role = "eater" | "vendor" | "supplier";

const C = {
  canvas: "#f5f7fb",
  ink: "#0f1b33",
  muted: "#55627a",
  line: "#e3e8f2",
  primary: "#1f4fd8",
  primaryTint: "#e8eefd",
  ok: "#135e3a",
  okTint: "#e3f5ec",
  warn: "#9a5b00",
  warnTint: "#fff3dc",
};

const ROLES: Record<Role, { label: string; fg: string; bg: string; icon: React.ReactNode }> = {
  eater: {
    label: "Eaters",
    fg: C.primary,
    bg: C.primaryTint,
    icon: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="4.5" />
      </>
    ),
  },
  vendor: {
    label: "Vendors",
    fg: C.warn,
    bg: C.warnTint,
    icon: (
      <>
        <path d="M4 9.5V20h16V9.5" />
        <path d="M3 9.5L5 4h14l2 5.5c0 1.5-1.3 2.5-2.75 2.5S15.5 11 15.5 9.5c0 1.5-1.5 2.5-3.5 2.5S8.5 11 8.5 9.5C8.5 11 7.2 12 5.75 12S3 11 3 9.5z" />
        <path d="M10 20v-4.5h4V20" />
      </>
    ),
  },
  supplier: {
    label: "Suppliers",
    fg: C.ok,
    bg: C.okTint,
    icon: (
      <>
        <path d="M3.5 9h17l-1.5 10.5h-14z" />
        <path d="M8.5 9V5.5h7V9M9 13v3.5M12 13v3.5M15 13v3.5" />
      </>
    ),
  },
};

function Chip({ role, strong }: { role: Role; strong?: boolean }) {
  const r = ROLES[role];
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 24px 12px 16px",
        borderRadius: 999,
        background: strong ? r.fg : r.bg,
        color: strong ? "#ffffff" : r.fg,
        fontSize: 28,
        fontWeight: 600,
      }}
    >
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={strong ? "#ffffff" : r.fg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {r.icon}
      </svg>
      {r.label}
    </div>
  );
}

/** The app icon: three linked dots on the brand blue. */
function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32">
      <rect width="32" height="32" rx="8" fill={C.primary} />
      <path d="M9 22L16 16l7-6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".55" fill="none" />
      <circle cx="9" cy="22" r="3.4" fill="#fff" opacity=".6" />
      <circle cx="16" cy="16" r="3.4" fill="#fff" opacity=".82" />
      <circle cx="23" cy="10" r="3.4" fill="#fff" />
    </svg>
  );
}

export function ogCard({ headline, sub, kicker, focus }: { headline: string; sub: string; kicker?: string; focus?: Role }) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.canvas, color: C.ink, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: "64px 72px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Mark size={60} />
            <div style={{ display: "flex", fontSize: 42 }}>
              <span>Naija</span>
              <span style={{ color: C.primary }}>Plate</span>
            </div>
            {kicker && (
              <div style={{ display: "flex", marginLeft: 12, paddingLeft: 22, borderLeft: `3px solid ${C.line}`, fontSize: 30, color: C.muted }}>{kicker}</div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ display: "flex", fontSize: 68, lineHeight: 1.1, width: 880, flexWrap: "wrap" }}>{headline}</div>
            <div style={{ display: "flex", fontSize: 32, color: C.muted, lineHeight: 1.3, maxWidth: 860 }}>{sub}</div>
          </div>
          <div style={{ display: "flex", gap: 16 }}>
            {(["eater", "vendor", "supplier"] as Role[]).map((r) => (
              <Chip key={r} role={r} strong={focus === r} />
            ))}
          </div>
        </div>
        {/* A quiet brand band on the right: the mark's linked dots, large. */}
        <div style={{ display: "flex", width: 150, background: C.primary, alignItems: "center", justifyContent: "center" }}>
          <svg width="96" height="360" viewBox="0 0 24 90">
            <path d="M12 12V45V78" stroke="#fff" strokeWidth="2" opacity=".45" />
            <circle cx="12" cy="12" r="7" fill="#fff" opacity=".55" />
            <circle cx="12" cy="45" r="7" fill="#fff" opacity=".8" />
            <circle cx="12" cy="78" r="7" fill="#fff" />
          </svg>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
