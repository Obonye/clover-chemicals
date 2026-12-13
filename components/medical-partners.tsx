import { PartnerLogoTrack } from "@/components/partner-logo-track";
import { loadPartners } from "@/sanity/lib/partners";

export const MedicalPartners = async () => {
  const partners = await loadPartners("medical");

  if (partners.length === 0) return null;

  return (
    <div className="relative bg-background py-10">
      {/* Fade — lives mostly in the picture row's own bottom space above,
          peaking right at the seam, then bleeding just slightly past it
          into this section. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-40 -translate-y-[85%]"
        style={{
          background:
            "linear-gradient(to bottom, transparent 0%, color-mix(in oklch, var(--foreground) 6%, transparent) 85%, transparent 100%)",
        }}
      />

      {/* Centered label */}
      <p className="mb-6 text-center text-xs font-semibold uppercase tracking-[0.25em] text-medical">
        Brands We Work With
      </p>

      <PartnerLogoTrack partners={partners} />
    </div>
  );
};
