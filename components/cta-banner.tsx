import Image from "next/image";
import NextLink from "next/link";

type CtaBannerProps = {
  /** Duotone highlight colour as 0–1 sRGB channels. Defaults to Clover
   *  Green; the group home passes a neutral grey (CI-15). */
  tint?: [number, number, number];
  /** Show the "Browse Products" link. Off on the group home, which only
   *  keeps the quote shortcut (CI-32). */
  showBrowse?: boolean;
};

const CLOVER_GREEN: [number, number, number] = [0.57, 0.79, 0.03];

export const CtaBanner = ({ tint = CLOVER_GREEN, showBrowse = true }: CtaBannerProps) => {
  const [r, g, b] = tint;

  return (
    <section className="relative overflow-hidden bg-[#111111]">
      {/* Duotone filter def — shadows to near-black, highlights to `tint` */}
      <svg aria-hidden="true" className="absolute h-0 w-0 overflow-hidden">
        <filter colorInterpolationFilters="sRGB" id="cta-duotone">
          <feColorMatrix
            type="matrix"
            values="0.3 0.3 0.3 0 0
                    0.3 0.3 0.3 0 0
                    0.3 0.3 0.3 0 0
                    0   0   0   1 0"
          />
          <feComponentTransfer>
            <feFuncR tableValues={`0.02 ${r}`} type="table" />
            <feFuncG tableValues={`0.02 ${g}`} type="table" />
            <feFuncB tableValues={`0.02 ${b}`} type="table" />
          </feComponentTransfer>
        </filter>
      </svg>

      {/* Background image */}
      <Image
        alt=""
        className="object-cover object-center"
        fill
        sizes="100vw"
        src="/engineers_2.png"
        style={{ filter: "url(#cta-duotone) brightness(0.75) contrast(1.1)" }}
      />

      <div className="relative z-10 mx-auto max-w-[1280px] px-6 py-32 lg:px-12">
        <div className="flex flex-col gap-8">

          {/* Headline + subtext */}
          <div>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-white/60">
              Work With Us
            </p>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-white" style={{ maxWidth: "22ch" }}>
              Ready to source with confidence?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-white/70" style={{ maxWidth: "48ch" }}>
              Tell us what you need. Our team responds within one business
              day with specifications, pricing, and availability.
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <NextLink
              className="inline-flex items-center justify-center rounded-lg border-2 border-white px-8 py-3.5 text-sm font-semibold uppercase tracking-wide text-white transition-colors duration-200 hover:bg-white/20"
              href="/contact"
            >
              Request a Quote
            </NextLink>
            {showBrowse && (
              <NextLink
                className="inline-flex items-center justify-center px-8 py-3.5 text-sm font-semibold uppercase tracking-wide text-white/70 transition-colors duration-200 hover:text-white"
                href="/chemical/products"
              >
                Browse Products <span aria-hidden="true" className="arrow-nudge">→</span>
              </NextLink>
            )}
          </div>

        </div>
      </div>
    </section>

  );
};
