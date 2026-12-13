import { defineQuery } from "next-sanity";

import { loadCatalogQuery } from "./fetch";
import { imageUrl } from "./image";
import type { SanityImage } from "./types";

export type Partner = {
  name: string;
  logo: { src: string; width: number; height: number };
  /** The artwork is white on transparent, so light mode needs it inverted. */
  whiteArtwork: boolean;
};

type PartnerRow = {
  name: string | null;
  logo: SanityImage | null;
  logoIsWhite: boolean | null;
};

// Brands the client has switched on for the partner strip, for one division.
const PARTNERS_QUERY = defineQuery(`
  *[_type == "brand" && showInPartnerStrip == true && $division in divisions && defined(logo.asset)]
    | order(coalesce(partnerOrder, 1000) asc, name asc){
      name, logo, logoIsWhite
    }
`);

/** A Sanity asset ref ends in "-<width>x<height>-<format>". */
const dimensionsOf = (image: SanityImage): { width: number; height: number } | null => {
  const match = /-(\d+)x(\d+)-[a-z]+$/.exec(image.asset?._ref ?? "");

  return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
};

export const loadPartners = async (division: "chemicals" | "medical"): Promise<Partner[]> => {
  const rows = await loadCatalogQuery<PartnerRow[]>(PARTNERS_QUERY, { params: { division } });

  return rows.flatMap((row) => {
    if (!row.name || !row.logo) return [];

    const size = dimensionsOf(row.logo);
    // 2x the displayed height (44px) keeps logos sharp on high-density screens.
    const src = imageUrl(row.logo, { width: Math.min(size?.width ?? 400, 400) });

    if (!src || !size) return [];

    return [
      {
        name: row.name,
        logo: { src, ...size },
        whiteArtwork: row.logoIsWhite === true,
      },
    ];
  });
};
