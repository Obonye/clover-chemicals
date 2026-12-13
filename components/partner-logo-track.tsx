import Image from "next/image";

import type { Partner } from "@/sanity/lib/partners";

type PartnerLogoTrackProps = {
  partners: Partner[];
};

/**
 * Partner artwork is designed for white backgrounds. In light mode logos are
 * muted to grey (Adam's white artwork is inverted to read); in dark mode every
 * logo becomes a white silhouette so none can disappear.
 *
 * Scrolling row of partner logos. The marquee animation moves the track by half
 * its width, so it holds two identical halves; a short list is repeated within
 * each half so the row never runs out before the loop restarts.
 */
export const PartnerLogoTrack = ({ partners }: PartnerLogoTrackProps) => {
  if (partners.length === 0) return null;

  const half = Array.from({ length: partners.length < 6 ? 3 : 1 }, () => partners).flat();
  const items = [...half, ...half];

  return (
    <div className="relative overflow-hidden">
      {/* Fade edges */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-linear-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-linear-to-l from-background to-transparent" />

      <ul className="marquee-track flex w-max items-center gap-16 pr-16">
        {items.map((partner, i) => (
          <li key={i} aria-hidden={i >= half.length || undefined} className="flex h-14 shrink-0 items-center">
            <Image
              alt={i >= half.length ? "" : partner.name}
              className={`h-11 w-auto max-w-40 object-contain opacity-60 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0 dark:brightness-0 dark:invert ${
                partner.whiteArtwork ? "invert" : ""
              }`}
              height={partner.logo.height}
              src={partner.logo.src}
              width={partner.logo.width}
            />
          </li>
        ))}
      </ul>
    </div>
  );
};
