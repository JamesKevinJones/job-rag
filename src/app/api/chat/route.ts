import {
  convertToModelMessages,
  isStepCount,
  streamText,
  type UIMessage,
} from "ai";
import { chatModel, llmConfig } from "@/lib/llm/models";
import { buildSystemPrompt } from "@/lib/rag/prompt";
import { hybridRetrieve } from "@/lib/rag/retrieve";
import { chatTools } from "@/lib/rag/tools";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { messages: UIMessage[] };
    const messages = body.messages ?? [];

    const lastUser = [...messages].reverse().find((m) => m.role === "user");

    const query =
      lastUser?.parts
        ?.filter((p): p is { type: "text"; text: string } => p.type === "text")
        .map((p) => p.text)
        .join("\n")
        .trim() || "";

    const cfg = llmConfig();
    if (!cfg) {
      return Response.json(
        {
          error:
            "No model provider is configured. Set GEMINI_API_KEY, or LLM_BASE_URL (+ LLM_MODEL, LLM_API_KEY) for any OpenAI-compatible provider.",
        },
        { status: 500 },
      );
    }

    const retrieved = query
      ? await hybridRetrieve(query, 6)
      : { jobs: [], where: null, usedFallback: false };

    const result = streamText({
      model: chatModel(cfg),
      system: buildSystemPrompt({
        jobs: retrieved.jobs,
        where: retrieved.where,
        usedFallback: retrieved.usedFallback,
      }),
      messages: await convertToModelMessages(messages),
      tools: chatTools,
      stopWhen: isStepCount(3),
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("chat route failed", error instanceof Error ? error.name : "unknown");
    return Response.json(
      {
        error: "Chat failed. Check server configuration and try again.",
      },
      { status: 500 },
    );
  }
}
