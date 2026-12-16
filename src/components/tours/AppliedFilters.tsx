"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button, Chip } from "@/components/ui";

const dollars = (value: number) => `$${value.toLocaleString("en-US")}`;

/** Chip text for the applied price bounds; `undefined` when neither side is set. */
function priceLabel(min: number | undefined, max: number | undefined): string | undefined {
  if (min !== undefined && max !== undefined) return `${dollars(min)} – ${dollars(max)}`;
  if (min !== undefined) return `${dollars(min)}+`;
  if (max !== undefined) return `Up to ${dollars(max)}`;
  return undefined;
}

/**
 * AppliedFilters — one removable chip per applied price range / tour length on /tours, so the
 * narrowing stays visible after the Filters modal closes. Sort and topics are deliberately absent:
 * sort hides nothing, and topics have their own chips in the filter bar.
 */
export function AppliedFilters({
  minPrice,
  maxPrice,
  durations,
  onRemovePrice,
  onRemoveDuration,
  onClear,
  onEmptied,
}: {
  minPrice: number | undefined;
  maxPrice: number | undefined;
  durations: number[];
  onRemovePrice: () => void;
  onRemoveDuration: (minutes: number) => void;
  onClear: () => void;
  /** Called after the last chip was removed here, so the caller can take focus back. */
  onEmptied: () => void;
}) {
  const price = priceLabel(minPrice, maxPrice);
  const chips = [
    ...(price ? [{ key: "price", label: price, remove: onRemovePrice }] : []),
    ...durations.map((minutes) => ({
      key: `duration-${minutes}`,
      label: `${minutes} min`,
      remove: () => onRemoveDuration(minutes),
    })),
  ];

  // Removing a chip unmounts the focused button, which would drop keyboard users back to the top of
  // the page. Once the chips have changed, move focus to whatever took its place.
  const row = useRef<HTMLDivElement>(null);
  const focusIndex = useRef<number | null>(null);
  const chipKeys = chips.map((c) => c.key).join();
  useEffect(() => {
    const index = focusIndex.current;
    if (index === null) return;
    focusIndex.current = null;
    const buttons = row.current?.querySelectorAll<HTMLButtonElement>("button[data-filter-chip]");
    if (buttons?.length) buttons[Math.min(index, buttons.length - 1)].focus();
    else onEmptied();
  }, [chipKeys, onEmptied]);

  if (chips.length === 0) return null;

  return (
    <div
      ref={row}
      role="group"
      aria-label="Applied filters"
      className="mt-3 flex flex-wrap items-center gap-2"
    >
      {chips.map((chip, index) => (
        <Chip
          key={chip.key}
          size="small"
          // A remove button, not a toggle.
          aria-pressed={undefined}
          aria-label={`Remove filter: ${chip.label}`}
          data-filter-chip
          onClick={() => {
            focusIndex.current = index;
            chip.remove();
          }}
        >
          {chip.label}
          <X size={13} strokeWidth={2.25} aria-hidden />
        </Chip>
      ))}
      <Button
        variant="ghost"
        size="small"
        onClick={() => {
          focusIndex.current = 0;
          onClear();
        }}
      >
        Clear
      </Button>
    </div>
  );
}
