// Keeps vectors from different embedding models apart. Cosine similarity across two
// models' spaces (or dimensions) returns numbers that look valid and mean nothing.
import type { JobRecord } from "./chunk";

/** Every vector written before the model was recorded came from Gemini. */
const LEGACY_EMBEDDING_MODEL = "google:gemini-embedding-001";

export function vectorsUsable(
  indexModel: string | undefined,
  currentModel: string | null,
  hasVectors: boolean,
): boolean {
  return hasVectors && currentModel !== null && (indexModel ?? LEGACY_EMBEDDING_MODEL) === currentModel;
}

/**
 * Upserts incoming rows. If the embedding model changed, existing rows lose their
 * vectors (they rank by keyword until re-ingested) rather than mixing spaces.
 */
export function mergeRows(
  existing: JobRecord[],
  existingModel: string | undefined,
  incoming: JobRecord[],
  model: string | null,
): { jobs: JobRecord[]; embeddingModel: string | null } {
  const switched = (existingModel ?? LEGACY_EMBEDDING_MODEL) !== model;
  const byId = new Map(
    existing.map((job) => [job.jobId, switched && job.vector.length ? { ...job, vector: [] } : job]),
  );
  for (const row of incoming) byId.set(row.jobId, row);
  return { jobs: [...byId.values()], embeddingModel: model };
}
