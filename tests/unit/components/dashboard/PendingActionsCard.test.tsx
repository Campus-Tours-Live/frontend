import { render, screen } from "@testing-library/react";
import { PendingActionsCard } from "@/components/dashboard/PendingActionsCard";
import type { PendingActions, BookingResponse } from "@/lib/data-access";

const emptyActions: PendingActions = { paymentsToFinish: 0, waitingForGuide: 0, reviewsToWrite: 0 };

const withActions: PendingActions = { paymentsToFinish: 2, waitingForGuide: 1, reviewsToWrite: 3 };

const waitingBooking: BookingResponse = {
  id: "bk_1",
  status: "WAITING_FOR_GUIDE",
  scheduledStartAt: "2026-09-20T15:00:00Z",
  scheduledEndAt: "2026-09-20T16:00:00Z",
  durationMinutes: 60,
  tourOfferingId: "off_1",
  tourTitle: "Campus life tour",
  guideName: "Maya Chen",
  guideResponseDeadline: "2026-09-15T09:30:00Z",
  universityName: "North Coast University",
  price: { amount: 4200, currency: "USD" },
};

describe("PendingActionsCard", () => {
  it("renders the heading and section label", () => {
    render(<PendingActionsCard actions={emptyActions} />);
    expect(screen.getByText("Pending actions")).toBeInTheDocument();
    expect(screen.getByText("Need your attention")).toBeInTheDocument();
  });

  it("renders all three counter labels", () => {
    render(<PendingActionsCard actions={emptyActions} />);
    expect(screen.getByText("Payments to finish")).toBeInTheDocument();
    expect(screen.getByText("Waiting for guide")).toBeInTheDocument();
    expect(screen.getByText("Reviews to write")).toBeInTheDocument();
  });

  it("renders correct counter values", () => {
    render(<PendingActionsCard actions={withActions} />);
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("shows all-caught-up message when all counts are zero", () => {
    render(<PendingActionsCard actions={emptyActions} />);
    expect(screen.getByText("You're all caught up!")).toBeInTheDocument();
  });

  it("hides all-caught-up message when there are pending actions", () => {
    render(<PendingActionsCard actions={withActions} />);
    expect(screen.queryByText("You're all caught up!")).not.toBeInTheDocument();
  });

  it("renders the guide response pending card when waitingBooking is provided", () => {
    render(<PendingActionsCard actions={emptyActions} waitingBooking={waitingBooking} />);
    expect(screen.getByText("Guide response pending")).toBeInTheDocument();
  });

  it("does not render the guide response card when no waitingBooking", () => {
    render(<PendingActionsCard actions={emptyActions} />);
    expect(screen.queryByText("Guide response pending")).not.toBeInTheDocument();
  });

  it("renders a disabled View button (not a link) until /my-bookings route is implemented", () => {
    render(<PendingActionsCard actions={emptyActions} waitingBooking={waitingBooking} />);
    const btn = screen.getByRole("button", { name: "View" });
    expect(btn).toBeInTheDocument();
    expect(btn).toBeDisabled();
    expect(screen.queryByRole("link", { name: "View" })).not.toBeInTheDocument();
  });

  it("renders guide response card without deadline line when guideResponseDeadline is null", () => {
    const bookingNoDeadline: BookingResponse = { ...waitingBooking, guideResponseDeadline: null };
    render(<PendingActionsCard actions={emptyActions} waitingBooking={bookingNoDeadline} />);
    expect(screen.getByText("Guide response pending")).toBeInTheDocument();
    expect(screen.queryByText(/has until/)).not.toBeInTheDocument();
  });

  it("renders the actual guide name in the deadline line, not a hardcoded name", () => {
    const bookingOtherGuide: BookingResponse = { ...waitingBooking, guideName: "Alex Rivera" };
    render(<PendingActionsCard actions={emptyActions} waitingBooking={bookingOtherGuide} />);
    expect(screen.getByText(/Alex Rivera has until/)).toBeInTheDocument();
    expect(screen.queryByText(/Maya/)).not.toBeInTheDocument();
  });

  it("shows counts unavailable when actions is null", () => {
    render(<PendingActionsCard actions={null} />);
    expect(screen.getByText("Counts unavailable")).toBeInTheDocument();
    expect(screen.queryByText("You're all caught up!")).not.toBeInTheDocument();
  });

  it("hides counters when actions is null", () => {
    render(<PendingActionsCard actions={null} />);
    expect(screen.queryByText("Payments to finish")).not.toBeInTheDocument();
    expect(screen.queryByText("Waiting for guide")).not.toBeInTheDocument();
    expect(screen.queryByText("Reviews to write")).not.toBeInTheDocument();
  });
});
