"use client";

import { useState } from "react";
import { Button, Chip, Heading, Modal, TextField } from "@/components/ui";
import { useTourCatalog, type TourCatalogFilters, type TourCatalogSort } from "@/lib/data-access";

const SORTS: { value: TourCatalogSort; label: string }[] = [
  { value: "RECOMMENDED", label: "Recommended" },
  { value: "RATING", label: "Top rated" },
  { value: "PRICE_ASC", label: "Lowest price" },
  { value: "PRICE_DESC", label: "Highest price" },
];

/** The list filters the modal does not edit (search text, topics, university) — kept so the live
 *  "Show N tours" preview counts against the same base the list uses. */
export type TourFiltersBase = Pick<TourCatalogFilters, "q" | "universityId" | "topicIds">;

export interface TourFiltersApplied {
  sort: TourCatalogSort;
  /** Whole US dollars, inclusive; `undefined` = no bound. */
  minPrice: number | undefined;
  maxPrice: number | undefined;
}

type PriceParse = { value: number | undefined; error?: string };

/** An empty box means "no bound"; otherwise it must be a whole, non-negative dollar amount. */
function parsePriceText(text: string): PriceParse {
  const t = text.trim();
  if (t === "") return { value: undefined };
  if (!/^\d+$/.test(t)) return { value: undefined, error: "Enter a whole dollar amount" };
  return { value: Number(t) };
}

/**
 * TourFiltersModal — the Airbnb-style Filters dialog for /tours: Sort by and Price range (Topic
 * lives in the search + quick-chips, so it is intentionally excluded here). Edits are a draft;
 * "Show N tours" applies and closes (N is a live count for the draft), "Clear all" resets the
 * draft to Recommended with no price bounds.
 */
export function TourFiltersModal({
  open,
  onClose,
  sort,
  minPrice,
  maxPrice,
  base = {},
  resultCount,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  sort: TourCatalogSort;
  minPrice?: number;
  maxPrice?: number;
  base?: TourFiltersBase;
  /** Count for the currently applied filters — shown until the live draft count arrives. */
  resultCount: number;
  onApply: (next: TourFiltersApplied) => void;
}) {
  const [draftSort, setDraftSort] = useState<TourCatalogSort>(sort);
  const [draftMin, setDraftMin] = useState(minPrice === undefined ? "" : String(minPrice));
  const [draftMax, setDraftMax] = useState(maxPrice === undefined ? "" : String(maxPrice));
  // Reseed the draft from the applied filters whenever the modal transitions to open — computed
  // during render (not an effect) per React's "adjusting state" guidance, since this component
  // stays mounted across open/close (only Modal's own render is gated on `open`).
  // Diverges from the brief's `useEffect([open, sort])`: this reseeds only on an open transition
  // (spec: draft "seeded on open"), NOT on every change while the modal is open.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setDraftSort(sort);
      setDraftMin(minPrice === undefined ? "" : String(minPrice));
      setDraftMax(maxPrice === undefined ? "" : String(maxPrice));
    }
  }

  const min = parsePriceText(draftMin);
  const max = parsePriceText(draftMax);
  const rangeError =
    !min.error &&
    !max.error &&
    min.value !== undefined &&
    max.value !== undefined &&
    min.value > max.value
      ? "Minimum can't be higher than maximum"
      : undefined;
  const valid = !min.error && !max.error && !rangeError;

  // Live count for the draft, so the button never advertises a stale number. Only runs while the
  // modal is open and the draft is valid; the list's own request is untouched.
  const preview = useTourCatalog(
    {
      ...base,
      minPriceCents: min.value === undefined ? undefined : min.value * 100,
      maxPriceCents: max.value === undefined ? undefined : max.value * 100,
      sort: draftSort,
      page: 0,
      limit: 1,
    },
    { enabled: open && valid },
  );
  const count = valid ? (preview.data?.totalElements ?? resultCount) : undefined;

  const clearAll = () => {
    setDraftSort("RECOMMENDED");
    setDraftMin("");
    setDraftMax("");
  };

  const apply = () => {
    if (!valid) return;
    onApply({ sort: draftSort, minPrice: min.value, maxPrice: max.value });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="tour-filters-title"
      className="max-w-lg"
      header={
        <Heading as="h2" size="h4" id="tour-filters-title">
          Filters
        </Heading>
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="small" onClick={clearAll}>
            Clear all
          </Button>
          <Button variant="primary" size="small" onClick={apply} disabled={!valid}>
            {count === undefined ? "Show tours" : `Show ${count} tours`}
          </Button>
        </div>
      }
    >
      <div className="space-y-8">
        <section aria-labelledby="tour-filters-sort-title">
          <Heading as="h3" size="medium" id="tour-filters-sort-title">
            Sort by
          </Heading>
          <div className="mt-3 flex flex-wrap gap-2">
            {SORTS.map((s) => (
              <Chip
                key={s.value}
                active={draftSort === s.value}
                onClick={() => setDraftSort(s.value)}
              >
                {s.label}
              </Chip>
            ))}
          </div>
        </section>

        <section aria-labelledby="tour-filters-price-title">
          <Heading as="h3" size="medium" id="tour-filters-price-title">
            Price range
          </Heading>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <TextField
              label="Minimum"
              inputMode="numeric"
              placeholder="No min"
              leadingIcon={<span>$</span>}
              value={draftMin}
              onChange={(e) => setDraftMin(e.target.value)}
              error={min.error ?? rangeError}
            />
            <TextField
              label="Maximum"
              inputMode="numeric"
              placeholder="No max"
              leadingIcon={<span>$</span>}
              value={draftMax}
              onChange={(e) => setDraftMax(e.target.value)}
              error={max.error}
            />
          </div>
        </section>
      </div>
    </Modal>
  );
}
