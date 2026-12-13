import { redirect } from "next/navigation";

import { getDivisionBySanityValue } from "@/config/divisions";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * The product listing lives under a division now (/chemical/products), where
 * it takes that division's theme from its route. Old /products links, with
 * any ?q= / ?category= / ?promotion= / ?sort= / ?page= they carry, land on
 * the same listing there. The old ?division=medical choice goes to Medical's.
 * Temporary (307), like the other catalogue redirects, so nothing caches it.
 */
export default async function ProductsRedirect({ searchParams }: Props) {
  const { division: requested, ...rest } = await searchParams;
  const target = getDivisionBySanityValue(requested === "medical" ? "medical" : "chemicals");

  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(rest)) {
    if (typeof value === "string") query.set(key, value);
  }

  const qs = query.toString();

  redirect(`/${target?.slug ?? "chemical"}/products${qs ? `?${qs}` : ""}`);
}
