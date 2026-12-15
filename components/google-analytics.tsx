import Script from "next/script";

/**
 * Google Analytics 4. Renders nothing unless NEXT_PUBLIC_GA_MEASUREMENT_ID is
 * set to a "G-…" id, so it is off in every environment that doesn't opt in.
 * Check with Clover whether a cookie notice is needed before turning it on.
 */
export const GoogleAnalytics = () => {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  // Only a well-formed id is put into the page.
  if (!id || !/^G-[A-Z0-9]{4,20}$/.test(id)) return null;

  return (
    <>
      <Script async src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${id}');`}
      </Script>
    </>
  );
};
