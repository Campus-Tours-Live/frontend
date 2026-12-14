import { act, renderHook } from "@testing-library/react";
import { useTourListState } from "@/components/tours/useTourListState";

const replace = jest.fn();
const push = jest.fn();
let search = "";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
  usePathname: () => "/tours",
  useSearchParams: () => new URLSearchParams(search),
}));

beforeEach(() => {
  replace.mockReset();
  push.mockReset();
  search = "";
});

describe("useTourListState", () => {
  it("derives sort/page (0-based) from the URL", () => {
    search = "q=housing&topic=DORM_HOUSING&sort=RATING&page=3";
    const { result } = renderHook(() => useTourListState());
    expect(result.current.query).toBe("housing");
    expect(result.current.sort).toBe("RATING");
    expect(result.current.page).toBe(2); // 3 (1-based) -> 2 (0-based)
  });

  it("defaults when params are absent or invalid", () => {
    search = "sort=BOGUS";
    const { result } = renderHook(() => useTourListState());
    expect(result.current.topicIds).toEqual([]);
    expect(result.current.sort).toBe("RECOMMENDED");
    expect(result.current.page).toBe(0);
  });

  it("reads repeated + comma topic params, deduped, into topicIds", () => {
    search = "topic=GENERAL_CAMPUS,GENERAL_CAMPUS&topic=DORM_HOUSING";
    const { result } = renderHook(() => useTourListState());
    expect(result.current.topicIds).toEqual(["GENERAL_CAMPUS", "DORM_HOUSING"]);
  });

  it("reads universityId from the URL", () => {
    search = "universityId=abc-123";
    const { result } = renderHook(() => useTourListState());
    expect(result.current.universityId).toBe("abc-123");
  });

  it("changeTopics writes repeated params and resets page", () => {
    const { result } = renderHook(() => useTourListState());
    act(() => result.current.changeTopics(["GENERAL_CAMPUS", "DORM_HOUSING"]));
    const url = replace.mock.calls.at(-1)![0] as string;
    expect(url).toContain("topic=GENERAL_CAMPUS");
    expect(url).toContain("topic=DORM_HOUSING");
    expect(url).not.toContain("page=");
  });

  it("changeTopics([]) clears the topic param", () => {
    search = "topic=GENERAL_CAMPUS";
    const { result } = renderHook(() => useTourListState());
    act(() => result.current.changeTopics([]));
    expect(replace.mock.calls.at(-1)![0] as string).not.toContain("topic=");
  });

  it("reads whole-dollar price bounds from the URL", () => {
    search = "minPrice=30&maxPrice=90";
    const { result } = renderHook(() => useTourListState());
    expect(result.current.minPrice).toBe(30);
    expect(result.current.maxPrice).toBe(90);
  });

  it("treats a missing, blank, negative, or non-integer price param as no bound", () => {
    for (const q of ["", "minPrice=", "minPrice=-5", "minPrice=1.5", "minPrice=abc"]) {
      search = q;
      const { result } = renderHook(() => useTourListState());
      expect(result.current.minPrice).toBeUndefined();
      expect(result.current.maxPrice).toBeUndefined();
    }
  });

  it("drops both bounds when the URL's minimum is above its maximum", () => {
    search = "minPrice=90&maxPrice=10";
    const { result } = renderHook(() => useTourListState());
    expect(result.current.minPrice).toBeUndefined();
    expect(result.current.maxPrice).toBeUndefined();
  });

  it("ignores a URL price above the cap but keeps the other bound", () => {
    search = "minPrice=30&maxPrice=30000000";
    const { result } = renderHook(() => useTourListState());
    expect(result.current.minPrice).toBe(30);
    expect(result.current.maxPrice).toBeUndefined();
  });

  it("keeps a price of 0 as a real bound", () => {
    search = "minPrice=0";
    const { result } = renderHook(() => useTourListState());
    expect(result.current.minPrice).toBe(0);
  });

  it("applyFilters writes sort and price in one replace and resets to page 1", () => {
    search = "page=4&topic=DORM_HOUSING";
    const { result } = renderHook(() => useTourListState());
    act(() =>
      result.current.applyFilters({ sort: "PRICE_ASC", minPrice: 30, maxPrice: 90, durations: [] }),
    );
    expect(replace).toHaveBeenCalledTimes(1);
    const url = replace.mock.calls[0]![0] as string;
    const params = new URLSearchParams(url.split("?")[1]);
    expect(params.get("sort")).toBe("PRICE_ASC");
    expect(params.get("minPrice")).toBe("30");
    expect(params.get("maxPrice")).toBe("90");
    expect(params.get("page")).toBeNull();
    expect(params.get("topic")).toBe("DORM_HOUSING"); // untouched
  });

  it("applyFilters removes the default sort and any cleared price bound", () => {
    search = "sort=RATING&minPrice=30&maxPrice=90";
    const { result } = renderHook(() => useTourListState());
    act(() =>
      result.current.applyFilters({
        sort: "RECOMMENDED",
        minPrice: undefined,
        maxPrice: 90,
        durations: [],
      }),
    );
    expect(replace).toHaveBeenCalledWith("/tours?maxPrice=90", { scroll: false });
  });

  it("reads supported durations from repeated or comma params, ignoring the rest", () => {
    search = "duration=90&duration=30,75&duration=30&duration=abc";
    const { result } = renderHook(() => useTourListState());
    expect(result.current.durations).toEqual([30, 90]);
  });

  it("applyFilters replaces the repeated duration params", () => {
    search = "duration=30&duration=45";
    const { result } = renderHook(() => useTourListState());
    act(() =>
      result.current.applyFilters({
        sort: "RECOMMENDED",
        minPrice: undefined,
        maxPrice: undefined,
        durations: [60, 90],
      }),
    );
    expect(replace).toHaveBeenCalledWith("/tours?duration=60&duration=90", { scroll: false });
  });

  it("setPage pushes a 1-based page param; page 0 omits it", () => {
    const { result } = renderHook(() => useTourListState());
    act(() => result.current.setPage(2));
    expect(push).toHaveBeenCalledWith("/tours?page=3", { scroll: false });
    act(() => result.current.setPage(0));
    expect(push).toHaveBeenLastCalledWith("/tours", { scroll: false });
  });

  it("reset clears the URL", () => {
    search = "q=x&topic=FRESHMAN&page=2";
    const { result } = renderHook(() => useTourListState());
    act(() => result.current.reset());
    expect(replace).toHaveBeenCalledWith("/tours", { scroll: false });
  });

  it("syncs the local query when the URL's q changes externally (e.g. back/forward)", () => {
    search = "q=first";
    const { result, rerender } = renderHook(() => useTourListState());
    expect(result.current.query).toBe("first");

    search = "q=second";
    rerender();
    expect(result.current.query).toBe("second");
  });

  describe("debounced query -> URL sync", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.runOnlyPendingTimers();
      jest.useRealTimers();
    });

    it("writes a non-empty query to the URL after the debounce delay", () => {
      const { result } = renderHook(() => useTourListState());
      act(() => result.current.changeQuery("boston"));
      expect(replace).not.toHaveBeenCalled(); // not yet — still debouncing

      act(() => jest.advanceTimersByTime(250));
      expect(replace).toHaveBeenCalledWith("/tours?q=boston", { scroll: false });
    });

    it("clears the q param from the URL when the query is emptied", () => {
      search = "q=boston";
      const { result } = renderHook(() => useTourListState());
      expect(result.current.query).toBe("boston");

      act(() => result.current.changeQuery(""));
      act(() => jest.advanceTimersByTime(250));
      expect(replace).toHaveBeenLastCalledWith("/tours", { scroll: false });
    });
  });
});
