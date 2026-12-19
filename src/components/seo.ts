import type { Metadata } from "next";

/*
  Share and search metadata for public pages. A page that sets `openGraph`
  replaces the parent's whole object, so every public page goes through this
  helper and gets the full set (site name, locale, url, title, description).
  A page's own openGraph also drops the inherited share image, so pages
  without their own opengraph-image.tsx get the default card named here.
  Pages with one (home and the for-* pages) pass ownImage, or the named
  default would replace theirs.
*/
const DEFAULT_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "NaijaPlate: a simple tool for food vendors, and balanced meals for the people who eat from them." };
const SITE = "NaijaPlate";

export function shareMeta(
  path: string,
  meta: Metadata & {
    title?: string | { absolute: string };
    description?: string;
  },
  { ownImage = false }: { ownImage?: boolean } = {},
): Metadata {
  const raw = meta.title;
  const title =
    typeof raw === "string"
      ? `${raw} · ${SITE}`
      : raw && "absolute" in raw
        ? raw.absolute
        : SITE;
  const description = meta.description ?? undefined;
  return {
    ...meta,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE,
      locale: "en_NG",
      url: path,
      title,
      description,
      ...(ownImage ? {} : { images: [DEFAULT_IMAGE] }),
    },
    twitter: { card: "summary_large_image", title, description, ...(ownImage ? {} : { images: [{ ...DEFAULT_IMAGE, url: "/twitter-image" }] }) },
  };
}

/** Signed-in and one-off screens: keep them out of search results. */
export const PRIVATE: Metadata["robots"] = { index: false, follow: false };
