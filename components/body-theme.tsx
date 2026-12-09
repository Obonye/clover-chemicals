"use client";

import type { CSSProperties } from "react";

import { useThemeOverride } from "@/components/division-theme-scope";

/**
 * For pages that theme only part of the tree (e.g. a division's product or
 * category page on the shared /products route): asks DivisionThemeScope to
 * paint the same vars onto <body>, so overlays portalled there (pack-size
 * select, tooltips) match. The override is dropped on unmount.
 */
export function BodyTheme({ vars }: { vars: CSSProperties }) {
  useThemeOverride({ vars, scope: false });

  return null;
}
