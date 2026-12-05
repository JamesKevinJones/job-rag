// Which model provider to use. Pure: reads an env object, imports no SDK.
// LLM_BASE_URL set: any OpenAI-compatible endpoint (OpenAI, Anthropic's compat
// layer, Gemini's /openai/, Groq, OpenRouter, Z.ai, Ollama). Unset: Gemini, as before.

type Env = Record<string, string | undefined>;

export type LlmConfig =
  | {
      kind: "openai-compatible";
      baseURL: string;
      apiKey: string | undefined;
      chatModel: string;
      /** null: no embedder configured, so retrieval ranks by keywords. */
      embeddingModel: string | null;
    }
  | { kind: "google"; chatModel: string; embeddingModel: string };

export function resolveLlm(env: Env = process.env): LlmConfig | null {
  if (env.LLM_BASE_URL) {
    return {
      kind: "openai-compatible",
      baseURL: env.LLM_BASE_URL,
      apiKey: env.LLM_API_KEY || undefined, // local servers like Ollama need none
      chatModel: env.LLM_MODEL || "gpt-4.1-mini",
      embeddingModel: env.LLM_EMBEDDING_MODEL || null,
    };
  }
  if (env.GOOGLE_GENERATIVE_AI_API_KEY || env.GEMINI_API_KEY) {
    return { kind: "google", chatModel: "gemini-flash-latest", embeddingModel: "gemini-embedding-001" };
  }
  return null;
}

/** Stable id stamped into the index, so vectors from different models never mix. */
export function embeddingModelId(cfg: LlmConfig): string | null {
  if (!cfg.embeddingModel) return null;
  return `${cfg.kind === "google" ? "google" : "llm"}:${cfg.embeddingModel}`;
}
