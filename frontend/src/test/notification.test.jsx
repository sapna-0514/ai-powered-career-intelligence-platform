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
    expect(cards.length).toBeGreaterThan(5);
  });
});
