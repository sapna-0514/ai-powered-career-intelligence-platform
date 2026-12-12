import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  Clock,
  Code2,
  Cpu,
  RotateCcw,
  Users,
} from "lucide-react";
import quizData from "../../data/interviewQuizData";
import { average, scoreQuestion } from "./quizScoring";

const DOMAINS = [
  { key: "technical", title: "Technical Interview", desc: "Python, OOP & Architecture", icon: Cpu },
  { key: "hr", title: "HR Interview", desc: "Behavioral & Situational", icon: Users },
  { key: "aptitude", title: "Aptitude Test", desc: "Logical Reasoning & Math", icon: Calculator },
  { key: "coding", title: "Coding Interview", desc: "Data Structures & Algorithms", icon: Code2 },
];

const LEVELS = {
  Easy: ["Easy", "Fundamental"],
  Medium: ["Intermediate"],
  Hard: ["Advanced"],
  Mixed: null,
};

const COUNTS = [5, 10, 15, 20];
const SECONDS_PER_QUESTION = 90;
const HISTORY_KEY = "ci_interview_quiz_history";

const TYPE_LABELS = {
  mcq: "Multiple Choice",
  fillup: "Fill in the Blank",
  problem: "Problem Solving",
  subjective: "Conceptual",
};

const card = "rounded-2xl border border-white/10 bg-slate-900/60 p-5";
const primary =
  "inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500";
const secondary =
  "inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 disabled:opacity-40";
const pill = (active) =>
  `rounded-lg px-3 py-1.5 text-xs font-medium transition ${
    active
      ? "bg-indigo-600 text-white"
      : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
  }`;

const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const questionPool = (domain, level) =>
  quizData[domain].filter((q) => !LEVELS[level] || LEVELS[level].includes(q.difficulty));

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

const loadHistory = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

export default function PracticeQuiz() {
  const [screen, setScreen] = useState("setup"); // setup | quiz | review | result
  const [domain, setDomain] = useState("technical");
  const [level, setLevel] = useState("Mixed");
  const [count, setCount] = useState(20);
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [results, setResults] = useState([]);
  const [history, setHistory] = useState(loadHistory);

  const domainTitle = DOMAINS.find((d) => d.key === domain).title;
  const available = questionPool(domain, level).length;
  const sessionSize = Math.min(count, available);
  const inSession = screen === "quiz" || screen === "review";

  const start = () => {
    const picked = shuffle(questionPool(domain, level)).slice(0, count);
    setQuestions(picked);
    setAnswers({});
    setIndex(0);
    setSecondsLeft(picked.length * SECONDS_PER_QUESTION);
    setScreen("quiz");
  };

  const submit = () => {
    const scored = questions.map((q, i) => scoreQuestion(q, answers[i]));
    const entry = {
      date: new Date().toISOString(),
      domain,
      score: average(scored.map((r) => r.score)),
    };
    const nextHistory = [...history, entry].slice(-50);
    setResults(scored);
    setHistory(nextHistory);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
    } catch {
      // history is optional
    }
    setScreen("result");
  };

  useEffect(() => {
    if (!inSession) return undefined;
    if (secondsLeft <= 0) {
      submit();
      return undefined;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [inSession, secondsLeft]);

  const answeredCount = questions.filter((q, i) => scoreQuestion(q, answers[i]).answered).length;

  if (screen === "setup") {
    const byDomain = DOMAINS.map((d) => {
      const scores = history.filter((h) => h.domain === d.key).map((h) => h.score);
      return { title: d.title.split(" ")[0], tried: scores.length > 0, score: average(scores) };
    })
      .filter((d) => d.tried)
      .sort((a, b) => b.score - a.score);

    const tiles = [
      ["Interviews Taken", history.length],
      ["Avg Score", history.length ? `${average(history.map((h) => h.score))}%` : "—"],
      ["Top Skill", byDomain[0]?.title || "—"],
      ["Improve", byDomain.length > 1 ? byDomain[byDomain.length - 1].title : "—"],
    ];

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {tiles.map(([label, value]) => (
            <div key={label} className={card}>
              <div className="text-xl font-bold text-white">{value}</div>
              <div className="text-xs text-slate-400">{label}</div>
            </div>
          ))}
        </div>

        <div className={`${card} space-y-5`}>
          <h3 className="text-lg font-bold text-white">Start a New Interview</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DOMAINS.map(({ key, title, desc, icon: Icon }) => (
              <button
                key={key}
                type="button"
                aria-pressed={domain === key}
                onClick={() => setDomain(key)}
                className={`rounded-xl border p-4 text-center transition ${
                  domain === key
                    ? "border-indigo-400 bg-indigo-500/15"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
                }`}
              >
                <Icon className="mx-auto mb-2 h-6 w-6 text-indigo-400" />
                <div className="text-sm font-semibold text-white">{title}</div>
                <div className="text-xs text-slate-400">{desc}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="w-24 text-xs font-semibold uppercase text-slate-400">Difficulty</span>
            {Object.keys(LEVELS).map((name) => (
              <button key={name} type="button" onClick={() => setLevel(name)} className={pill(level === name)}>
                {name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="w-24 text-xs font-semibold uppercase text-slate-400">Questions</span>
            {COUNTS.map((n) => (
              <button key={n} type="button" onClick={() => setCount(n)} className={pill(count === n)}>
                {n}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <span className="text-xs text-slate-400">
              {sessionSize} questions · {formatTime(sessionSize * SECONDS_PER_QUESTION)} time limit
              {sessionSize < count && ` (only ${available} ${level} questions available)`}
            </span>
            <button type="button" onClick={start} disabled={!available} className={primary}>
              Start Quiz <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const timer = (
    <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/15 px-4 py-1.5 text-sm font-bold text-purple-300">
      <Clock className="h-4 w-4" />
      {formatTime(secondsLeft)}
    </span>
  );

  if (screen === "quiz") {
    const q = questions[index];
    const value = answers[index] ?? (q.type === "problem" ? q.starterCode : "");
    const setValue = (next) => setAnswers((prev) => ({ ...prev, [index]: next }));
    const field =
      "w-full rounded-xl border border-white/10 bg-slate-900 p-4 text-sm text-slate-100 outline-none focus:border-indigo-400";

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => setScreen("setup")} className={secondary}>
            <ArrowLeft className="h-4 w-4" /> Quit
          </button>
          <span className="text-sm font-semibold text-white">{domainTitle}</span>
          {timer}
        </div>

        <div className="flex flex-wrap gap-2">
          {questions.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Go to question ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-9 w-9 rounded-lg border text-xs font-bold ${
                i === index
                  ? "border-indigo-400 bg-indigo-500/20 text-indigo-200"
                  : scoreQuestion(item, answers[i]).answered
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                    : "border-white/15 bg-white/5 text-slate-400"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <div className={`${card} space-y-4`}>
          <div className="flex justify-between text-xs text-slate-400">
            <span>
              Question {index + 1} of {questions.length}
            </span>
            <span>
              {TYPE_LABELS[q.type || "subjective"]} · {q.difficulty}
            </span>
          </div>

          <h3 className="text-lg font-semibold text-white">{q.question}</h3>
          {q.hint && <p className="text-xs text-amber-300">Hint: {q.hint}</p>}

          {q.type === "mcq" && (
            <div className="space-y-2">
              {q.options.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={value === option}
                  onClick={() => setValue(option)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left text-sm ${
                    value === option
                      ? "border-indigo-400 bg-indigo-500/20 text-white"
                      : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {option}
                  {value === option && <Check className="h-4 w-4 shrink-0" />}
                </button>
              ))}
            </div>
          )}

          {q.type === "fillup" && (
            <input
              key={q.id}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={q.blankPlaceholder || "Type the missing term..."}
              className={field}
            />
          )}

          {q.type === "problem" && (
            <>
              {(q.sampleInput || q.sampleOutput) && (
                <div className="space-y-1 rounded-xl border border-purple-500/25 bg-purple-500/10 p-3 font-mono text-xs text-slate-300">
                  {q.sampleInput && <div>Input: {q.sampleInput}</div>}
                  {q.sampleOutput && <div>Output: {q.sampleOutput}</div>}
                  {q.constraints && <div>Target: {q.constraints}</div>}
                </div>
              )}
              <textarea
                key={q.id}
                rows={9}
                spellCheck={false}
                aria-label="Your code"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className={`${field} font-mono`}
              />
            </>
          )}

          {(!q.type || q.type === "subjective") && (
            <textarea
              key={q.id}
              rows={6}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Type your explanation here..."
              className={field}
            />
          )}

          <div className="flex justify-between gap-3">
            <button type="button" onClick={() => setIndex(index - 1)} disabled={index === 0} className={secondary}>
              <ArrowLeft className="h-4 w-4" /> Previous
            </button>
            {index < questions.length - 1 ? (
              <button type="button" onClick={() => setIndex(index + 1)} className={primary}>
                Next <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" onClick={() => setScreen("review")} className={primary}>
                Review & Submit <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (screen === "review") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => setScreen("quiz")} className={secondary}>
            <ArrowLeft className="h-4 w-4" /> Back to Questions
          </button>
          {timer}
        </div>

        <div className={`${card} space-y-3`}>
          <h3 className="text-lg font-bold text-white">Ready to submit?</h3>
          <p className="text-sm text-slate-400">
            {answeredCount} of {questions.length} answered
          </p>
          {questions.map((q, i) => {
            const done = scoreQuestion(q, answers[i]).answered;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setIndex(i);
                  setScreen("quiz");
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3 text-left text-sm text-slate-300 hover:bg-white/10"
              >
                <span>
                  Q{i + 1}. {q.question}
                </span>
                <span className={`shrink-0 text-xs font-semibold ${done ? "text-emerald-400" : "text-amber-400"}`}>
                  {done ? "Answered" : "Not answered"}
                </span>
              </button>
            );
          })}
          <button type="button" onClick={submit} className={primary}>
            Confirm & Submit
          </button>
        </div>
      </div>
    );
  }

  const overall = average(results.map((r) => r.score));
  const breakdown = Object.entries(TYPE_LABELS)
    .map(([type, label]) => {
      const scores = results
        .filter((_, i) => (questions[i].type || "subjective") === type)
        .map((r) => r.score);
      return { label, total: scores.length, score: average(scores) };
    })
    .filter((b) => b.total);
  const strong = questions.filter((_, i) => results[i].score >= 70);
  const weak = questions.filter((_, i) => results[i].score < 70);

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold text-white">Evaluation Results — {domainTitle}</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`${card} flex flex-col items-center justify-center`}>
          <div className="text-5xl font-extrabold text-white">{overall}%</div>
          <div className="text-sm text-slate-400">Overall Score</div>
        </div>
        <div className={`${card} space-y-3`}>
          {breakdown.map((b) => (
            <div key={b.label}>
              <div className="flex justify-between text-xs text-slate-300">
                <span>
                  {b.label} ({b.total})
                </span>
                <span>{b.score}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full bg-indigo-500" style={{ width: `${b.score}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          ["Strengths", strong, "text-emerald-300", "No strong answers yet."],
          ["Areas to Improve", weak, "text-rose-300", "Nothing major to improve."],
        ].map(([title, list, color, empty]) => (
          <div key={title} className={card}>
            <h4 className={`mb-2 text-sm font-bold ${color}`}>{title}</h4>
            <ul className="space-y-1 text-sm text-slate-300">
              {list.slice(0, 4).map((q) => (
                <li key={q.id}>• {q.title || q.question}</li>
              ))}
              {!list.length && <li>{empty}</li>}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={start} className={primary}>
          <RotateCcw className="h-4 w-4" /> Try Again
        </button>
        <button type="button" onClick={() => setScreen("setup")} className={secondary}>
          New Interview
        </button>
      </div>

      {questions.map((q, i) => (
        <div key={q.id} className={`${card} space-y-2`}>
          <div className="flex justify-between gap-3">
            <h4 className="text-sm font-semibold text-white">
              Q{i + 1}. {q.question}
            </h4>
            <span className="shrink-0 text-sm font-bold text-indigo-300">{results[i].score}%</span>
          </div>
          <p className="whitespace-pre-wrap text-xs text-slate-400">
            Your answer: {results[i].answered ? answers[i] : "Not answered"}
          </p>
          {q.correctAnswer && <p className="text-xs text-emerald-300">Correct answer: {q.correctAnswer}</p>}
          <p className="text-sm text-slate-300">{q.modelAnswer}</p>
          {results[i].missed.length > 0 && (
            <p className="text-xs text-amber-300">Could also mention: {results[i].missed.join(", ")}</p>
          )}
        </div>
      ))}
    </div>
  );
}
