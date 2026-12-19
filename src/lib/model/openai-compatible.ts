import "server-only";
import { ModelOfflineError, type ChatRequest, type ChatResult, type ModelClient } from "./types";

// OpenRouter and Google's Gemini API both speak the OpenAI chat-completions format, including tool calls.
// This is the one client for both; each provider file only says where to call and what to add to the request.
export interface CompatOptions {
  provider: string;
  url: string; // the full chat-completions URL
  apiKey: string;
  model: string;
  timeoutMs: number;
  headers?: Record<string, string>;
  /** Provider-specific fields added to every request body (for example how much to think). */
  extraBody?: Record<string, unknown>;
}

export function openAICompatibleClient(opts: CompatOptions): ModelClient {
  async function once(req: ChatRequest): Promise<ChatResult> {
    const started = Date.now();
    const body: Record<string, unknown> = {
      model: opts.model,
      messages: req.messages.map(toWire),
      temperature: req.temperature ?? 0.3,
      max_tokens: req.maxTokens ?? 4000,
      ...opts.extraBody,
    };
    if (req.tools?.length) {
      body.tools = req.tools.map((t) => ({
        type: "function",
        function: { name: t.name, description: t.description, parameters: t.parameters },
      }));
    }
    if (req.json) body.response_format = { type: "json_object" };

    const res = await fetch(opts.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${opts.apiKey}`,
        "Content-Type": "application/json",
        ...opts.headers,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(opts.timeoutMs),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`${opts.provider} ${res.status}: ${text.slice(0, 300)}`);
    }
    const data = await res.json();
    if (data.error) throw new Error(`${opts.provider} error: ${JSON.stringify(data.error).slice(0, 300)}`);
    const msg = data.choices?.[0]?.message;
    if (!msg) throw new Error(`${opts.provider} returned no message`);
    return {
      content: msg.content ?? null,
      toolCalls: (msg.tool_calls ?? []).map((c: { id: string; function: { name: string; arguments: string }; extra_content?: unknown }) => ({
        id: c.id,
        name: c.function.name,
        arguments: c.function.arguments || "{}",
        ...(c.extra_content ? { extra: c.extra_content } : {}),
      })),
      model: data.model ?? opts.model,
      usage: data.usage
        ? { inputTokens: data.usage.prompt_tokens ?? 0, outputTokens: data.usage.completion_tokens ?? 0 }
        : undefined,
      ms: Date.now() - started,
    };
  }

  return {
    provider: opts.provider,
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
                ...(c.extra ? { extra_content: c.extra } : {}),
              })),
            }
          : {}),
      };
    case "tool":
      return { role: "tool", tool_call_id: m.toolCallId, content: m.content };
    case "user":
      if (m.images?.length) {
        return { role: "user", content: [{ type: "text", text: m.content }, ...m.images.map((url) => ({ type: "image_url", image_url: { url } }))] };
      }
      return { role: "user", content: m.content };
    default:
      return m;
  }
}
