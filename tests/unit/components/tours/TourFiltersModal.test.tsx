import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TourFiltersModal } from "@/components/tours/TourFiltersModal";
import { useTourCatalog } from "@/lib/data-access";

jest.mock("@/lib/data-access", () => ({
  useTourCatalog: jest.fn(),
}));

const mockUseTourCatalog = useTourCatalog as jest.MockedFunction<typeof useTourCatalog>;

function previewReturns(totalElements: number | undefined) {
  mockUseTourCatalog.mockReturnValue({
    data: totalElements === undefined ? undefined : { totalElements },
  } as ReturnType<typeof useTourCatalog>);
}

const BASE_PROPS = {
  open: true,
  sort: "RECOMMENDED" as const,
  onClose: jest.fn(),
};

describe("TourFiltersModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    previewReturns(undefined);
  });

  it("applies the draft sort only on Show N tours, and omits Topic", async () => {
    const onApply = jest.fn();
    const onClose = jest.fn();
    const user = userEvent.setup();
    previewReturns(42);
    render(<TourFiltersModal {...BASE_PROPS} onApply={onApply} onClose={onClose} />);
    expect(screen.queryByLabelText(/topic/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Top rated" }));
    expect(onApply).not.toHaveBeenCalled(); // draft only
    await user.click(screen.getByRole("button", { name: "Show 42 tours" }));
    expect(onApply).toHaveBeenCalledWith({
      sort: "RATING",
      minPrice: undefined,
      maxPrice: undefined,
      durations: [],
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("applies whole-dollar price bounds together with the sort", async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={onApply} />);
    await user.type(screen.getByLabelText("Minimum"), "30");
    await user.type(screen.getByLabelText("Maximum"), "90");
    await user.click(screen.getByRole("button", { name: "Lowest price" }));
    await user.click(screen.getByRole("button", { name: /^Show/ }));
    expect(onApply).toHaveBeenCalledWith({
      sort: "PRICE_ASC",
      minPrice: 30,
      maxPrice: 90,
      durations: [],
    });
  });

  it("seeds the price boxes from the applied bounds", () => {
    render(<TourFiltersModal {...BASE_PROPS} minPrice={25} maxPrice={80} onApply={jest.fn()} />);
    expect(screen.getByLabelText("Minimum")).toHaveValue("25");
    expect(screen.getByLabelText("Maximum")).toHaveValue("80");
  });

  it("treats a blank price box as no bound", async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} minPrice={25} maxPrice={80} onApply={onApply} />);
    await user.clear(screen.getByLabelText("Minimum"));
    await user.click(screen.getByRole("button", { name: /^Show/ }));
    expect(onApply).toHaveBeenCalledWith({
      sort: "RECOMMENDED",
      minPrice: undefined,
      maxPrice: 80,
      durations: [],
    });
  });

  it("blocks apply and explains when a price is not a whole dollar amount", async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={onApply} />);
    await user.type(screen.getByLabelText("Minimum"), "12.5");
    expect(screen.getByText("Enter a whole dollar amount")).toBeInTheDocument();
    const apply = screen.getByRole("button", { name: "Show tours" });
    expect(apply).toBeDisabled();
    await user.click(apply);
    expect(onApply).not.toHaveBeenCalled();
  });

  it("does not limit the price to a fixed range", async () => {
    previewReturns(3);
    const onApply = jest.fn();
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={onApply} />);
    await user.type(screen.getByLabelText("Minimum"), "5");
    await user.type(screen.getByLabelText("Maximum"), "500");
    await user.click(await screen.findByRole("button", { name: /^Show \d+ tours$/ }));
    expect(onApply).toHaveBeenCalledWith({
      sort: "RECOMMENDED",
      minPrice: 5,
      maxPrice: 500,
      durations: [],
    });
  });

  it("accepts zero as a bound", async () => {
    previewReturns(3);
    const onApply = jest.fn();
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={onApply} />);
    await user.type(screen.getByLabelText("Minimum"), "0");
    await user.click(await screen.findByRole("button", { name: /^Show \d+ tours$/ }));
    expect(onApply).toHaveBeenCalledWith({
      sort: "RECOMMENDED",
      minPrice: 0,
      maxPrice: undefined,
      durations: [],
    });
  });

  it("starts with empty boxes that read as no bound", () => {
    render(<TourFiltersModal {...BASE_PROPS} onApply={jest.fn()} />);
    expect(screen.getByLabelText("Minimum")).toHaveAttribute("placeholder", "No min");
    expect(screen.getByLabelText("Maximum")).toHaveAttribute("placeholder", "No max");
    expect(screen.getByLabelText("Minimum")).toHaveValue("");
  });

  it("blocks apply when the minimum is higher than the maximum", async () => {
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={jest.fn()} />);
    await user.type(screen.getByLabelText("Minimum"), "90");
    await user.type(screen.getByLabelText("Maximum"), "30");
    expect(screen.getByText("Minimum can't be higher than maximum")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show tours" })).toBeDisabled();
  });

  it("accepts equal minimum and maximum", async () => {
    previewReturns(3);
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={jest.fn()} />);
    await user.type(screen.getByLabelText("Minimum"), "50");
    await user.type(screen.getByLabelText("Maximum"), "50");
    expect(await screen.findByRole("button", { name: "Show 3 tours" })).toBeEnabled();
  });

  it("shows a live count for the draft instead of the applied count", async () => {
    previewReturns(7);
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={jest.fn()} />);
    await user.type(screen.getByLabelText("Minimum"), "30");
    expect(await screen.findByRole("button", { name: "Show 7 tours" })).toBeInTheDocument();
  });

  it("previews the draft in cents against the base filters, one row, only while valid", async () => {
    const user = userEvent.setup();
    render(
      <TourFiltersModal
        {...BASE_PROPS}
        base={{ q: "dorm", universityId: "u1", topicIds: ["DORM_HOUSING"] }}
        onApply={jest.fn()}
      />,
    );
    await user.type(screen.getByLabelText("Minimum"), "30");
    await user.type(screen.getByLabelText("Maximum"), "90");
    await waitFor(() =>
      expect(mockUseTourCatalog).toHaveBeenLastCalledWith(expect.anything(), { enabled: true }),
    );
    expect(mockUseTourCatalog).toHaveBeenLastCalledWith(
      {
        q: "dorm",
        universityId: "u1",
        topicIds: ["DORM_HOUSING"],
        minPriceCents: 3000,
        maxPriceCents: 9000,
        page: 0,
        limit: 1,
      },
      { enabled: true },
    );

    await user.clear(screen.getByLabelText("Maximum"));
    await user.type(screen.getByLabelText("Maximum"), "x");
    expect(mockUseTourCatalog).toHaveBeenLastCalledWith(expect.anything(), { enabled: false });
  });

  it("does not request a preview while closed", () => {
    render(<TourFiltersModal {...BASE_PROPS} open={false} onApply={jest.fn()} />);
    expect(mockUseTourCatalog).toHaveBeenLastCalledWith(expect.anything(), { enabled: false });
  });

  it("resets the draft to Recommended with no price on Clear all without applying", async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    render(
      <TourFiltersModal
        {...BASE_PROPS}
        sort="RATING"
        minPrice={25}
        maxPrice={80}
        onApply={onApply}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByRole("button", { name: "Recommended" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByLabelText("Minimum")).toHaveValue("");
    expect(screen.getByLabelText("Maximum")).toHaveValue("");
    expect(onApply).not.toHaveBeenCalled();
  });

  it("reseeds the draft from the applied filters when reopened, discarding an unapplied edit", async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    const { rerender } = render(<TourFiltersModal {...BASE_PROPS} onApply={onApply} />);
    // user edits the draft but does NOT apply
    await user.click(screen.getByRole("button", { name: "Top rated" }));
    await user.type(screen.getByLabelText("Minimum"), "99");
    // close, then reopen with different committed filters
    rerender(<TourFiltersModal {...BASE_PROPS} open={false} onApply={onApply} />);
    rerender(<TourFiltersModal {...BASE_PROPS} sort="PRICE_ASC" minPrice={40} onApply={onApply} />);
    // draft reseeds from the current props, NOT the abandoned edits
    expect(screen.getByRole("button", { name: "Lowest price" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByLabelText("Minimum")).toHaveValue("40");
    expect(onApply).not.toHaveBeenCalled();
  });

  it("requests a preview only once typing pauses", async () => {
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={jest.fn()} />);
    mockUseTourCatalog.mockClear();
    await user.type(screen.getByLabelText("Minimum"), "100");
    const requested = () =>
      mockUseTourCatalog.mock.calls
        .filter(([, options]) => options?.enabled)
        .map(([filters]) => filters?.minPriceCents);
    expect(requested()).toEqual([]);
    await waitFor(() => expect(requested()).toContain(10000));
    expect(new Set(requested())).toEqual(new Set([10000]));
  });

  it.each([
    ["the previous draft's count is still showing", { isPlaceholderData: true }],
    ["the preview request failed", { isError: true }],
  ])("shows no number when %s", (_label, state) => {
    mockUseTourCatalog.mockReturnValue({
      data: { totalElements: 9 },
      ...state,
    } as unknown as ReturnType<typeof useTourCatalog>);
    render(<TourFiltersModal {...BASE_PROPS} onApply={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Show tours" })).toBeEnabled();
  });

  it("rejects a price above the cap", async () => {
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={jest.fn()} />);
    await user.type(screen.getByLabelText("Maximum"), "30000000");
    expect(screen.getByText("Enter $10,000 or less")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show tours" })).toBeDisabled();
  });

  it("applies several durations in list order, and a second click removes one", async () => {
    const onApply = jest.fn();
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} onApply={onApply} />);
    await user.click(screen.getByRole("button", { name: "90 min" }));
    await user.click(screen.getByRole("button", { name: "30 min" }));
    await user.click(screen.getByRole("button", { name: "45 min" }));
    await user.click(screen.getByRole("button", { name: "45 min" }));
    expect(mockUseTourCatalog).toHaveBeenLastCalledWith(
      expect.objectContaining({ durationMin: [30, 90] }),
      { enabled: true },
    );
    await user.click(screen.getByRole("button", { name: /^Show/ }));
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ durations: [30, 90] }));
  });

  it("seeds the duration chips from the applied filters and Clear all unselects them", async () => {
    const user = userEvent.setup();
    render(<TourFiltersModal {...BASE_PROPS} durations={[60]} onApply={jest.fn()} />);
    const chip = screen.getByRole("button", { name: "60 min" });
    expect(chip).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(chip).toHaveAttribute("aria-pressed", "false");
  });
});
