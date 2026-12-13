/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets the dev server serve JS/HMR to devices on the LAN (e.g. testing on
  // an iPhone via this machine's IP) — Next.js blocks cross-origin dev
  // requests by default, which otherwise loads the page but leaves it
  // unhydrated with no working scripts.
  allowedDevOrigins: ["192.168.31.239"],
  // /products?division=<x> was the old way to reach a division's catalogue,
  // before it had its own route (see app/[division]/products). Other query
  // params (q, category, promotion, sort) pass through automatically.
  //
  // Category and product pages moved from /products/... to
  // /<division>/products/... (only Clover Chemicals has browsable products, so
  // every old link goes to /chemical/...; the page itself corrects the
  // division if the category belongs elsewhere). Temporary (307), like the
  // other catalogue redirects (CI-71), so nothing caches them.
  async redirects() {
    return [
      {
        source: "/products/:category/:product",
        destination: "/chemical/products/:category/:product",
        permanent: false,
      },
      {
        source: "/products/:category",
        destination: "/chemical/products/:category",
        permanent: false,
      },
      {
        source: "/products",
        has: [{ type: "query", key: "division", value: "medical" }],
        destination: "/medical/products",
        permanent: true,
      },
      {
        source: "/products",
        has: [{ type: "query", key: "division", value: "chemicals" }],
        destination: "/chemical/products",
        permanent: true,
      },
    ];
  },
  // Page transitions: React's <ViewTransition> (components/page-transition.tsx).
  experimental: {
    viewTransition: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
    ],
  },
};

export default nextConfig;
