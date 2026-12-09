"use client";

import type { CSSProperties } from "react";

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSelectedLayoutSegment } from "next/navigation";

import { divisionCssVars, getDivision, themeFor } from "@/config/divisions";
import { paintThemeVars } from "@/lib/theme-vars";

/**
 * A temporary theme a page asks for on top of its route's theme:
 * a division's product page on the shared /products route, or the
 * catalogue's live division preview.
 *
 * `scope: true` also repaints the chrome (utility bar, navbar, footer);
 * otherwise only <body> changes, so overlays that portal there (selects,
 * tooltips, drawers) match the themed page content.
 */
type ThemeOverride = { vars: CSSProperties; scope: boolean };

type ThemeOverrideApi = {
  /** Applies an override and returns a function that removes it. */
  push: (override: ThemeOverride) => () => void;
};

const ThemeOverrideContext = createContext<ThemeOverrideApi | null>(null);

/**
 * Asks DivisionThemeScope for a theme override while the calling component is
 * mounted. Pass `null` for none. This component is the only thing that writes
 * theme variables to the scope element and <body>; requests carry a token, so
 * a page that unmounts after the next page has mounted can't wipe out the new
 * page's theme (the bug that left the wrong division's colours behind).
 */
export function useThemeOverride(override: ThemeOverride | null) {
  const api = useContext(ThemeOverrideContext);
  const key = override ? JSON.stringify(override) : null;

  useLayoutEffect(() => {
    if (!api || !override) return;

    return api.push(override);
    // `key` stands in for `override`, so a new-but-identical object doesn't re-push.
  }, [api, key]);
}

// Wraps the entire chrome — utility bar, navbar, page content, footer,
// quick-links bar — so a division's theme tokens reach all of them, not
// just the page content under app/[division]. useSelectedLayoutSegment()
// resolves from the matched route itself, on the server as much as the
// client, so this paints correctly on first render with no flash — the
// same reason app/[division]/layout.tsx doesn't need a useEffect for it.
export function DivisionThemeScope({ children }: { children: React.ReactNode }) {
  const segment = useSelectedLayoutSegment();
  const division = segment ? getDivision(segment) : undefined;
  const routeVars = useMemo(() => divisionCssVars(themeFor(division)), [division]);

  const [active, setActive] = useState<{ token: number; override: ThemeOverride } | null>(null);
  const nextToken = useRef(0);

  const push = useCallback((override: ThemeOverride) => {
    const token = ++nextToken.current;

    setActive({ token, override });

    // Only clear our own request: if another page has pushed since, leave it.
    return () => setActive((current) => (current?.token === token ? null : current));
  }, []);
  const api = useMemo(() => ({ push }), [push]);

  const scopeVars = active?.override.scope ? active.override.vars : routeVars;
  const bodyVars = active ? active.override.vars : routeVars;
  const bodyKey = JSON.stringify(bodyVars);

  // Overlays (popovers, selects, date pickers, tooltips) portal to <body>,
  // outside this element, so mirror the vars there too. Overlays only open
  // after hydration, so doing this client-side causes no flash.
  useLayoutEffect(() => paintThemeVars([document.body], bodyVars), [bodyKey]);

  return (
    <ThemeOverrideContext.Provider value={api}>
      <div
        className="relative flex min-h-screen flex-col overflow-x-hidden"
        data-division={division?.slug ?? "group"}
        data-theme-scope=""
        style={scopeVars}
      >
        {children}
      </div>
    </ThemeOverrideContext.Provider>
  );
}
