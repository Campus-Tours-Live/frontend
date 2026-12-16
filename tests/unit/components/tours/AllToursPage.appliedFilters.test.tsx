import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AllToursPage } from "@/components/tours/AllToursPage";

jest.mock("@/lib/data-access", () => ({
  ...jest.requireActual("@/lib/data-access/topics"),
  useTourCatalog: jest.fn(() => ({
    data: { items: [], page: 0, size: 24, totalPages: 0, totalElements: 0 },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  })),
  useTourFeatures: jest.fn(() => ({ labelByCode: {} })),
  useTourTopics: () => ({ data: [] }),
}));

// A stand-in router whose replace() really changes the params, so removals re-render the page.
let search = "";
const replace = jest.fn((url: string) => {
  search = url.split("?")[1] ?? "";
});
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: jest.fn() }),
  usePathname: () => "/tours",
  useSearchParams: () => new URLSearchParams(search),
}));

function renderAt(query: string) {
  search = query;
  const view = render(<AllToursPage />);
  return { user: userEvent.setup(), rerender: () => view.rerender(<AllToursPage />) };
}

const chip = (label: string) => screen.getByRole("button", { name: `Remove filter: ${label}` });
const chipRow = () => screen.queryByRole("group", { name: "Applied filters" });

beforeEach(() => jest.clearAllMocks());

describe("AllToursPage — applied filters", () => {
  it("shows neither chips nor a badge for sort alone or invalid values", () => {
    renderAt("sort=RATING&minPrice=abc&duration=75");
    expect(chipRow()).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filters" })).toHaveTextContent(/^Filters$/);
  });

  it.each([
    ["minPrice=30&maxPrice=50", "$30 – $50"],
    ["minPrice=30", "$30+"],
    ["maxPrice=1500", "Up to $1,500"],
  ])("labels the price chip for %s", (query, label) => {
    renderAt(query);
    expect(chip(label)).toBeInTheDocument();
  });

  it("counts filter types, not chips, on the Filters button", () => {
    renderAt("minPrice=30&duration=30&duration=45");
    expect(screen.getByRole("button", { name: "Filters, 2 applied" })).toHaveTextContent("2");
  });

  it("removes one length, keeps the rest, returns to page 1 and focuses the next chip", async () => {
    const { user, rerender } = renderAt("sort=RATING&duration=30&duration=45&page=2");
    await user.click(chip("30 min"));
    expect(replace).toHaveBeenCalledWith("/tours?sort=RATING&duration=45", { scroll: false });
    rerender();
    expect(chip("45 min")).toHaveFocus();
  });

  it("removes both price bounds and hands focus back once no chips are left", async () => {
    const { user, rerender } = renderAt("minPrice=30&maxPrice=50");
    await user.click(chip("$30 – $50"));
    expect(replace).toHaveBeenCalledWith("/tours", { scroll: false });
    rerender();
    expect(chipRow()).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filters" })).toHaveFocus();
  });

  it("Clear drops price and length but keeps sort and search", async () => {
    const { user } = renderAt("q=dorm&sort=PRICE_ASC&minPrice=30&duration=60");
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(replace).toHaveBeenCalledWith("/tours?q=dorm&sort=PRICE_ASC", { scroll: false });
  });
});
