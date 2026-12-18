import "server-only";
import { geminiClient } from "./gemini";
import { openRouterClient } from "./openrouter";
import { ModelOfflineError, type ChatRequest, type ChatResult, type ModelClient } from "./types";

export * from "./types";
export { runAgentLoop, generateObject, type AgentTool, type AgentStep, type AgentRunResult } from "./agent-loop";

type Name = "openrouter" | "gemini";

function build(name: string, timeoutMs: number): ModelClient {
  if (name === "openrouter") {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL;
    if (!apiKey || !model) throw new ModelOfflineError("No model is configured (OPENROUTER_API_KEY or OPENROUTER_MODEL missing).");
    return openRouterClient({ apiKey, model, timeoutMs });
  }
  if (name === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL;
    if (!apiKey || !model) throw new ModelOfflineError("Gemini is not configured (GEMINI_API_KEY or GEMINI_MODEL missing).");
    return geminiClient({ apiKey, model, timeoutMs });
  }
  throw new ModelOfflineError(`Unknown model provider "${name}".`);
}

/**
 * If the main provider is unreachable (after its own retry), try the backup once for this call.
 * An agent loop makes several calls, so each call picks independently; a model that is down costs one failed try per call.
 */
export function withFallback(primary: ModelClient, backup: ModelClient): ModelClient {
  return {
    provider: primary.provider,
    model: primary.model,
    async chat(req: ChatRequest): Promise<ChatResult> {
      try {
        return await primary.chat(req);
      } catch (e) {
        if (!(e instanceof ModelOfflineError)) throw e;
        console.error(`[model] ${primary.provider} failed, using ${backup.provider}: ${e.message.slice(0, 160)}`);
        return backup.chat(req);
      }
    },
  };
}

/**
 * The one place the provider is chosen, from environment settings.
 * MODEL_PROVIDER picks the main one (openrouter or gemini). MODEL_FALLBACK_PROVIDER, if set and configured, is tried when the main one is down.
 */
export function getModelClient(): ModelClient {
  const main = (process.env.MODEL_PROVIDER ?? "openrouter") as Name;
  const timeoutMs = Number(process.env.MODEL_TIMEOUT_MS ?? 45000);
  const primary = build(main, timeoutMs);
  const backupName = process.env.MODEL_FALLBACK_PROVIDER;
  if (!backupName || backupName === main) return primary;
  try {
    return withFallback(primary, build(backupName, timeoutMs));
  } catch {
    return primary; // a backup that isn't configured never stops the main one
  }
}
