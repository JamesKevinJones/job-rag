# State

## 2026-12-05: provider-agnostic chat and embeddings (branch, not deployed)

Branch `feat/provider-agnostic-llm`. `LLM_BASE_URL` (+ `LLM_MODEL`, `LLM_EMBEDDING_MODEL`,
`LLM_API_KEY`) switches chat and embeddings to any OpenAI-compatible provider via
`@ai-sdk/openai-compatible`, pinned to exactly 3.0.20 because later 3.0.x pull a second
`@ai-sdk/provider` that breaks the types against `ai@7.0.48`. Unset, Gemini as before, so
merging changes nothing on Vercel until env vars change. The index now records its
`embeddingModel`; vectors from another model are never compared (dropped on ingest,
keyword ranking until then). `src/lib/llm/` is the only place SDK models are built.

Checks: `npm test` 8/8, `tsc` clean, `next build` passes. `eslint` reports 3 problems
that already exist on `main` (`html.ts` prefer-const, unused `_v`/`_t` in `store.ts`).
Live on Ollama: `nomic-embed-text` embeddings rank sensibly (react query 0.62 vs python
0.38); plain chat works; chat WITH the app's tools fails on gemma3:4b (`does not support
tools`). The chat model must support tool calling; untested end to end on a tools model.

**Next step:** pull a tools-capable local model (e.g. `qwen3:4b`) and run one chat
through the UI, then `/security-review`, push, PR.

## 2026-10-18: plain-text answer fix shipped

`9e1d5bb` is live: pushed to `main` (fast-forward, `79fb0f2`) at Kevin's go-ahead, and
Vercel deployed it from the push in about a minute. Confirmed in the live chat bundle,
which now contains `toPlainText`'s `#{1,6}` pattern; the bundle served before the push
did not. Pushed with only 3 real samples because the `toPlainText` backstop strips `**`,
headings and bullets whatever the prompt does; the prompt change is still under-sampled.
Before push: `npx tsc --noEmit` and `npm run build` pass; the diff was security-reviewed
by hand (still text-only React output, no new deps or network calls). A real answer
could not be checked live after the deploy: the Gemini free-tier quota for the day was
already spent ("An error occurred."). It resets at 05:30 IST.

**Next step:** after the reset, run the suggested queries a few times on the live site
to sample the prompt change, then retake the portfolio's JobMatch screenshot uncropped.
Local `main` in the main checkout is still at `4a93a16`; `git pull` to catch up.

## 2026-10-17: answer text rendered raw Markdown

**Changed (branch `fix/plain-text-answer`, not pushed):**

- `src/lib/rag/prompt.ts`: the system prompt now asks for plain-text prose in
  one to three sentences, with no Markdown and no list of the jobs (the cards
  already show them).
- `src/components/ChatPanel.tsx`: `toPlainText()` strips `**`, leading `#`
  headings, and turns leading `*`/`-` bullets into `•` in assistant text, as a
  backstop when the model ignores the prompt. It stays text-only, so React still
  escapes it; no HTML rendering was added.

**Verified:**

- Reproduced before the fix: 1 of 8 `/api/chat` replies had Markdown, the
  exact `- **SuperPlane – Product Engineer**: ...` line from the report.
- After the fix, only 1 real reply came back (plain text). The rest hit the
  Gemini free-tier cap of 20 requests per day per model
  (`GenerateRequestsPerDayPerProjectPerModel-FreeTier`), so the prompt change
  is not yet tested on a real sample.
- The render path was checked in the browser with a stubbed stream containing
  the reported line: it renders as `• Product Engineer at SuperPlane: ...`.
- `npx tsc --noEmit` and `npm run build` pass. `npm run lint` fails on
  pre-existing issues in untouched files (`src/lib/scraper/html.ts:75`
  prefer-const error, two unused-var warnings in `src/lib/rag/store.ts`).

**2026-10-18 re-check:** 2 more real replies, both plain text (3 in total
since the fix, none with Markdown). The quota ran out again after that. The
Gemini free-tier day resets at 00:00 UTC (05:30 IST), not midnight Pacific.
Only about 4 of the day's 20 requests came from this check, so the live demo
probably shares the Google project and uses the rest. Not pushed: 3 samples is
too few against a 1-in-8 failure rate.

**Open:**

- The project has no `docs/VERIFY.md` and no `/security-review` command. The
  checks above are the `package.json` scripts.
- Pre-existing lint error in `src/lib/scraper/html.ts`.

**Next step:** after the Gemini quota resets, run the four suggested queries a
few times against the dev server and confirm no Markdown comes back. Then push
the branch (Kevin's go-ahead), merge, and retake the uncropped portfolio
screenshot (`portfolio-website/public/images/work/job-rag.jpg`).
