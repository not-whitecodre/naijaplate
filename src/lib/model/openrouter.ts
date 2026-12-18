import "server-only";
import { ModelOfflineError, type ChatRequest, type ChatResult, type ModelClient } from "./types";

// OpenRouter speaks the OpenAI chat-completions format, including tool calls.
const URL = "https://openrouter.ai/api/v1/chat/completions";

export function openRouterClient(opts: { apiKey: string; model: string; timeoutMs: number }): ModelClient {
  async function once(req: ChatRequest): Promise<ChatResult> {
    const started = Date.now();
    const body: Record<string, unknown> = {
      model: opts.model,
      messages: req.messages.map(toWire),
      temperature: req.temperature ?? 0.3,
      max_tokens: req.maxTokens ?? 4000,
      // Hidden reasoning roughly doubles the wait; a little is enough for these tasks.
      reasoning: { effort: process.env.MODEL_REASONING_EFFORT ?? "low" },
    };
    if (req.tools?.length) {
      body.tools = req.tools.map((t) => ({
        type: "function",
        function: { name: t.name, description: t.description, parameters: t.parameters },
      }));
    }
    if (req.json) body.response_format = { type: "json_object" };

    const res = await fetch(URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${opts.apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "NaijaPlate",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(opts.timeoutMs),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`OpenRouter ${res.status}: ${text.slice(0, 300)}`);
    }
    const data = await res.json();
    if (data.error) throw new Error(`OpenRouter error: ${JSON.stringify(data.error).slice(0, 300)}`);
    const msg = data.choices?.[0]?.message;
    if (!msg) throw new Error("OpenRouter returned no message");
    return {
      content: msg.content ?? null,
      toolCalls: (msg.tool_calls ?? []).map((c: { id: string; function: { name: string; arguments: string } }) => ({
        id: c.id,
        name: c.function.name,
        arguments: c.function.arguments || "{}",
      })),
      model: data.model ?? opts.model,
      usage: data.usage
        ? { inputTokens: data.usage.prompt_tokens ?? 0, outputTokens: data.usage.completion_tokens ?? 0 }
        : undefined,
      ms: Date.now() - started,
    };
  }

  return {
    provider: "openrouter",
    model: opts.model,
    async chat(req) {
      // At most one retry, then the planner is offline.
      try {
        return await once(req);
      } catch (first) {
        try {
          return await once(req);
        } catch (second) {
          throw new ModelOfflineError(String((second as Error).message ?? second), first);
        }
      }
    },
  };
}

function toWire(m: ChatRequest["messages"][number]) {
  switch (m.role) {
    case "assistant":
      return {
        role: "assistant",
        content: m.content,
        ...(m.toolCalls?.length
          ? {
              tool_calls: m.toolCalls.map((c) => ({
                id: c.id,
                type: "function",
                function: { name: c.name, arguments: c.arguments },
              })),
            }
          : {}),
      };
    case "tool":
      return { role: "tool", tool_call_id: m.toolCallId, content: m.content };
    default:
      return m;
  }
}
