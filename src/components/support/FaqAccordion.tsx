"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Collapse } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { FaqItem } from "./faqItems";

export interface FaqAccordionProps {
  items: readonly FaqItem[];
}

/** Disclosure list: each question is a button that expands its answer. Several can be open. */
export function FaqAccordion({ items }: FaqAccordionProps) {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {items.map((item) => {
        const open = openIds.has(item.id);
        const panelId = `faq-panel-${item.id}`;
        return (
          <li key={item.id}>
            <h3>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left font-semibold"
              >
                {item.question}
                <ChevronDown
                  aria-hidden="true"
                  className={cn("size-5 shrink-0 transition-transform", open && "rotate-180")}
                />
              </button>
            </h3>
            <Collapse id={panelId} isOpen={open}>
              <p className="px-4 pb-4">{item.answer}</p>
            </Collapse>
          </li>
        );
      })}
    </ul>
  );
}
