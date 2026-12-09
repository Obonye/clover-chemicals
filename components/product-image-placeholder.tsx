import clsx from "clsx";

type ProductImagePlaceholderProps = {
  className?: string;
  /** Width of the mark as a share of its container. Default: one third. */
  size?: string;
};

/**
 * Stand-in for a product with no photo: a faint Clover mark centred on the
 * neutral image background. Fill the parent (it must be `relative`).
 *
 * The mark is public/icon.png used as a mask, so it takes the theme's text
 * colour and works in light and dark mode without a second asset.
 */
export const ProductImagePlaceholder = ({
  className,
  size = "34%",
}: ProductImagePlaceholderProps) => (
  <span
    aria-hidden="true"
    className={clsx("absolute inset-0 flex items-center justify-center", className)}
  >
    <span
      className="block aspect-square bg-foreground/10"
      style={{
        width: size,
        WebkitMask: "url(/icon.png) center / contain no-repeat",
        mask: "url(/icon.png) center / contain no-repeat",
      }}
    />
  </span>
);
