// Line icons for the Signal system: 24px grid, 2px stroke, round joins.
// Drawn by hand for this project. Decorative by default (aria-hidden);
// pass a `label` when the icon carries meaning on its own.

import type { SVGProps } from "react";

export type IconName =
  | "check"
  | "x"
  | "arrow-right"
  | "arrow-left"
  | "chevron-right"
  | "chevron-left"
  | "spark"
  | "walk"
  | "clock"
  | "store"
  | "user"
  | "home"
  | "sunrise"
  | "sun"
  | "moon"
  | "snack"
  | "wallet"
  | "info"
  | "alert"
  | "offline"
  | "refresh"
  | "pencil"
  | "send"
  | "landmark"
  | "list"
  | "plus"
  | "switch"
  | "plate"
  | "pin"
  | "sliders"
  | "grid"
  | "bag"
  | "chat"
  | "share"
  | "download"
  | "logout"
  | "search"
  | "crate"
  | "camera";

const paths: Record<IconName, React.ReactNode> = {
  camera: (
    <>
      <path d="M4 8.5h3l1.5-2.5h7L17 8.5h3v10.5H4z" />
      <circle cx="12" cy="13.5" r="3.25" />
    </>
  ),
  crate: (
    <>
      <path d="M3.5 9h17l-1.5 10.5h-14z" />
      <path d="M8.5 9V5.5h7V9M9 13v3.5M12 13v3.5M15 13v3.5" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  "arrow-right": <path d="M4 12h16m-6-6l6 6-6 6" />,
  "arrow-left": <path d="M20 12H4m6-6l-6 6 6 6" />,
  "chevron-right": <path d="M9 5l7 7-7 7" />,
  "chevron-left": <path d="M15 5l-7 7 7 7" />,
  spark: (
    <>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="M12 8.5l1.2 2.3 2.3 1.2-2.3 1.2L12 15.5l-1.2-2.3L8.5 12l2.3-1.2z" />
    </>
  ),
  walk: (
    <>
      <circle cx="13" cy="4.5" r="1.8" />
      <path d="M10 21l2.2-6 2.8 2.5V21M8 12.5l2.5-4.5 4 1.5 2 3.5M12.2 15l-1.2-5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  store: (
    <>
      <path d="M4 9.5V20h16V9.5" />
      <path d="M3 9.5L5 4h14l2 5.5c0 1.5-1.3 2.5-2.75 2.5S15.5 11 15.5 9.5c0 1.5-1.5 2.5-3.5 2.5S8.5 11 8.5 9.5C8.5 11 7.2 12 5.75 12S3 11 3 9.5z" />
      <path d="M10 20v-4.5h4V20" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
  home: (
    <>
      <path d="M4 10.5L12 4l8 6.5V20H4z" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  sunrise: (
    <>
      <path d="M4 18h16M7 14.5a5 5 0 0110 0" />
      <path d="M12 4v3M5.2 8.2l1.6 1.6M18.8 8.2l-1.6 1.6" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  moon: <path d="M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z" />,
  snack: (
    <>
      <path d="M4 12h16a8 8 0 01-16 0z" />
      <path d="M9 8c0-1.5 1-2 1-3.5M14 8c0-1.5 1-2 1-3.5" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 7.5A1.5 1.5 0 015.5 6H18v3" />
      <rect x="4" y="9" width="16" height="10" rx="2" />
      <path d="M16 14h.01" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4l9 15.5H3z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  offline: (
    <>
      <path d="M2.5 8.5a15 15 0 0119 0M5.5 12a10 10 0 0113 0M8.8 15.4a5 5 0 016.4 0" />
      <path d="M12 19h.01M3 3l18 18" />
    </>
  ),
  refresh: (
    <>
      <path d="M19.5 12a7.5 7.5 0 11-2.2-5.3" />
      <path d="M19.5 4v4h-4" />
    </>
  ),
  pencil: (
    <>
      <path d="M4 20h4L19 9l-4-4L4 16z" />
      <path d="M13.5 6.5l4 4" />
    </>
  ),
  send: <path d="M4 12l16-8-6 16-2.5-6.5z M11.5 13.5L20 4" />,
  landmark: (
    <>
      <path d="M3 9.5L12 4l9 5.5M5 20h14" />
      <path d="M6.5 10.5V17M10 10.5V17M14 10.5V17M17.5 10.5V17" />
    </>
  ),
  list: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  plus: <path d="M12 5v14M5 12h14" />,
  switch: <path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" />,
  plate: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  sliders: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5" />,
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  bag: <path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 016 0V8" />,
  chat: <path d="M5 5.5h14v10H10l-4 3.5v-3.5H5z" />,
  share: <path d="M12 15V4M8 7.5L12 4l4 3.5M6 11v8.5h12V11" />,
  download: <path d="M12 4v11M8 11.5l4 3.5 4-3.5M5 19.5h14" />,
  logout: <path d="M14 5H6v14h8M10.5 12H20M17 8.5l3 3.5-3 3.5" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </>
  ),
};

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  name: IconName;
  size?: number;
  label?: string;
};

export function Icon({ name, size = 20, label, className, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={["shrink-0", className].filter(Boolean).join(" ")}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}

export const iconNames = Object.keys(paths) as IconName[];
