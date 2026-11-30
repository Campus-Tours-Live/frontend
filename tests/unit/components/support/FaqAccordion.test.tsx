import { fireEvent, render, screen } from "@testing-library/react";
import { FaqAccordion } from "@/components/support/FaqAccordion";
import type { FaqItem } from "@/components/support/faqItems";

const items: FaqItem[] = [
  { id: "a", question: "Question A?", answer: "Answer A." },
  { id: "b", question: "Question B?", answer: "Answer B." },
];

describe("FaqAccordion", () => {
  it("renders every question collapsed by default", () => {
    render(<FaqAccordion items={items} />);
    for (const name of ["Question A?", "Question B?"]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute("aria-expanded", "false");
    }
  });

  it("expands and collapses a question, wiring aria-controls to its panel", () => {
    render(<FaqAccordion items={items} />);
    const button = screen.getByRole("button", { name: "Question A?" });

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(button.getAttribute("aria-controls")!)).toHaveTextContent(
      "Answer A.",
    );

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("lets several questions stay open at once", () => {
    render(<FaqAccordion items={items} />);
    const a = screen.getByRole("button", { name: "Question A?" });
    const b = screen.getByRole("button", { name: "Question B?" });
    fireEvent.click(a);
    fireEvent.click(b);
    expect(a).toHaveAttribute("aria-expanded", "true");
    expect(b).toHaveAttribute("aria-expanded", "true");
  });
});
