"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { TourCatalogSort } from "@/lib/data-access";
import { TOUR_DURATIONS } from "@/lib/tour-durations";
import { MAX_PRICE_DOLLARS, parseWholeDollars } from "./price";

const SORTS = new Set<TourCatalogSort>(["RECOMMENDED", "RATING", "PRICE_ASC", "PRICE_DESC"]);
const QUERY_DEBOUNCE_MS = 250;

/** A whole-dollar price from the URL; anything else, or above the cap, is ignored. */
function parsePrice(raw: string | null): number | undefined {
  const value = raw === null ? undefined : parseWholeDollars(raw);
  return value === undefined || value > MAX_PRICE_DOLLARS ? undefined : value;
}

export interface TourListState {
  query: string;
  universityId: string;
  topicIds: string[];
  sort: TourCatalogSort;
  /** Inclusive price bounds in whole US dollars; `undefined` = no bound on that side. */
  minPrice: number | undefined;
  maxPrice: number | undefined;
  /** Selected tour lengths in minutes; empty = any length. */
  durations: number[];
  page: number;
  changeQuery: (v: string) => void;
  changeTopics: (ids: string[]) => void;
  /** Apply the Filters modal's choices together as one URL update ("Show N tours"). */
  applyFilters: (next: {
    sort: TourCatalogSort;
    minPrice: number | undefined;
    maxPrice: number | undefined;
    durations: number[];
  }) => void;
  setPage: (p: number) => void;
  reset: () => void;
}

/**
 * List state for the /tours marketplace, persisted in the URL query string so refresh,
 * back/forward, and shared links restore it. The URL is the source of truth for
 * topicIds/sort/page; `q` is debounced-synced local state so the search input stays responsive.
 * Filter changes replace (+ reset to page 1); page changes push (Back returns to the prior page).
 */
export function useTourListState(): TourListState {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Raw parse + dedupe only — this hook has no topic vocabulary, so it cannot apply the
  // empty/full-set canonicalisation rule; that happens where the vocab is available
  // (AllToursPage), via the shared `canonicalizeTopicIds`. Accepts repeated params AND comma
  // lists (backward compatible with a single `topic=CODE`).
  const topicIds = Array.from(
    new Set(
      params
        .getAll("topic")
        .flatMap((s) => s.split(","))
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
  const universityId = params.get("universityId") ?? "";
  const sortParam = params.get("sort") as TourCatalogSort | null;
  const sort = sortParam && SORTS.has(sortParam) ? sortParam : "RECOMMENDED";
  const rawMin = parsePrice(params.get("minPrice"));
  const rawMax = parsePrice(params.get("maxPrice"));
  // An inverted range (hand-edited or stale link) would 422 and strand the page on its error state,
  // so drop both bounds rather than guess which one was meant.
  const inverted = rawMin !== undefined && rawMax !== undefined && rawMin > rawMax;
  const minPrice = inverted ? undefined : rawMin;
  const maxPrice = inverted ? undefined : rawMax;
  // Same forms as `topic`; anything that is not a supported length is ignored. Ordered and
  // de-duplicated by filtering the supported list.
  const requested = new Set(params.getAll("duration").flatMap((s) => s.split(",")));
  const durations = TOUR_DURATIONS.filter((d) => requested.has(String(d)));
  const pageParam = Number(params.get("page"));
  const page = Number.isFinite(pageParam) && pageParam > 1 ? pageParam - 1 : 0;

  const urlQuery = params.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);

  // Build a URL from a partial patch of the current params; "" / null delete the key, and an array
  // replaces a repeated key wholesale.
  const buildUrl = useCallback(
    (patch: Record<string, string | string[] | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(patch)) {
        next.delete(k);
        for (const value of Array.isArray(v) ? v : [v]) if (value) next.append(k, value);
      }
      const qs = next.toString();
      return qs ? `${pathname}?${qs}` : pathname;
    },
    [params, pathname],
  );

  // Keep the input in sync when the URL's q changes externally (back/forward). No loop: after our
  // own debounced write lands, urlQuery === query, so this is a no-op.
  useEffect(() => {
    // Syncing local input state to an external source (the URL) is exactly this effect's job;
    // it's a no-op once they match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery((prev) => (prev === urlQuery ? prev : urlQuery));
  }, [urlQuery]);

  // Debounce query -> URL; a search change also resets to page 1. Skip the initial mount so we
  // don't rewrite the URL for state we just read from it.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (query === urlQuery) return; // already reflected (e.g. synced from back/forward)
    const t = setTimeout(() => {
      router.replace(buildUrl({ q: query || null, page: null }), { scroll: false });
    }, QUERY_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query, urlQuery, router, buildUrl]);

  const changeTopics = useCallback(
    (ids: string[]) => router.replace(buildUrl({ topic: ids, page: null }), { scroll: false }),
    [router, buildUrl],
  );
  const applyFilters = useCallback(
    (next: Parameters<TourListState["applyFilters"]>[0]) =>
      router.replace(
        buildUrl({
          sort: next.sort === "RECOMMENDED" ? null : next.sort,
          minPrice: next.minPrice === undefined ? null : String(next.minPrice),
          maxPrice: next.maxPrice === undefined ? null : String(next.maxPrice),
          duration: next.durations.map(String),
          page: null,
        }),
        { scroll: false },
      ),
    [router, buildUrl],
  );
  const setPage = useCallback(
    (p: number) => router.push(buildUrl({ page: p > 0 ? String(p + 1) : null }), { scroll: false }),
    [router, buildUrl],
  );
  const reset = useCallback(() => {
    setQuery("");
    router.replace(pathname, { scroll: false });
  }, [router, pathname]);

  return {
    query,
    universityId,
    topicIds,
    sort,
    minPrice,
    maxPrice,
    durations,
    page,
    changeQuery: setQuery,
    changeTopics,
    applyFilters,
    setPage,
    reset,
  };
}
