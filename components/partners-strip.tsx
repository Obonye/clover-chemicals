import { PartnerLogoTrack } from "@/components/partner-logo-track";
import { loadPartners } from "@/sanity/lib/partners";

export const PartnersStrip = async () => {
  const partners = await loadPartners("chemicals");

  // Nothing switched on in the CMS: show no strip rather than an empty one.
  if (partners.length === 0) return null;

  return (
    <div className="border-y border-separator bg-background py-10">
      {/* Centered label */}
      <p className="mb-6 text-center text-xs font-semibold uppercase tracking-[0.25em] text-accent">
        Trusted Partners
      </p>

      <PartnerLogoTrack partners={partners} />
    </div>
  );
};
