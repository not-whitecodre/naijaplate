import "server-only";
import { openAICompatibleClient } from "./openai-compatible";
import type { ModelClient } from "./types";

/** Google AI Studio's Gemini API through its OpenAI-compatible endpoint (same request and reply shape as OpenRouter). */
export function geminiClient(opts: { apiKey: string; model: string; timeoutMs: number }): ModelClient {
  return openAICompatibleClient({
    ...opts,
    provider: "gemini",
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    // Gemini takes the thinking level as a plain string here.
    extraBody: { reasoning_effort: process.env.MODEL_REASONING_EFFORT ?? "low" },
  });
}
