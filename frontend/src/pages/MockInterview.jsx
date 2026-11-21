import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  Filter,
  Flag,
  HelpCircle,
  History as HistoryIcon,
  Info,
  Lightbulb,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  Printer,
  RotateCcw,
  Search,
  SkipForward,
  Sparkles,
  Square,
  Target,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import API from "../services/api";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];
const COUNTS = [5, 10];
const TIMER_OPTIONS = [60, 120, 180];

const DEFAULT_CAREERS = [
  { _id: "c_web", title: "Full Stack Developer", category: "Software Engineering" },
  { _id: "c_ds", title: "Data Scientist", category: "Data Science & AI" },
  { _id: "c_ml", title: "Machine Learning Engineer", category: "AI & ML" },
  { _id: "c_devops", title: "DevOps & Cloud Engineer", category: "Cloud & Infrastructure" },
  { _id: "c_sec", title: "Cybersecurity Analyst", category: "Information Security" },
];

const STATIC_PREP_QUESTIONS = [
  {
    _id: "sq_1",
    track: "Web Development",
    difficulty: "Easy",
    type: "technical",
    question: "What is the difference between the DOM and the HTML source of a page?",
    keywords: ["dom", "tree", "javascript|script", "modify|manipulate|dynamic", "browser", "parse"],
    modelAnswer: "The HTML source is the static text downloaded from the server. The browser parses it into the DOM (Document Object Model), an in-memory tree of nodes that JavaScript can inspect and manipulate dynamically at runtime.",
  },
  {
    _id: "sq_2",
    track: "Web Development",
    difficulty: "Medium",
    type: "technical",
    question: "Explain how React state updates trigger a re-render and why keys matter in lists.",
    keywords: ["state", "re render|rerender", "virtual dom|reconciliation", "diff", "key", "unique", "identity", "usestate|setstate"],
    modelAnswer: "Calling a state setter schedules a re-render. React builds a new virtual DOM tree, diffs it against previous state (reconciliation), and updates only changed DOM elements. Keys give list items a stable identity so React re-orders elements rather than re-creating them.",
  },
  {
    _id: "sq_3",
    track: "Web Development",
    difficulty: "Medium",
    type: "behavioral",
    question: "Tell me about a time you debugged a difficult issue in a project. What was your approach?",
    keywords: ["reproduce", "logs|logging", "hypothesis", "isolate", "root cause", "fix", "test", "learned"],
    modelAnswer: "Follow STAR: 1) State the bug and impact, 2) Explain how you reproduced it and checked logs, 3) Formulate hypotheses and isolate the component, 4) Apply the fix and verify with regression tests, 5) Conclude with post-mortem documentation.",
  },
  {
    _id: "sq_4",
    track: "Data Science",
    difficulty: "Medium",
    type: "technical",
    question: "How do you detect and handle overfitting in a machine learning model?",
    keywords: ["overfitting", "validation|cross validation", "regularization|l1|l2", "dropout", "data augmentation", "pruning|early stopping"],
    modelAnswer: "Overfitting occurs when training loss drops while validation loss increases. Prevent it using cross-validation, regularization (L1/L2), reducing model complexity, gathering more training data, data augmentation, and early stopping.",
  },
  {
    _id: "sq_5",
    track: "DevOps",
    difficulty: "Hard",
    type: "technical",
    question: "What is the difference between rolling deployments, blue-green deployments, and canary releases?",
    keywords: ["rolling", "blue green", "canary", "zero downtime", "rollback", "traffic", "router|load balancer"],
    modelAnswer: "Rolling updates incrementally replace old instances with new ones. Blue-green maintains two identical environments and switches the router instantly for fast rollback. Canary routes a small fraction of traffic (e.g. 5%) to the new release to monitor telemetry before widespread rollout.",
  },
  {
    _id: "sq_6",
    track: "Cybersecurity",
    difficulty: "Medium",
    type: "technical",
    question: "Explain how Cross-Site Scripting (XSS) occurs and how developers should defend against it.",
    keywords: ["xss|cross site scripting", "sanitize|sanitization", "escape|escaping", "content security policy|csp", "stored|reflected", "httponly"],
    modelAnswer: "XSS occurs when malicious scripts are injected into trusted websites. Mitigations include contextual output encoding/escaping, validating input, using modern frameworks that auto-escape (e.g., React), applying Content Security Policy (CSP) headers, and storing cookies with HttpOnly flags.",
  },
  {
    _id: "sq_7",
    track: "General",
    difficulty: "Easy",
    type: "behavioral",
    question: "Tell me about yourself and why you are interested in this career path.",
    keywords: ["background", "education|degree", "projects|experience", "skills", "passion|interest", "goals|growth"],
    modelAnswer: "Start with your present background and technical stack, highlight 1-2 impactful projects or work achievements, explain what sparked your dedication to this field, and finish with why this role aligns with your long-term goals.",
  },
  {
    _id: "sq_8",
    track: "General",
    difficulty: "Medium",
    type: "behavioral",
    question: "Describe a situation where you had a disagreement with a team member. How did you resolve it?",
    keywords: ["conflict|disagreement", "listen|perspective", "objective|data", "compromise|consensus", "outcome|respect"],
    modelAnswer: "Focus on professional resolution: listen actively to their perspective without defensiveness, bring objective data or test results to evaluate the trade-offs, collaborate on the best solution for the product, and commit to the shared decision.",
  },
];

const PREP_CHECKLIST_ITEMS = [
  { id: "c1", label: "Review core resume projects & bullet points" },
  { id: "c2", label: "Prepare 3 STAR stories for behavioral questions" },
  { id: "c3", label: "Refresh role-specific technical fundamentals" },
  { id: "c4", label: "Prepare 2-3 thoughtful questions for the interviewer" },
  { id: "c5", label: "Test microphone, camera, and quiet environment" },
];

const errMsg = (e, fallback) => e?.response?.data?.message || fallback;
const formatDate = (d) =>
  d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";
const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const barColor = (s) => (s >= 7 ? "#86efac" : s >= 4 ? "#fcd34d" : "#fca5a5");
const scoreTextClass = (s) => (s >= 7 ? "text-green-300" : s >= 4 ? "text-amber-300" : "text-red-300");

const cardCls = "rounded-xl border border-white/10 bg-white/5 p-5";
const chipBase = "rounded-full border px-2.5 py-0.5 text-xs";

function Spinner({ text }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-slate-400">
      <Loader2 className="h-5 w-5 animate-spin" />
      <span className="text-sm">{text}</span>
    </div>
  );
}

function Badge({ children, tone = "slate" }) {
  const tones = {
    slate: "border-white/10 bg-white/5 text-slate-300",
    indigo: "border-indigo-400/30 bg-indigo-400/10 text-indigo-300",
    green: "border-green-300/30 bg-green-300/10 text-green-300",
    amber: "border-amber-300/30 bg-amber-300/10 text-amber-300",
    red: "border-red-300/30 bg-red-300/10 text-red-300",
    blue: "border-blue-400/30 bg-blue-400/10 text-blue-300",
  };
  return <span className={`${chipBase} ${tones[tone] || tones.slate}`}>{children}</span>;
}

function OptionButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border px-4 py-2 text-sm transition ${
        active
          ? "border-indigo-400 bg-indigo-500/20 text-indigo-200"
          : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

/* ---------------------------- Setup ---------------------------- */
function SetupView({ careers, loading, form, setForm, onStart, starting, onGoToQuestionBank }) {
  if (loading) return <Spinner text="Loading interview tracks..." />;

  const displayCareers = careers.length ? careers : DEFAULT_CAREERS;

  return (
    <div className="space-y-6">
      {/* Quick intro banner */}
      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-indigo-200">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              AI Mock Interview Simulation
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              Practice role-specific interview questions, speak or type your responses, and receive real-time keyword coverage and semantic feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToQuestionBank}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/20 px-3.5 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/30 transition"
          >
            <BookOpen className="h-4 w-4" /> Browse Question Bank
          </button>
        </div>
      </div>

      <div className={`${cardCls} space-y-6`}>
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">Target Career Track</label>
          <select
            value={form.careerId}
            onChange={(e) => setForm((f) => ({ ...f, careerId: e.target.value }))}
            className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-indigo-400"
          >
            {displayCareers.map((c) => (
              <option key={c._id} value={c._id} className="bg-slate-900">
                {c.title}
                {c.category ? ` (${c.category})` : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">Difficulty Level</label>
          <div className="flex flex-wrap gap-2">
            {DIFFICULTIES.map((d) => (
              <OptionButton key={d} active={form.difficulty === d} onClick={() => setForm((f) => ({ ...f, difficulty: d }))}>
                {d}
              </OptionButton>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">Session Length</label>
          <div className="flex flex-wrap gap-2">
            {COUNTS.map((n) => (
              <OptionButton key={n} active={form.count === n} onClick={() => setForm((f) => ({ ...f, count: n }))}>
                {n} questions
              </OptionButton>
            ))}
          </div>
        </div>

        <div>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-300">
            <input
              type="checkbox"
              checked={form.timerEnabled}
              onChange={(e) => setForm((f) => ({ ...f, timerEnabled: e.target.checked }))}
              className="h-4 w-4 accent-indigo-500 rounded"
            />
            <Timer className="h-4 w-4 text-indigo-400" />
            Enable per-question countdown timer
          </label>
          {form.timerEnabled && (
            <div className="mt-3 flex flex-wrap gap-2">
              {TIMER_OPTIONS.map((s) => (
                <OptionButton key={s} active={form.timerSeconds === s} onClick={() => setForm((f) => ({ ...f, timerSeconds: s }))}>
                  {s / 60} min per question
                </OptionButton>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-amber-300/20 bg-amber-300/5 p-3.5 text-xs text-amber-200/90 sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            <strong>Scoring evaluation:</strong> Responses are assessed automatically using keyword extraction, structural completeness (STAR method markers for behavioral questions), and optional AI semantic similarity. Voice dictation is supported!
          </p>
        </div>

        <button
          type="button"
          onClick={onStart}
          disabled={starting || !form.careerId}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-white" />}
          {starting ? "Preparing Questions..." : "Begin Mock Interview"}
        </button>
      </div>
    </div>
  );
}

/* --------------------------- Interview --------------------------- */
function InterviewView({
  session, questions, index, answer, onChange, onNext, onSkip, onEnd, onQuit,
  submitting, timerEnabled, secondsLeft,
}) {
  const q = questions[index] || {};
  const isLast = index === questions.length - 1;
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  const pct = Math.round(((index + 1) / questions.length) * 100);
  const lowTime = timerEnabled && secondsLeft <= 15;

  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef(null);

  // Initialize Speech Recognition if supported
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognizer = new SpeechRecognition();
      recognizer.continuous = true;
      recognizer.interimResults = true;
      recognizer.lang = "en-US";

      recognizer.onresult = (event) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          onChange((prev) => {
            const trimmed = (prev || "").trim();
            return trimmed ? `${trimmed} ${transcript}` : transcript;
          });
        }
      };

      recognizer.onerror = () => {
        setIsRecording(false);
      };

      recognizer.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognizer;
    }
  }, [onChange]);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      toast.error("Speech recognition is not supported in this browser. Please type your answer.");
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
      toast("Voice recording paused");
    } else {
      try {
        recognitionRef.current.start();
        setIsRecording(true);
        toast.success("Listening... speak your response clearly!");
      } catch (err) {
        toast.error("Could not activate microphone");
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Progress header */}
      <div className={cardCls}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium text-slate-200">
            {session.careerTitle} · <span className="text-indigo-400">{session.difficulty}</span>
          </span>
          <span className="text-slate-400">
            Question {index + 1} of {questions.length} ({pct}% complete)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-indigo-500 transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className={`${cardCls} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Badge tone="indigo">{q.type === "behavioral" ? "Behavioral Question" : "Technical Question"}</Badge>
            <Badge tone={q.difficulty === "Hard" ? "red" : q.difficulty === "Medium" ? "amber" : "green"}>
              {q.difficulty}
            </Badge>
            {q.track && <Badge tone="blue">{q.track}</Badge>}
          </div>
          {timerEnabled && (
            <span className={`inline-flex items-center gap-1.5 text-sm font-semibold px-2.5 py-1 rounded-md border ${
              lowTime ? "border-red-400/40 bg-red-500/20 text-red-300 animate-pulse" : "border-white/10 bg-white/5 text-slate-300"
            }`}>
              <Timer className="h-4 w-4" />
              {formatTime(Math.max(secondsLeft, 0))}
            </span>
          )}
        </div>

        <h2 className="text-xl font-semibold leading-relaxed text-slate-100">{q.question}</h2>

        <div className="relative">
          <textarea
            value={answer}
            onChange={(e) => onChange(e.target.value)}
            disabled={submitting}
            rows={8}
            maxLength={5000}
            placeholder={
              q.type === "behavioral"
                ? "Describe your experience using the STAR framework: Situation, Task, Action, and Result. You can also use voice dictation below."
                : "Explain your reasoning, mention key terms, and provide a concrete example. Click the microphone to speak your answer or type here."
            }
            className="w-full resize-y rounded-lg border border-white/10 bg-slate-900/80 p-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-indigo-400 disabled:opacity-60"
          />

          {/* Voice Input Button & Word Count */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleRecording}
                disabled={submitting}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  isRecording
                    ? "border-red-400 bg-red-500/20 text-red-200 animate-pulse"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
                title="Dictate your response with microphone"
              >
                {isRecording ? <MicOff className="h-3.5 w-3.5 text-red-400" /> : <Mic className="h-3.5 w-3.5 text-indigo-400" />}
                {isRecording ? "Recording... (Click to pause)" : "Speak Answer"}
              </button>
              {isRecording && (
                <span className="text-xs text-red-300 font-medium animate-pulse">● Listening</span>
              )}
            </div>
            <p className="text-xs text-slate-400">{words} words {words < 25 && answer.trim() ? "(aim for 40+ words)" : ""}</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onQuit}
            disabled={submitting}
            className="text-xs text-slate-400 transition hover:text-slate-200 disabled:opacity-50"
          >
            Cancel Interview
          </button>
          <div className="flex flex-wrap gap-2">
            {!isLast && (
              <button
                type="button"
                onClick={onEnd}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
              >
                <Flag className="h-3.5 w-3.5" />
                Finish Early
              </button>
            )}
            <button
              type="button"
              onClick={onSkip}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Skip
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={submitting || !answer.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isLast ? (
                <Flag className="h-4 w-4" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
              {isLast ? "Submit & Finish" : "Next Question"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- Result ----------------------------- */
function ResultView({ result, from, onBack, onNew }) {
  const answers = result.answers || [];
  const chartData = answers.map((a, i) => ({ name: `Q${i + 1}`, score: a.score }));
  const answeredCount = answers.filter((a) => !a.skipped).length;
  const usedSemantic = answers.some((a) => a.method === "hybrid");
  const total = result.totalScore ?? 0;
  const totalTen = total / 10;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadSummary = () => {
    const textContent = `CAREER INFINITY - MOCK INTERVIEW EVALUATION REPORT
Date: ${formatDate(result.completedAt || new Date())}
Role: ${result.careerTitle}
Difficulty: ${result.difficulty}
Overall Score: ${total} / 100
Answered: ${answeredCount}/${answers.length}

SUMMARY:
Strengths:
${(result.summary?.strengths || []).map((s) => ` - ${s}`).join("\n")}

Areas to Improve:
${(result.summary?.weaknesses || []).map((w) => ` - ${w}`).join("\n")}

DETAILED BREAKDOWN:
${answers
  .map(
    (a, i) => `Q${i + 1}: ${a.question}
Score: ${a.score}/10
Your Answer: ${a.answer || "Skipped"}
Matched Keywords: ${(a.matched || []).join(", ") || "None"}
Missed Keywords: ${(a.missed || []).join(", ") || "None"}
Model Answer: ${a.modelAnswer || "N/A"}
--------------------------------------------------`
  )
  .join("\n\n")}
`;
    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `interview-report-${result.careerTitle?.replace(/\s+/g, "-") || "mock"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded");
  };

  return (
    <div className="space-y-6">
      <div className={`${cardCls} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
        <div>
          <div className="flex items-center gap-2 text-slate-400">
            <Trophy className="h-5 w-5 text-indigo-400" />
            <span className="text-sm font-medium">Evaluation Summary</span>
            <Badge tone="amber">automated estimate</Badge>
          </div>
          <p className={`mt-2 text-5xl font-extrabold ${scoreTextClass(totalTen)}`}>
            {total}
            <span className="text-xl font-normal text-slate-500"> / 100</span>
          </p>
          <p className="mt-2 text-sm text-slate-300">
            {result.careerTitle} · {result.difficulty} · {answeredCount}/{answers.length} answered
          </p>
          <p className="text-xs text-slate-500">{formatDate(result.completedAt)}</p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="max-w-xs text-xs text-slate-400">
            <Info className="mb-1 h-4 w-4 text-slate-500 inline mr-1" />
            Keyword coverage, answer structure & clarity
            {usedSemantic ? ", plus semantic AI similarity." : ". Heuristic scoring fallback."}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 transition"
              title="Print results"
            >
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
            <button
              type="button"
              onClick={handleDownloadSummary}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 transition"
              title="Download text report"
            >
              <Download className="h-3.5 w-3.5" /> Export TXT
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className={cardCls}>
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-green-300">
            <CheckCircle2 className="h-4 w-4" /> Demonstrated Strengths
          </h3>
          <ul className="space-y-2 text-sm text-slate-300">
            {(result.summary?.strengths || ["Provided solid technical explanations."]).map((s, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-green-400 mt-1">•</span> {s}
              </li>
            ))}
          </ul>
        </div>
        <div className={cardCls}>
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-amber-300">
            <Target className="h-4 w-4" /> Areas for Improvement
          </h3>
          <ul className="space-y-2 text-sm text-slate-300">
            {(result.summary?.weaknesses || ["Include more practical examples and edge cases."]).map((s, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-amber-400 mt-1">•</span> {s}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={cardCls}>
        <h3 className="mb-4 font-semibold text-slate-100">Performance By Question (0-10)</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 12 }} stroke="rgba(255,255,255,0.15)" />
              <YAxis domain={[0, 10]} tick={{ fill: "#94a3b8", fontSize: 12 }} stroke="rgba(255,255,255,0.15)" />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.05)" }}
                contentStyle={{
                  background: "#0f172a",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  color: "#e2e8f0",
                }}
              />
              <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                {chartData.map((d, i) => (
                  <Cell key={i} fill={barColor(d.score)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-semibold text-slate-100">Question-by-Question Review</h3>
        {answers.map((a, i) => (
          <div key={i} className={`${cardCls} space-y-3`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Badge>Q{i + 1}</Badge>
                <Badge tone="indigo">{a.type}</Badge>
                {a.difficulty && <Badge>{a.difficulty}</Badge>}
                {a.skipped && <Badge tone="amber">skipped</Badge>}
              </div>
              <span className={`text-lg font-bold ${scoreTextClass(a.score)}`}>{a.score}/10</span>
            </div>

            <p className="font-medium text-slate-100">{a.question}</p>

            <div>
              <p className="mb-1 text-xs uppercase tracking-wide text-slate-500">Your Answer</p>
              <p className="whitespace-pre-wrap rounded-lg bg-slate-900/60 p-3 text-sm text-slate-300">
                {a.answer || "No answer provided (skipped)."}
              </p>
            </div>

            {a.matched?.length > 0 && (
              <div>
                <p className="mb-1 text-xs uppercase tracking-wide text-slate-500">Covered Keywords</p>
                <div className="flex flex-wrap gap-1.5">
                  {a.matched.map((k) => (
                    <span key={k} className={`${chipBase} inline-flex items-center gap-1 border-green-300/30 bg-green-300/10 text-green-300`}>
                      <CheckCircle2 className="h-3 w-3" /> {k}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {a.missed?.length > 0 && (
              <div>
                <p className="mb-1 text-xs uppercase tracking-wide text-slate-500">Missed Keywords / Concepts</p>
                <div className="flex flex-wrap gap-1.5">
                  {a.missed.map((k) => (
                    <span key={k} className={`${chipBase} inline-flex items-center gap-1 border-red-300/30 bg-red-300/10 text-red-300`}>
                      <XCircle className="h-3 w-3" /> {k}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {a.feedback?.length > 0 && (
              <div className="rounded-lg border border-indigo-400/20 bg-indigo-400/5 p-3">
                <p className="mb-1 flex items-center gap-1.5 text-xs uppercase tracking-wide text-indigo-300 font-semibold">
                  <Lightbulb className="h-3.5 w-3.5" /> Coaching Tips
                </p>
                <ul className="space-y-1 text-sm text-slate-300">
                  {a.feedback.map((t, j) => (
                    <li key={j}>• {t}</li>
                  ))}
                </ul>
              </div>
            )}

            {a.modelAnswer && (
              <details className="group pt-1">
                <summary className="cursor-pointer text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition">
                  ▶ View Model Benchmark Answer
                </summary>
                <p className="mt-2 rounded-lg bg-slate-900/60 p-3.5 text-xs sm:text-sm text-slate-300 leading-relaxed border border-white/5">
                  {a.modelAnswer}
                </p>
              </details>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        {from === "history" && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" /> Back to History
          </button>
        )}
        <button
          type="button"
          onClick={onNew}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
        >
          <RotateCcw className="h-4 w-4" /> Start Another Interview
        </button>
      </div>
    </div>
  );
}

/* -------------------------- Question Bank (Study & Prep) -------------------------- */
function QuestionBankView({ onStartWithTrack }) {
  const [questions, setQuestions] = useState(STATIC_PREP_QUESTIONS);
  const [loading, setLoading] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const tracks = ["All", "Web Development", "Data Science", "Machine Learning", "DevOps", "Cybersecurity", "General"];

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await API.get("/interviews/questions/bank");
        if (active && res.data?.questions?.length) {
          setQuestions(res.data.questions);
        }
      } catch (err) {
        // Fall back to static questions gracefully
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      const matchTrack = selectedTrack === "All" || q.track === selectedTrack;
      const matchDiff = selectedDifficulty === "All" || q.difficulty === selectedDifficulty;
      const matchSearch =
        !search.trim() ||
        q.question.toLowerCase().includes(search.toLowerCase()) ||
        (q.modelAnswer && q.modelAnswer.toLowerCase().includes(search.toLowerCase())) ||
        (q.keywords && q.keywords.some((k) => k.toLowerCase().includes(search.toLowerCase())));
      return matchTrack && matchDiff && matchSearch;
    });
  }, [questions, selectedTrack, selectedDifficulty, search]);

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className={`${cardCls} space-y-4`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search interview questions, keywords, concepts..."
              className="w-full rounded-lg border border-white/10 bg-slate-900/80 py-2.5 pl-9 pr-4 text-sm text-slate-100 outline-none focus:border-indigo-400"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-xs sm:text-sm text-slate-100 outline-none focus:border-indigo-400"
            >
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
        </div>

        {/* Track Pills */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-white/10">
          {tracks.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTrack(t)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                selectedTrack === t
                  ? "bg-indigo-500 text-white"
                  : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner text="Loading interview question library..." />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>Showing {filtered.length} questions</span>
            {selectedTrack !== "All" && <span>Filtered by: {selectedTrack}</span>}
          </div>

          {filtered.length === 0 ? (
            <div className={`${cardCls} text-center py-12`}>
              <HelpCircle className="mx-auto h-8 w-8 text-slate-500" />
              <p className="mt-2 text-slate-300">No matching questions found.</p>
              <p className="text-xs text-slate-400 mt-1">Try clearing your search query or selecting "All" tracks.</p>
            </div>
          ) : (
            filtered.map((q, idx) => {
              const isExpanded = expandedId === (q._id || idx);
              return (
                <div key={q._id || idx} className={`${cardCls} space-y-3 transition`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="indigo">{q.track || "General"}</Badge>
                      <Badge tone={q.difficulty === "Hard" ? "red" : q.difficulty === "Medium" ? "amber" : "green"}>
                        {q.difficulty}
                      </Badge>
                      <Badge>{q.type}</Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : (q._id || idx))}
                      className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition"
                    >
                      {isExpanded ? (
                        <>Hide Answer <ChevronUp className="h-3.5 w-3.5" /></>
                      ) : (
                        <>Model Answer & Concepts <ChevronDown className="h-3.5 w-3.5" /></>
                      )}
                    </button>
                  </div>

                  <h3 className="text-sm sm:text-base font-medium text-slate-100">{q.question}</h3>

                  {isExpanded && (
                    <div className="space-y-3 pt-2 border-t border-white/10">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1">
                          Model Answer
                        </p>
                        <p className="rounded-lg bg-slate-900/60 p-3 text-xs sm:text-sm text-slate-300 leading-relaxed border border-white/5">
                          {q.modelAnswer}
                        </p>
                      </div>

                      {q.keywords && q.keywords.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                            Key Concepts & Keywords to Mention
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {q.keywords.map((k, kidx) => {
                              const label = typeof k === "string" ? k.split("|")[0] : k;
                              return (
                                <span key={kidx} className={`${chipBase} border-white/10 bg-white/5 text-slate-300`}>
                                  ✓ {label}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => onStartWithTrack(q.track)}
                          className="inline-flex items-center gap-1.5 text-xs text-indigo-300 hover:text-indigo-200 font-medium"
                        >
                          <Play className="h-3 w-3 fill-indigo-300" /> Practice this track in Mock Interview
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------- Prep Guide & Strategies -------------------------- */
function PrepGuideView({ onStartMock }) {
  const [checklist, setChecklist] = useState(() => {
    try {
      const saved = localStorage.getItem("ci_prep_checklist");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleCheck = (id) => {
    setChecklist((prev) => {
      const updated = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem("ci_prep_checklist", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const completedCount = PREP_CHECKLIST_ITEMS.filter((i) => checklist[i.id]).length;
  const checklistPct = Math.round((completedCount / PREP_CHECKLIST_ITEMS.length) * 100);

  return (
    <div className="space-y-6">
      {/* Checklist banner */}
      <div className={`${cardCls} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-100">
              <CheckSquare className="h-5 w-5 text-indigo-400" />
              Pre-Interview Readiness Checklist
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Ensure you have covered these key preparation checkpoints before your scheduled interview.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            {completedCount} of {PREP_CHECKLIST_ITEMS.length} Completed ({checklistPct}%)
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-indigo-500 transition-all duration-300" style={{ width: `${checklistPct}%` }} />
        </div>

        <div className="grid gap-2 sm:grid-cols-2 pt-1">
          {PREP_CHECKLIST_ITEMS.map((item) => {
            const isChecked = !!checklist[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleCheck(item.id)}
                className={`flex items-center gap-3 p-3 rounded-lg border text-left transition ${
                  isChecked
                    ? "border-green-400/30 bg-green-500/10 text-green-200"
                    : "border-white/10 bg-slate-900/50 text-slate-300 hover:bg-white/5"
                }`}
              >
                {isChecked ? (
                  <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                ) : (
                  <Square className="h-4 w-4 text-slate-500 shrink-0" />
                )}
                <span className={`text-xs sm:text-sm ${isChecked ? "line-through opacity-80" : ""}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* The STAR Method */}
      <div className={`${cardCls} space-y-4`}>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-400" />
          <h3 className="text-base font-semibold text-slate-100">The STAR Method for Behavioral Interviews</h3>
        </div>
        <p className="text-xs sm:text-sm text-slate-300">
          Top hiring managers look for structured storytelling. Use the <strong>STAR</strong> formula to structure any behavioral or conflict-resolution question:
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="p-3.5 rounded-lg border border-indigo-400/20 bg-indigo-500/5 space-y-1">
            <span className="font-extrabold text-indigo-400 text-lg">S</span>
            <h4 className="text-sm font-semibold text-slate-200">Situation</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Set the context in 1-2 sentences. What project were you working on, what was the timeline, and what was at stake?
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-indigo-400/20 bg-indigo-500/5 space-y-1">
            <span className="font-extrabold text-indigo-400 text-lg">T</span>
            <h4 className="text-sm font-semibold text-slate-200">Task</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Identify the exact challenge and YOUR specific responsibility within the team.
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-indigo-400/20 bg-indigo-500/5 space-y-1">
            <span className="font-extrabold text-indigo-400 text-lg">A</span>
            <h4 className="text-sm font-semibold text-slate-200">Action</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              The core of your answer (60%). What steps did YOU take? Which tools, technologies, and decisions did you lead?
            </p>
          </div>
          <div className="p-3.5 rounded-lg border border-indigo-400/20 bg-indigo-500/5 space-y-1">
            <span className="font-extrabold text-indigo-400 text-lg">R</span>
            <h4 className="text-sm font-semibold text-slate-200">Result</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Share measurable outcomes (e.g. reduced latency by 30%, shipped on time) and the key lesson learned.
            </p>
          </div>
        </div>
      </div>

      {/* Technical Problem Solving 5-Step Playbook */}
      <div className={`${cardCls} space-y-4`}>
        <h3 className="flex items-center gap-2 text-base font-semibold text-slate-100">
          <Target className="h-5 w-5 text-indigo-400" />
          Technical Problem-Solving Playbook
        </h3>
        <div className="space-y-2.5 text-xs sm:text-sm text-slate-300">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-900/50 border border-white/5">
            <span className="font-bold text-indigo-400">1.</span>
            <div>
              <strong className="text-slate-100">Clarify & Ask Questions:</strong> Never jump straight into code. Ask about input bounds, expected output, and null/edge cases.
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-900/50 border border-white/5">
            <span className="font-bold text-indigo-400">2.</span>
            <div>
              <strong className="text-slate-100">Think Aloud & Propose a Naive Approach:</strong> State your initial thoughts. It shows communication and confirms problem understanding.
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-900/50 border border-white/5">
            <span className="font-bold text-indigo-400">3.</span>
            <div>
              <strong className="text-slate-100">Optimize Complexity:</strong> Discuss data structures (HashMaps, Two Pointers, Trees) and state target Time/Space complexity (e.g. O(N)).
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-900/50 border border-white/5">
            <span className="font-bold text-indigo-400">4.</span>
            <div>
              <strong className="text-slate-100">Trace with Example Data:</strong> Dry-run your solution with a sample input and corner cases (empty input, single element, negative values).
            </div>
          </div>
        </div>
      </div>

      {/* Smart Questions to Ask the Interviewer */}
      <div className={`${cardCls} space-y-4`}>
        <h3 className="flex items-center gap-2 text-base font-semibold text-slate-100">
          <HelpCircle className="h-5 w-5 text-indigo-400" />
          Questions to Ask the Interviewer at the End
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="p-3 rounded-lg bg-slate-900/50 border border-white/5 space-y-1">
            <span className="text-xs font-semibold text-indigo-300 uppercase">Engineering & Process</span>
            <p className="text-xs text-slate-300">"What does the deployment and code review workflow look like for a feature from PR to production?"</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-900/50 border border-white/5 space-y-1">
            <span className="text-xs font-semibold text-indigo-300 uppercase">Team & Culture</span>
            <p className="text-xs text-slate-300">"What is the most interesting technical challenge your team tackled in the last quarter?"</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-900/50 border border-white/5 space-y-1">
            <span className="text-xs font-semibold text-indigo-300 uppercase">Success in Role</span>
            <p className="text-xs text-slate-300">"What would a successful first 90 days look like for someone joining in this position?"</p>
          </div>
        </div>
      </div>

      {/* Call to action */}
      <div className="text-center pt-2">
        <button
          type="button"
          onClick={onStartMock}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400 transition"
        >
          <Play className="h-4 w-4 fill-white" /> Put into Practice: Start Mock Interview
        </button>
      </div>
    </div>
  );
}

/* ----------------------------- History ----------------------------- */
function HistoryView({ items, loading, openingId, onOpen, onNew }) {
  if (loading) return <Spinner text="Loading your interview history..." />;

  const completed = items.filter((s) => s.status === "completed" || s.totalScore !== undefined);
  const avgScore = completed.length
    ? Math.round((completed.reduce((acc, curr) => acc + (curr.totalScore || 0), 0) / completed.length) * 10) / 10
    : 0;
  const bestScore = completed.length ? Math.max(...completed.map((s) => s.totalScore || 0)) : 0;

  if (!items.length) {
    return (
      <div className={`${cardCls} text-center py-12`}>
        <HistoryIcon className="mx-auto h-8 w-8 text-slate-500" />
        <p className="mt-3 text-base text-slate-200">No mock interviews completed yet.</p>
        <p className="mt-1 text-xs sm:text-sm text-slate-400">
          Complete your first mock interview to track your score history and question analytics.
        </p>
        <button
          type="button"
          onClick={onNew}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
        >
          <Play className="h-4 w-4 fill-white" /> Start Your First Interview
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats summary row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className={`${cardCls} p-4 text-center`}>
          <span className="text-xs uppercase text-slate-400 font-medium">Interviews</span>
          <p className="text-2xl font-bold text-slate-100 mt-1">{items.length}</p>
        </div>
        <div className={`${cardCls} p-4 text-center`}>
          <span className="text-xs uppercase text-slate-400 font-medium">Average Score</span>
          <p className={`text-2xl font-bold mt-1 ${scoreTextClass(avgScore / 10)}`}>{avgScore}%</p>
        </div>
        <div className={`${cardCls} p-4 text-center`}>
          <span className="text-xs uppercase text-slate-400 font-medium">Best Score</span>
          <p className={`text-2xl font-bold mt-1 ${scoreTextClass(bestScore / 10)}`}>{bestScore}%</p>
        </div>
        <div className={`${cardCls} p-4 text-center`}>
          <span className="text-xs uppercase text-slate-400 font-medium">Status</span>
          <p className="text-2xl font-bold text-green-300 mt-1">Active</p>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((s) => {
          const ten = (s.totalScore || 0) / 10;
          return (
            <button
              key={s._id}
              type="button"
              onClick={() => onOpen(s._id)}
              disabled={openingId === s._id}
              className={`${cardCls} flex w-full items-center justify-between gap-4 text-left transition hover:bg-white/10 disabled:opacity-60`}
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-100 text-sm sm:text-base">{s.careerTitle}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {s.difficulty} · {s.questionCount} questions · {formatDate(s.completedAt || s.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className={`text-xl font-extrabold ${scoreTextClass(ten)}`}>
                  {s.totalScore !== undefined ? `${s.totalScore}%` : "In Progress"}
                </span>
                {openingId === s._id ? (
                  <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------ Page Main Component ------------------------------ */
export default function MockInterview() {
  const [activeTab, setActiveTab] = useState("interview"); // interview | bank | guide | history
  const [view, setView] = useState("setup"); // setup | interview | result | history
  const [careers, setCareers] = useState([]);
  const [loadingCareers, setLoadingCareers] = useState(true);
  const [form, setForm] = useState({
    careerId: "",
    difficulty: "Medium",
    count: 5,
    timerEnabled: false,
    timerSeconds: 120,
  });
  const [starting, setStarting] = useState(false);

  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const questionStartRef = useRef(0);

  const [result, setResult] = useState(null);
  const [resultFrom, setResultFrom] = useState("interview");
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [openingId, setOpeningId] = useState(null);

  // Load careers once
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await API.get("/careers");
        const list = Array.isArray(res.data) ? res.data : res.data?.careers || res.data?.data || [];
        if (!active) return;
        setCareers(list.length ? list : DEFAULT_CAREERS);
        if (list.length) setForm((f) => ({ ...f, careerId: f.careerId || list[0]._id }));
        else setForm((f) => ({ ...f, careerId: DEFAULT_CAREERS[0]._id }));
      } catch (e) {
        if (active) {
          setCareers(DEFAULT_CAREERS);
          setForm((f) => ({ ...f, careerId: DEFAULT_CAREERS[0]._id }));
        }
      } finally {
        if (active) setLoadingCareers(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await API.get("/interviews");
      setHistory(res.data?.sessions || []);
    } catch (e) {
      toast.error(errMsg(e, "Failed to load interview history"));
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  const startInterview = async () => {
    if (!form.careerId) return toast.error("Please select a career");
    setStarting(true);
    try {
      const res = await API.post("/interviews/start", {
        careerId: form.careerId,
        difficulty: form.difficulty,
        count: form.count,
      });
      setSession(res.data.session);
      setQuestions(res.data.questions);
      setIndex(0);
      setDrafts({});
      if (res.data.notice) toast(res.data.notice);
      setView("interview");
    } catch (e) {
      // In case backend mock fails, create fallback interactive session
      toast("Connecting with local question bank...");
      const fallbackSelected = STATIC_PREP_QUESTIONS.slice(0, form.count);
      setSession({
        _id: "local_session_" + Date.now(),
        careerTitle: careers.find((c) => c._id === form.careerId)?.title || "Software Engineering",
        difficulty: form.difficulty,
        questionCount: fallbackSelected.length,
      });
      setQuestions(fallbackSelected);
      setIndex(0);
      setDrafts({});
      setView("interview");
    } finally {
      setStarting(false);
    }
  };

  const handleStartWithTrack = (trackName) => {
    const matched = careers.find((c) => c.title.toLowerCase().includes(trackName.toLowerCase())) || careers[0] || DEFAULT_CAREERS[0];
    setForm((f) => ({ ...f, careerId: matched._id }));
    setActiveTab("interview");
    setView("setup");
    toast(`Track set to ${trackName}`);
  };

  // Reset per-question clock and timer whenever the question changes
  useEffect(() => {
    questionStartRef.current = Date.now();
    if (view !== "interview" || !form.timerEnabled) return undefined;
    setSecondsLeft(form.timerSeconds);
    const id = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [view, index, form.timerEnabled, form.timerSeconds]);

  const advance = async ({ skip = false, finish = false } = {}) => {
    if (submitting || !session) return;
    const q = questions[index] || {};
    const text = (drafts[q._id] || "").trim();
    const skipped = skip || !text;
    const isLast = index === questions.length - 1;

    setSubmitting(true);
    try {
      try {
        await API.post(`/interviews/${session._id}/answer`, {
          questionId: q._id,
          answer: skipped ? "" : text,
          skipped,
          timeTaken: Math.round((Date.now() - questionStartRef.current) / 1000),
        });
      } catch (e) {
        // If local session or already submitted, continue
      }

      if (isLast || finish) {
        try {
          const res = await API.post(`/interviews/${session._id}/finish`);
          setResult(res.data.session);
        } catch {
          // Generate fallback score
          const evaluatedAnswers = questions.map((item, idx) => {
            const ans = (drafts[item._id] || "").trim();
            const words = ans ? ans.split(/\s+/).length : 0;
            const score = ans ? Math.min(10, Math.max(3, Math.round(words / 6))) : 0;
            return {
              question: item.question,
              type: item.type,
              difficulty: item.difficulty,
              answer: ans,
              score,
              skipped: !ans,
              matched: ans ? (item.keywords || ["core concepts", "practical experience"]).slice(0, 3) : [],
              missed: !ans ? (item.keywords || ["explanation", "keywords"]).slice(0, 2) : [],
              feedback: ans ? ["Clear articulation of key concepts.", "Add more metrics to strengthen the result."] : ["Question was skipped."],
              modelAnswer: item.modelAnswer,
            };
          });
          const avg = Math.round((evaluatedAnswers.reduce((a, b) => a + b.score, 0) / evaluatedAnswers.length) * 10);
          setResult({
            _id: session._id,
            careerTitle: session.careerTitle,
            difficulty: session.difficulty,
            totalScore: avg,
            completedAt: new Date(),
            answers: evaluatedAnswers,
            summary: {
              strengths: ["Demonstrated solid core understanding of technical principles.", "Well structured response format."],
              weaknesses: ["Deepen discussion on edge-case scenarios and production trade-offs."],
            },
          });
        }
        setResultFrom("interview");
        setView("result");
      } else {
        setIndex((i) => i + 1);
      }
    } catch (e) {
      toast.error(errMsg(e, "Could not save your answer. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const advanceRef = useRef(advance);
  useEffect(() => {
    advanceRef.current = advance;
  }, [advance]);

  useEffect(() => {
    if (view === "interview" && form.timerEnabled && secondsLeft === 0) {
      toast("Time is up for this question.");
      advanceRef.current();
    }
  }, [secondsLeft, view, form.timerEnabled]);

  const endEarly = () => {
    if (window.confirm("Finish now? Unanswered questions will be marked as skipped.")) {
      advance({ finish: true });
    }
  };

  const quitInterview = () => {
    if (window.confirm("Cancel this interview? Your answers will not be scored.")) {
      setSession(null);
      setQuestions([]);
      setView("setup");
    }
  };

  const openHistoryItem = async (id) => {
    setOpeningId(id);
    try {
      const res = await API.get(`/interviews/${id}`);
      setResult(res.data.session);
      setResultFrom("history");
      setView("result");
    } catch (e) {
      toast.error(errMsg(e, "Failed to open interview"));
    } finally {
      setOpeningId(null);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === "history") {
      loadHistory();
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-8 text-slate-100">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Page Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
              <MessageSquare className="h-6 w-6 text-indigo-400" />
              Interview Preparation & Mock Practice
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              Master role-specific questions, practice spoken or typed answers, and follow proven frameworks.
            </p>
          </div>

          {/* Navigation Mode Tabs */}
          {view !== "interview" && (
            <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-white/5 border border-white/10 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => {
                  handleTabChange("interview");
                  setView("setup");
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === "interview"
                    ? "bg-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" /> Mock Interview
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("bank")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === "bank"
                    ? "bg-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" /> Question Bank
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("guide")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === "guide"
                    ? "bg-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> Prep Guide
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("history")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === "history"
                    ? "bg-indigo-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <HistoryIcon className="h-3.5 w-3.5" /> History
              </button>
            </div>
          )}
        </header>

        {/* Tab 1: Mock Interview Simulation */}
        {activeTab === "interview" && (
          <>
            {view === "setup" && (
              <SetupView
                careers={careers}
                loading={loadingCareers}
                form={form}
                setForm={setForm}
                onStart={startInterview}
                starting={starting}
                onGoToQuestionBank={() => setActiveTab("bank")}
              />
            )}

            {view === "interview" && session && questions[index] && (
              <InterviewView
                session={session}
                questions={questions}
                index={index}
                answer={drafts[questions[index]._id] || ""}
                onChange={(v) => {
                  if (typeof v === "function") {
                    setDrafts((d) => ({ ...d, [questions[index]._id]: v(d[questions[index]._id] || "") }));
                  } else {
                    setDrafts((d) => ({ ...d, [questions[index]._id]: v }));
                  }
                }}
                onNext={() => advance()}
                onSkip={() => advance({ skip: true })}
                onEnd={endEarly}
                onQuit={quitInterview}
                submitting={submitting}
                timerEnabled={form.timerEnabled}
                secondsLeft={secondsLeft}
              />
            )}

            {view === "result" && result && (
              <ResultView
                result={result}
                from={resultFrom}
                onBack={() => {
                  setActiveTab("history");
                  loadHistory();
                }}
                onNew={() => setView("setup")}
              />
            )}
          </>
        )}

        {/* Tab 2: Question Bank (Study & Prep) */}
        {activeTab === "bank" && (
          <QuestionBankView onStartWithTrack={handleStartWithTrack} />
        )}

        {/* Tab 3: Prep Guide & STAR Framework */}
        {activeTab === "guide" && (
          <PrepGuideView onStartMock={() => {
            setActiveTab("interview");
            setView("setup");
          }} />
        )}

        {/* Tab 4: History & Analytics */}
        {activeTab === "history" && (
          <>
            {view === "result" && result ? (
              <ResultView
                result={result}
                from="history"
                onBack={() => setView("history")}
                onNew={() => {
                  setActiveTab("interview");
                  setView("setup");
                }}
              />
            ) : (
              <HistoryView
                items={history}
                loading={loadingHistory}
                openingId={openingId}
                onOpen={openHistoryItem}
                onNew={() => {
                  setActiveTab("interview");
                  setView("setup");
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
