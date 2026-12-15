"use client";

import { stegaClean } from "next-sanity";
import { Button, Checkbox } from "@heroui/react";

export type BrandOption = { slug: string; name: string; count: number };

type BrandFilterPanelProps = {
  brands: BrandOption[];
  /** The selection (brand slugs). Empty means every brand. */
  selected: string[];
  onChange: (slugs: string[]) => void;
};

/**
 * The brand filter: a checkbox per brand with its product count, in the same
 * style as the category filter above it. Hidden when no listed product has a
 * brand yet.
 */
export const BrandFilterPanel = ({ brands, selected, onChange }: BrandFilterPanelProps) => {
  if (brands.length === 0) return null;

  const chosen = new Set(selected);

  function toggle(slug: string, on: boolean) {
    const next = new Set(chosen);

    if (on) next.add(slug);
    else next.delete(slug);
    onChange(Array.from(next));
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold tracking-tight text-foreground">
        Brands
        {selected.length > 0 && (
          <span className="ml-2 rounded-full bg-accent px-2 py-0.5 align-middle text-xs font-semibold text-accent-foreground">
            {selected.length}
          </span>
        )}
      </h2>

      <ul className="flex flex-col">
        {brands.map((brand) => (
          <li key={brand.slug}>
            <Checkbox
              className="w-full py-1.5"
              isSelected={chosen.has(brand.slug)}
              onChange={(on) => toggle(brand.slug, on)}
            >
              <Checkbox.Content className="flex w-full flex-row items-center gap-3 text-sm text-foreground">
                <Checkbox.Control className="size-[18px] rounded-[5px] border-2 border-foreground/45 bg-background">
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <span className="min-w-0">{stegaClean(brand.name)}</span>
                <span className="ml-auto shrink-0 rounded-full bg-default px-2 py-0.5 text-xs tabular-nums text-muted">
                  {brand.count}
                </span>
              </Checkbox.Content>
            </Checkbox>
          </li>
        ))}
      </ul>

      {selected.length > 0 && (
        <Button className="self-start" size="sm" variant="ghost" onPress={() => onChange([])}>
          Clear brands
        </Button>
      )}
    </div>
  );
};
