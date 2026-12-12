import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, beforeEach } from "vitest";
import NotificationPanel from "../components/NotificationPanel";
import Notifications from "../pages/Notifications";

describe("NotificationPanel", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const renderPanel = () =>
    render(
      <MemoryRouter>
        <NotificationPanel />
      </MemoryRouter>
    );

  it("renders notification bell button", () => {
    renderPanel();
    const bellBtn = screen.getByTitle("Notifications");
    expect(bellBtn).toBeDefined();
  });

  it("opens the panel when bell is clicked and displays seed notifications", () => {
    renderPanel();
    const bellBtn = screen.getByTitle("Notifications");
    fireEvent.click(bellBtn);

    expect(screen.getByText("Welcome to CareerInfinity!")).toBeDefined();
    expect(screen.getByText("Profile updated")).toBeDefined();
  });

  it("allows marking all as read", () => {
    renderPanel();
    fireEvent.click(screen.getByTitle("Notifications"));

    const markAllBtn = screen.getByTitle("Mark all as read");
    expect(markAllBtn).toBeDefined();
    fireEvent.click(markAllBtn);

    // After marking all read, the "Mark all as read" button disappears because unread is 0
    expect(screen.queryByTitle("Mark all as read")).toBeNull();
  });

  it("allows clearing all notifications", () => {
    renderPanel();
    fireEvent.click(screen.getByTitle("Notifications"));

    const clearAllBtn = screen.getByTitle("Clear all notifications");
    fireEvent.click(clearAllBtn);

    expect(screen.getByText("No notifications")).toBeDefined();
  });

  it("renders 'View all notifications' footer button", () => {
    renderPanel();
    fireEvent.click(screen.getByTitle("Notifications"));

    const viewAllBtn = screen.getByText(/View all notifications/i);
    expect(viewAllBtn).toBeDefined();
  });

  it("styles upcoming drives in green and expired drives in red and filters them", () => {
    renderPanel();
    fireEvent.click(screen.getByTitle("Notifications"));

    const upcomingCard = screen.getByText(/Upcoming Drive: Zephyr Systems/i).closest(".notif-item");
    const expiredCard = screen.getByText(/Expired Drive: Cobaltway Solutions/i).closest(".notif-item");

    expect(upcomingCard?.className).toContain("notif-tone-upcoming");
    expect(expiredCard?.className).toContain("notif-tone-expired");

    fireEvent.click(screen.getByRole("button", { name: /Expired \(/i }));
    expect(screen.queryByText(/Upcoming Drive: Zephyr Systems/i)).toBeNull();
    expect(screen.getByText(/Expired Drive: Cobaltway Solutions/i)).toBeDefined();
  });
});

describe("Notifications Page", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const renderPage = () =>
    render(
      <MemoryRouter initialEntries={["/notifications"]}>
        <Notifications />
      </MemoryRouter>
    );

  it("renders the notifications page with heading and stats", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Notifications" })).toBeDefined();
    expect(screen.getByText(/Manage your career updates/i)).toBeDefined();
  });

  it("displays seed notifications with action links", () => {
    renderPage();
    expect(screen.getByText("Welcome to CareerInfinity!")).toBeDefined();
    expect(screen.getByText("Complete Profile")).toBeDefined();
  });

  it("supports filtering by Unread and Read tabs", () => {
    renderPage();
    const unreadTab = screen.getByRole("button", { name: /^Unread/i });
    fireEvent.click(unreadTab);
    expect(screen.getByText("Welcome to CareerInfinity!")).toBeDefined();

    const readTab = screen.getByRole("button", { name: /^Read/i });
    fireEvent.click(readTab);
    expect(screen.getByText("New assessment available")).toBeDefined();
  });

  it("can add a test notification", () => {
    renderPage();
    const testAlertBtn = screen.getByTitle("Create a sample notification to test");
    fireEvent.click(testAlertBtn);

    const cards = screen.getAllByRole("heading", { level: 3 });
    expect(cards.length).toBeGreaterThan(8);
  });

  it("highlights upcoming drives in green and expired drives in red and supports type filtering", () => {
    renderPage();

    const upcomingCard = screen.getByText(/Upcoming Drive: Zephyr Systems/i).closest(".notif-card");
    const expiredCard = screen.getByText(/Expired Drive: Cobaltway Solutions/i).closest(".notif-card");

    expect(upcomingCard?.className).toContain("notif-card-tone-upcoming");
    expect(expiredCard?.className).toContain("notif-card-tone-expired");

    fireEvent.click(screen.getByRole("button", { name: /Upcoming Drives/i }));
    expect(screen.getByText(/Upcoming Drive: Zephyr Systems/i)).toBeDefined();
    expect(screen.queryByText(/Expired Drive: Cobaltway Solutions/i)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^Expired$/i }));
    expect(screen.getByText(/Expired Drive: Cobaltway Solutions/i)).toBeDefined();
    expect(screen.queryByText(/Upcoming Drive: Zephyr Systems/i)).toBeNull();
  });
});
