import "server-only";
import { openAICompatibleClient } from "./openai-compatible";
import type { ModelClient } from "./types";

export function openRouterClient(opts: { apiKey: string; model: string; timeoutMs: number }): ModelClient {
  return openAICompatibleClient({
    ...opts,
    provider: "openrouter",
    url: "https://openrouter.ai/api/v1/chat/completions",
    headers: { "X-Title": "NaijaPlate" },
    // Hidden reasoning roughly doubles the wait; a little is enough for these tasks.
    extraBody: { reasoning: { effort: process.env.MODEL_REASONING_EFFORT ?? "low" } },
  });
}
