"use client";

import { useState } from "react";
import { stegaClean } from "next-sanity";
import { Button, Checkbox } from "@heroui/react";

import type { ProductCategory } from "@/sanity/lib/types";

const clean = (value: string | null | undefined) => stegaClean(value ?? "");

type CategoryFilterPanelProps = {
  /** Categories whose products are listed — these can be ticked. */
  categories: ProductCategory[];
  /** Ranges not listed online yet — they offer a quote request instead. */
  pending: ProductCategory[];
  /** Products per category slug, shown beside each checkbox. */
  counts: Record<string, number>;
  /** The selection (category slugs). Empty means every category. */
  selected: string[];
  onChange: (slugs: string[]) => void;
  onRequestQuote: (category: ProductCategory) => void;
};

const Chevron = ({ open }: { open: boolean }) => (
  <svg
    aria-hidden="true"
    className={`shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
    fill="none"
    height={14}
    stroke="currentColor"
    strokeWidth={2}
    viewBox="0 0 24 24"
    width={14}
  >
    <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CountPill = ({ value }: { value: number | undefined }) =>
  value === undefined ? null : (
    <span className="ml-auto shrink-0 rounded-full bg-default px-2 py-0.5 text-xs tabular-nums text-muted">
      {value}
    </span>
  );

/**
 * The category filter, laid out as a collapsible "Categories" section: parents
 * with subcategories expand and collapse, and each category is a checkbox with
 * its product count as a pill. Ticks apply straight away. Used as the sticky
 * sidebar on desktop and inside the Filters drawer on mobile.
 */
export const CategoryFilterPanel = ({
  categories,
  pending,
  counts,
  selected,
  onChange,
  onRequestQuote,
}: CategoryFilterPanelProps) => {
  const chosen = new Set(selected);

  // A subcategory sits under its parent; one whose parent isn't listed stands alone.
  const listed = new Set(categories.map((c) => clean(c.slug)));
  const groups = categories
    .filter((c) => !c.parentSlug || !listed.has(clean(c.parentSlug)))
    .map((parent) => ({
      parent,
      children: categories.filter((c) => c.parentSlug && clean(c.parentSlug) === clean(parent.slug)),
    }));

  // Groups start open when something inside them is already ticked.
  const [openGroups, setOpenGroups] = useState<Set<string>>(
    () =>
      new Set(
        groups
          .filter(({ parent, children }) => [parent, ...children].some((c) => chosen.has(clean(c.slug))))
          .map(({ parent }) => parent._id),
      ),
  );

  function toggleGroup(id: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);

      if (next.has(id)) next.delete(id);
      else next.add(id);

      return next;
    });
  }

  function setSlugs(slugs: string[], on: boolean) {
    const next = new Set(chosen);

    for (const slug of slugs) {
      if (on) next.add(slug);
      else next.delete(slug);
    }
    onChange(Array.from(next));
  }

  const renderCheckbox = (key: string, label: string, slugs: string[], count: number | undefined, indent = false) => {
    const ticked = slugs.filter((s) => chosen.has(s)).length;

    return (
      <li key={key} className={indent ? "pl-6" : undefined}>
        <Checkbox
          className="w-full py-1.5"
          isIndeterminate={ticked > 0 && ticked < slugs.length}
          isSelected={slugs.length > 0 && ticked === slugs.length}
          onChange={(on) => setSlugs(slugs, on)}
        >
          <Checkbox.Content className="flex w-full flex-row items-center gap-3 text-sm text-foreground">
            <Checkbox.Control className="size-[18px] rounded-[5px] border-2 border-foreground/45 bg-background">
              <Checkbox.Indicator />
            </Checkbox.Control>
            <span className="min-w-0">{label}</span>
            <CountPill value={count} />
          </Checkbox.Content>
        </Checkbox>
      </li>
    );
  };

  const groupCount = (slugs: string[]) =>
    slugs.some((s) => counts[s] !== undefined) ? slugs.reduce((sum, s) => sum + (counts[s] ?? 0), 0) : undefined;

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold tracking-tight text-foreground">
        Categories
        {selected.length > 0 && (
          <span className="ml-2 rounded-full bg-accent px-2 py-0.5 align-middle text-xs font-semibold text-accent-foreground">
            {selected.length}
          </span>
        )}
      </h2>

      <ul className="flex flex-col">
        {groups.map(({ parent, children }) => {
          const slug = clean(parent.slug);

          // No subcategories: a plain checkbox row.
          if (children.length === 0) {
            return renderCheckbox(parent._id, clean(parent.label), [slug], counts[slug]);
          }

          const all = [slug, ...children.map((c) => clean(c.slug))];
          const open = openGroups.has(parent._id);
          const hasTicked = all.some((s) => chosen.has(s));

          return (
            <li key={parent._id}>
              <button
                aria-expanded={open}
                className="flex w-full items-center gap-2 py-1.5 text-left text-sm font-medium text-foreground"
                type="button"
                onClick={() => toggleGroup(parent._id)}
              >
                <Chevron open={open} />
                <span className="min-w-0">{clean(parent.label)}</span>
                {hasTicked && !open && <span className="size-1.5 shrink-0 rounded-full bg-accent" />}
                <CountPill value={groupCount(all)} />
              </button>
              {open && (
                <ul className="ml-2 border-l border-separator pl-3">
                  {renderCheckbox(`${parent._id}-all`, `All ${clean(parent.label)}`, all, undefined)}
                  {children.map((child) =>
                    renderCheckbox(child._id, clean(child.label), [clean(child.slug)], counts[clean(child.slug)]),
                  )}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      {selected.length > 0 && (
        <Button className="self-start" size="sm" variant="ghost" onPress={() => onChange([])}>
          Clear categories
        </Button>
      )}

      {pending.length > 0 && (
        <div className="mt-2 border-t border-separator pt-3">
          <p className="mb-1 text-xs font-medium uppercase tracking-widest text-muted">Not listed online yet</p>
          <ul>
            {pending.map((category) => (
              <li key={category._id} className="flex items-center justify-between gap-3 py-1.5">
                <span className="min-w-0 text-sm text-foreground">
                  {category.parentLabel ? `${clean(category.parentLabel)} / ` : ""}
                  {clean(category.label)}
                </span>
                <Button className="shrink-0" size="sm" variant="ghost" onPress={() => onRequestQuote(category)}>
                  Request a quote
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
