import NextLink from "next/link";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import type { PortableTextBlock } from "@portabletext/types";

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="mb-4 leading-relaxed text-foreground">{children}</p>,
    h2: ({ children }) => (
      <h2 className="mb-3 mt-10 font-display text-2xl font-extrabold leading-tight tracking-tight text-foreground first:mt-0">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="mb-2 mt-6 font-display text-xl font-extrabold tracking-tight text-foreground">{children}</h3>
    ),
  },
  list: {
    bullet: ({ children }) => <ul className="mb-4 list-disc pl-6 leading-relaxed text-foreground">{children}</ul>,
  },
  marks: {
    link: ({ children, value }) => {
      const href = typeof value?.href === "string" ? value.href : "";
      const className = "font-semibold text-foreground underline underline-offset-4 hover:text-accent";

      // Only site paths and https links are rendered as links.
      if (href.startsWith("/")) {
        return (
          <NextLink className={className} href={href}>
            {children}
          </NextLink>
        );
      }

      if (href.startsWith("https://")) {
        return (
          <a className={className} href={href} rel="noopener noreferrer" target="_blank">
            {children}
          </a>
        );
      }

      return <>{children}</>;
    },
  },
};

/** The page text of a solutions page: sections, lists and links, nothing else. */
export const SolutionBody = ({ value }: { value: PortableTextBlock[] }) => (
  <PortableText components={components} value={value} />
);
