import type { Metadata } from "next";

import type { PageSeo } from "@/lib/seo";

/**
 * Turns a PageSeo (lib/seo.ts) into Next metadata: title, description,
 * canonical, social card and the robots tag. The title is already complete
 * ("… | Clover Industries"), so it bypasses the layout's title template.
 */
export function toMetadata(
  seo: PageSeo,
  { canonical, image }: { canonical: string; image?: string | null },
): Metadata {
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: canonical,
      type: "website",
      ...(image ? { images: [{ url: image }] } : {}),
    },
    ...(seo.noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}
