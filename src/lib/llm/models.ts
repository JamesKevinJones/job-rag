// The only module that constructs SDK models. Everything else asks for "the chat
// model" or "the embedding model" and never names a vendor.
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { embeddingModelId, resolveLlm, type LlmConfig } from "@/lib/llm/config";

export function llmConfig(): LlmConfig | null {
  return resolveLlm(process.env);
}

function provider(cfg: LlmConfig) {
  if (cfg.kind === "openai-compatible") {
    return createOpenAICompatible({ name: "llm", baseURL: cfg.baseURL, apiKey: cfg.apiKey });
  }
  return createGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY,
  });
}

export function chatModel(cfg: LlmConfig) {
  const p = provider(cfg);
  return cfg.kind === "openai-compatible"
    ? (p as ReturnType<typeof createOpenAICompatible>).chatModel(cfg.chatModel)
    : (p as ReturnType<typeof createGoogleGenerativeAI>)(cfg.chatModel);
}

/** null when no embedding model is configured: callers rank by keywords instead. */
export function embeddingModel(cfg: LlmConfig) {
  if (!cfg.embeddingModel) return null;
  return provider(cfg).embeddingModel(cfg.embeddingModel);
}

export function currentEmbeddingModelId(): string | null {
  const cfg = llmConfig();
  return cfg ? embeddingModelId(cfg) : null;
}
