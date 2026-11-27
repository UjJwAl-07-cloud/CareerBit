import test from "node:test";
import assert from "node:assert/strict";
import { normalizeScore, calculateAverage, calculateInterviewMetrics } from "./interviewScoring.js";

test("normalizeScore clamps values to the 0–10 range", () => {
  assert.equal(normalizeScore(-2), 0);
  assert.equal(normalizeScore(12), 10);
  assert.equal(normalizeScore(7.5), 7.5);
});

test("normalizeScore rejects non-numeric values", () => {
  assert.throws(() => normalizeScore("not-a-score"), TypeError);
});

test("calculateAverage handles values and empty arrays", () => {
  assert.equal(calculateAverage([7, 8, 9]), 8);
  assert.equal(calculateAverage([]), 0);
});

test("calculateInterviewMetrics calculates category and overall means", () => {
  const result = calculateInterviewMetrics([
    { score: 8, confidence: 7, communication: 8, correctness: 9 },
    { score: 6, confidence: 6, communication: 7, correctness: 5 },
  ]);
  assert.deepEqual(result, { finalScore: 7, confidence: 6.5, communication: 7.5, correctness: 7 });
});
