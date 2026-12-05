import { test } from "node:test";
import assert from "node:assert/strict";
import { embeddingModelId, resolveLlm } from "./config";

test("nothing configured means no model", () => {
  assert.equal(resolveLlm({}), null);
});

test("a Gemini key alone keeps the original Gemini setup", () => {
  const cfg = resolveLlm({ GEMINI_API_KEY: "g" });
  assert.deepEqual(cfg, {
    kind: "google",
    chatModel: "gemini-flash-latest",
    embeddingModel: "gemini-embedding-001",
  });
  assert.equal(embeddingModelId(cfg!), "google:gemini-embedding-001");
});

test("LLM_BASE_URL switches to any OpenAI-compatible provider and wins over Gemini", () => {
  const cfg = resolveLlm({
    LLM_BASE_URL: "http://localhost:11434/v1",
    LLM_MODEL: "gemma3:4b",
    LLM_EMBEDDING_MODEL: "nomic-embed-text",
    GEMINI_API_KEY: "ignored",
  });
  assert.deepEqual(cfg, {
    kind: "openai-compatible",
    baseURL: "http://localhost:11434/v1",
    apiKey: undefined,
    chatModel: "gemma3:4b",
    embeddingModel: "nomic-embed-text",
  });
  assert.equal(embeddingModelId(cfg!), "llm:nomic-embed-text");
});

test("without LLM_EMBEDDING_MODEL there are no embeddings, so retrieval stays keyword-only", () => {
  const cfg = resolveLlm({ LLM_BASE_URL: "http://x/v1", LLM_MODEL: "m", LLM_API_KEY: "k" });
  assert.equal(cfg?.kind === "openai-compatible" && cfg.apiKey, "k");
  assert.equal(embeddingModelId(cfg!), null);
});
