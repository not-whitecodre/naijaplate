import { ImageResponse } from "next/og";

// Home-screen icon for iOS: the BrandMark, full bleed (iOS rounds the corners).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1F4FD8",
        }}
      >
        <svg width="132" height="132" viewBox="4 4 24 24" fill="none">
          <path d="M9.5 21L16 16l6.5-5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
          <circle cx="9.5" cy="21" r="2.6" fill="#fff" opacity="0.55" />
          <circle cx="16" cy="16" r="2.6" fill="#fff" opacity="0.8" />
          <circle cx="22.5" cy="11" r="2.6" fill="#fff" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
