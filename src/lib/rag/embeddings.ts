import { embed, embedMany } from "ai";
import { embeddingModel, llmConfig } from "@/lib/llm/models";

function currentModel() {
  const cfg = llmConfig();
  return cfg ? embeddingModel(cfg) : null;
}

/** Empty vectors when no embedder is configured; retrieval then ranks by keywords. */
export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const model = currentModel();
  if (!model) return texts.map(() => []);

  const batchSize = 32;
  const vectors: number[][] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const { embeddings } = await embedMany({
      model,
      values: batch,
    });
    vectors.push(...embeddings);
  }

  return vectors;
}

export async function embedQuery(text: string): Promise<number[]> {
  const model = currentModel();
  if (!model) throw new Error("No embedding model configured");
  const { embedding } = await embed({
    model,
    value: text,
  });
  return embedding;
}
