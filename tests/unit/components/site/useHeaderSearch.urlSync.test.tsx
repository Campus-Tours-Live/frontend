import { act, renderHook } from "@testing-library/react";
import { useHeaderSearch } from "@/components/site/useHeaderSearch";

jest.mock("@/lib/data-access", () => ({
  ...jest.requireActual("@/lib/data-access/topics"),
  useUniversitySearch: () => ({ data: [], isFetching: false }),
  useTourTopics: () => ({
    data: [
      { value: "GENERAL_CAMPUS", label: "Campus life" },
      { value: "DORM_HOUSING", label: "Dorms & housing" },
      { value: "DINING", label: "Dining" },
    ],
  }),
}));

let search = "";
const replace = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: jest.fn() }),
  usePathname: () => "/tours",
  useSearchParams: () => new URLSearchParams(search),
}));

function renderAt(query: string) {
  replace.mockClear();
  search = query;
  const view = renderHook(() => useHeaderSearch());
  return {
    ...view,
    navigate: (next: string) => {
      search = next;
      view.rerender();
    },
  };
}

describe("useHeaderSearch — draft follows the URL", () => {
  it("picks up a topic applied outside the header, and its removal", () => {
    const { result, navigate } = renderAt("");
    navigate("topic=DORM_HOUSING");
    expect(result.current.topicSummary).toBe("Dorms & housing");
    navigate("");
    expect(result.current.topicSummary).toBe("All topics");
  });

  it("picks up a university query changed outside the header", () => {
    const { result, navigate } = renderAt("");
    navigate("q=Stanford");
    expect(result.current.q).toBe("Stanford");
    navigate("");
    expect(result.current.q).toBe("");
  });

  it("keeps an unsubmitted edit while its own params are unchanged", () => {
    const { result, navigate } = renderAt("");
    act(() => {
      result.current.setQ("Stan");
    });
    navigate("sort=RATING&page=2");
    expect(result.current.q).toBe("Stan");
  });

  it("applies a topic on /tours at once, without committing the half-typed university", () => {
    const { result } = renderAt("sort=RATING&page=2");
    act(() => result.current.setQ("Stan"));
    act(() => result.current.toggleTopic("DINING"));
    expect(replace).toHaveBeenLastCalledWith("/tours?sort=RATING&topic=DINING", { scroll: false });
    act(() => result.current.clearTopics());
    expect(replace).toHaveBeenLastCalledWith("/tours?sort=RATING", { scroll: false });
  });

  it("keeps the mobile sheet's topics as a draft until Search", () => {
    const { result } = renderAt("");
    act(() => result.current.setSheetOpen(true));
    act(() => result.current.toggleTopic("DINING"));
    expect(replace).not.toHaveBeenCalled();
    expect(result.current.topicSummary).toBe("Dining");
  });
});
