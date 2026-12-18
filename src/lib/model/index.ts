import "server-only";
import { openRouterClient } from "./openrouter";
import { ModelOfflineError, type ModelClient } from "./types";

export * from "./types";
export { runAgentLoop, generateObject, type AgentTool, type AgentStep, type AgentRunResult } from "./agent-loop";

/** The one place the provider is chosen, from environment settings. */
export function getModelClient(): ModelClient {
  const provider = process.env.MODEL_PROVIDER ?? "openrouter";
  const timeoutMs = Number(process.env.MODEL_TIMEOUT_MS ?? 45000);
  if (provider === "openrouter") {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL;
    if (!apiKey || !model) throw new ModelOfflineError("No model is configured (OPENROUTER_API_KEY or OPENROUTER_MODEL missing).");
    return openRouterClient({ apiKey, model, timeoutMs });
  }
  throw new ModelOfflineError(`Unknown MODEL_PROVIDER "${provider}".`);
}
