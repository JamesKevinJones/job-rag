import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeRows, vectorsUsable } from "./vectors";

const row = (jobId: string, vector: number[]) =>
  ({ jobId, vector }) as unknown as Parameters<typeof mergeRows>[0][number];

test("vectors are used only when they came from the current embedding model", () => {
  assert.equal(vectorsUsable("llm:a", "llm:a", true), true);
  assert.equal(vectorsUsable("llm:a", "llm:b", true), false); // different space: cosine is meaningless
  assert.equal(vectorsUsable("llm:a", null, true), false); // no embedder: can't embed the query
  assert.equal(vectorsUsable("llm:a", "llm:a", false), false);
});

test("an index written before the model was recorded is treated as Gemini's", () => {
  assert.equal(vectorsUsable(undefined, "google:gemini-embedding-001", true), true);
  assert.equal(vectorsUsable(undefined, "llm:nomic-embed-text", true), false);
});

test("switching embedding model drops the old vectors instead of mixing spaces", () => {
  const merged = mergeRows([row("old", [1, 2, 3])], "google:gemini-embedding-001", [row("new", [9, 9])], "llm:x");
  assert.equal(merged.embeddingModel, "llm:x");
  assert.deepEqual(merged.jobs.find((j) => j.jobId === "old")?.vector, []);
  assert.deepEqual(merged.jobs.find((j) => j.jobId === "new")?.vector, [9, 9]);
});

test("same model keeps existing vectors and replaces updated rows", () => {
  const merged = mergeRows([row("a", [1]), row("b", [2])], "llm:x", [row("b", [3])], "llm:x");
  assert.deepEqual(merged.jobs.map((j) => [j.jobId, j.vector]), [["a", [1]], ["b", [3]]]);
});
