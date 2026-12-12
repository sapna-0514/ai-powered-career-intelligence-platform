// Scoring for the interview practice quiz.

const squash = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9+:.]/g, "")
    .replace(/\.+$/, "");

// Accept common spellings of a fill-in-the-blank answer:
// "Proof of Concept (POC)" -> either form, "A or B" -> either, units optional.
const acceptedAnswers = (answer) => {
  const forms = [answer];
  const acronym = answer.match(/^(.+?)\s+\(([A-Z]{2,})\)$/);
  if (acronym) forms.push(acronym[1], acronym[2]);
  if (/ or /i.test(answer)) forms.push(...answer.split(/ or /i));
  forms.push(answer.replace(/\s*\bkm\b/i, ""), answer.replace(/\s*\b(time|space)\b/gi, ""));
  return forms.map(squash);
};

export function scoreQuestion(question, rawAnswer) {
  const answer = String(rawAnswer || "").trim();
  const untouchedCode =
    question.type === "problem" && answer === String(question.starterCode || "").trim();

  if (!answer || untouchedCode) return { score: 0, answered: false, missed: [] };

  if (question.type === "mcq") {
    return { score: answer === question.correctAnswer ? 100 : 0, answered: true, missed: [] };
  }

  if (question.type === "fillup") {
    const correct = acceptedAnswers(question.correctAnswer).includes(squash(answer));
    return { score: correct ? 100 : 0, answered: true, missed: [] };
  }

  // Written and coding answers: keyword coverage (up to 70) plus depth (up to 30).
  const text = answer.toLowerCase();
  const keywords = question.keywords || [];
  const matched = keywords.filter((k) => text.includes(k.toLowerCase()));
  const coverage = Math.min(1, matched.length / Math.max(2, Math.ceil(keywords.length * 0.45)));
  const depth = Math.min(1, answer.split(/\s+/).length / 50);

  return {
    score: Math.round(coverage * 70 + depth * 30),
    answered: true,
    missed: keywords.filter((k) => !matched.includes(k)).slice(0, 3),
  };
}

export const average = (list) =>
  list.length ? Math.round(list.reduce((sum, n) => sum + n, 0) / list.length) : 0;
