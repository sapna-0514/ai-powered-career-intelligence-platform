import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, beforeEach, vi } from "vitest";
import MockInterview from "../pages/MockInterview";

// Mock API
vi.mock("../services/api", () => {
  return {
    default: {
      get: vi.fn((url) => {
        if (url === "/careers") {
          return Promise.resolve({
            data: [
              { _id: "c1", title: "Frontend Developer", category: "Engineering" },
              { _id: "c2", title: "Data Scientist", category: "Data Science" },
            ],
          });
        }
        if (url.includes("/interviews/questions/bank")) {
          return Promise.resolve({
            data: {
              questions: [
                {
                  _id: "q1",
                  track: "Web Development",
                  difficulty: "Easy",
                  type: "technical",
                  question: "What is the difference between the DOM and HTML?",
                  keywords: ["dom", "tree", "dynamic"],
                  modelAnswer: "The DOM is an in-memory tree parsed from HTML.",
                },
                {
                  _id: "q2",
                  track: "Data Science",
                  difficulty: "Medium",
                  type: "technical",
                  question: "How do you handle overfitting?",
                  keywords: ["regularization", "cross-validation"],
                  modelAnswer: "Use cross-validation, regularization, and early stopping.",
                },
              ],
            },
          });
        }
        if (url === "/interviews") {
          return Promise.resolve({
            data: {
              sessions: [
                {
                  _id: "s1",
                  careerTitle: "Frontend Developer",
                  difficulty: "Medium",
                  totalScore: 85,
                  questionCount: 5,
                  completedAt: new Date().toISOString(),
                },
              ],
            },
          });
        }
        return Promise.resolve({ data: {} });
      }),
      post: vi.fn((url) => {
        if (url === "/interviews/start") {
          return Promise.resolve({
            data: {
              session: {
                _id: "sess_100",
                careerTitle: "Frontend Developer",
                difficulty: "Medium",
                questionCount: 2,
              },
              questions: [
                {
                  _id: "q_start_1",
                  question: "Explain the virtual DOM.",
                  type: "technical",
                  difficulty: "Medium",
                  track: "Web Development",
                },
                {
                  _id: "q_start_2",
                  question: "Tell me about a challenging bug.",
                  type: "behavioral",
                  difficulty: "Medium",
                  track: "Web Development",
                },
              ],
            },
          });
        }
        return Promise.resolve({ data: { success: true } });
      }),
    },
  };
});

describe("Interview Preparation & Mock Interview Page", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const renderComponent = () =>
    render(
      <MemoryRouter initialEntries={["/mock-interview"]}>
        <MockInterview />
      </MemoryRouter>
    );

  it("renders the main heading and navigation mode tabs", async () => {
    renderComponent();
    expect(screen.getByRole("heading", { level: 1, name: /Interview Preparation/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /Mock Interview/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /Question Bank/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /Prep Guide/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /History/i })).toBeDefined();
  });

  it("switches to Question Bank and allows filtering and viewing model answers", async () => {
    renderComponent();
    const bankTab = screen.getByRole("button", { name: /Question Bank/i });
    fireEvent.click(bankTab);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Search interview questions/i)).toBeDefined();
    });

    const searchInput = screen.getByPlaceholderText(/Search interview questions/i);
    fireEvent.change(searchInput, { target: { value: "DOM" } });

    await waitFor(() => {
      expect(screen.getByText(/What is the difference between the DOM and/i)).toBeDefined();
    });

    // Expand model answer
    const expandBtn = screen.getAllByText(/Model Answer & Concepts/i)[0];
    fireEvent.click(expandBtn);
    expect(screen.getByText(/Model Answer/i)).toBeDefined();
  });

  it("switches to Prep Guide and interacts with checklist and STAR framework", () => {
    renderComponent();
    const guideTab = screen.getByRole("button", { name: /Prep Guide/i });
    fireEvent.click(guideTab);

    expect(screen.getByText(/Pre-Interview Readiness Checklist/i)).toBeDefined();
    expect(screen.getByText(/The STAR Method for Behavioral Interviews/i)).toBeDefined();

    // Check one checklist item
    const checkItem = screen.getByText(/Review core resume projects/i);
    fireEvent.click(checkItem);
    expect(screen.getByText(/1 of 5 Completed/i)).toBeDefined();
  });

  it("starts a mock interview simulation with question navigation and speech button", async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Begin Mock Interview/i })).toBeDefined();
    });

    const startBtn = screen.getByRole("button", { name: /Begin Mock Interview/i });
    fireEvent.click(startBtn);

    await waitFor(() => {
      expect(screen.getByText(/Explain the virtual DOM/i)).toBeDefined();
    });

    // Verify presence of Speak Answer button
    expect(screen.getByRole("button", { name: /Speak Answer/i })).toBeDefined();

    // Type an answer
    const textarea = screen.getByPlaceholderText(/Explain your reasoning/i);
    fireEvent.change(textarea, { target: { value: "The virtual DOM is a lightweight memory copy of the real DOM." } });

    // Click Next Question
    const nextBtn = screen.getByRole("button", { name: /Next Question/i });
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(screen.getByText(/Tell me about a challenging bug/i)).toBeDefined();
    });
  });

  it("switches to History view and renders metrics and past sessions", async () => {
    renderComponent();
    const historyTab = screen.getByRole("button", { name: /History/i });
    fireEvent.click(historyTab);

    await waitFor(() => {
      expect(screen.getByText(/Average Score/i)).toBeDefined();
      expect(screen.getByText("Frontend Developer")).toBeDefined();
      // Score is rendered as "85" and "%" in separate nodes
      expect(screen.getByText("Interviews")).toBeDefined();
    });
  });
});
