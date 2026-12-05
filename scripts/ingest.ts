import { scrapeAllJobs } from "../src/lib/scraper";
import {
  getIndexStats,
  pruneStaleJobs,
  upsertJobs,
} from "../src/lib/rag/store";
import { llmConfig } from "../src/lib/llm/models";

async function main() {
  if (!llmConfig()) {
    console.error(
      "No model provider configured: set GEMINI_API_KEY, or LLM_BASE_URL (+ LLM_MODEL, LLM_EMBEDDING_MODEL). See .env.local.example.",
    );
    process.exit(1);
  }

  console.log("Scraping RemoteOK, Remotive, and HTML listings…");
  const jobs = await scrapeAllJobs();
  console.log(`Normalized ${jobs.length} unique jobs.`);

  console.log("Embedding + upserting into jobs-index.json…");
  const { upserted } = await upsertJobs(jobs);
  console.log(`Upserted ${upserted} jobs (lastSeen refreshed).`);

  console.log("Pruning jobs with lastSeen older than 48 hours…");
  const pruned = await pruneStaleJobs();
  console.log(`Pruned ${pruned} stale rows.`);

  const stats = await getIndexStats();
  console.log(`Index ready: ${stats.count} jobs at ${stats.dbPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
