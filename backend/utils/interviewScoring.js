export const normalizeScore = (value) => {
  const score = Number(value);
  if (!Number.isFinite(score)) throw new TypeError("Score must be a finite number.");
  return Math.min(10, Math.max(0, score));
};

export const calculateAverage = (values) => {
  if (!Array.isArray(values) || values.length === 0) return 0;
  return Number((values.reduce((sum, value) => sum + normalizeScore(value), 0) / values.length).toFixed(1));
};

export const calculateInterviewMetrics = (questions = []) => {
  const count = questions.length;
  if (!count) return { finalScore: 0, confidence: 0, communication: 0, correctness: 0 };
  return {
    finalScore: calculateAverage(questions.map((q) => q.score ?? 0)),
    confidence: calculateAverage(questions.map((q) => q.confidence ?? 0)),
    communication: calculateAverage(questions.map((q) => q.communication ?? 0)),
    correctness: calculateAverage(questions.map((q) => q.correctness ?? 0)),
  };
};
