export type SiteConfig = typeof siteConfig;

// Falls back to the production domain implied by the contact emails
// (sales@cloverindustries.co.bw etc.) — override with the real value once
// the client confirms it. Backs metadataBase (app/layout.tsx), the
// sitemap, and robots.txt.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cloverindustries.co.bw";

export const siteConfig = {
  name: "Clover Industries",
  // Home-page <title>: leads with what the group sells and where.
  seoTitle: "Chemicals, Lab & Medical Supplies in Botswana | Clover Industries",
  foundedYear: 1980,
  description:
    "Botswana's one-stop chemical and equipment partner — manufacturing and distribution for industry, agriculture, healthcare, and the laboratory, since 1980.",
  // Company-wide — not specific to either branch. (Neither branch has its
  // own published number/hours yet; see config/branches.ts and CI-11.)
  contact: {
    phone: "+267 395 3035",
    email: "sales@cloverindustries.co.bw",
    whatsapp: "+267 77 816 000",
    hours: "Monday – Friday, 8:00 – 17:00 CAT",
    // Machine-readable form of `hours`, for the branches' LocalBusiness
    // JSON-LD (lib/structured-data.ts). Keep the two in sync.
    openingHours: [
      {
        days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "08:00",
        closes: "17:00",
      },
    ],
  },
  // Official social profiles (Facebook, LinkedIn…) for the Organization
  // JSON-LD's `sameAs` (lib/structured-data.ts). Empty until the client
  // confirms which accounts are theirs.
  sameAs: [] as string[],
  navItems: [
    { label: "About Us", href: "/about" },
    { label: "Brands", href: "/brands" },
    { label: "Contact Us", href: "/contact" },
  ],
};
