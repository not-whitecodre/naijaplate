import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { withFallback } from "./index";
import { ModelOfflineError, type ModelClient } from "./types";

const ok = (name: string): ModelClient => ({ provider: name, model: name, chat: async () => ({ content: name, toolCalls: [], model: name, ms: 1 }) });
const down: ModelClient = { provider: "main", model: "m", chat: async () => { throw new ModelOfflineError("down"); } };

describe("withFallback", () => {
  it("uses the main provider when it works", async () => {
    expect((await withFallback(ok("main"), ok("backup")).chat({ messages: [] })).content).toBe("main");
  });
  it("uses the backup when the main one is offline", async () => {
    expect((await withFallback(down, ok("backup")).chat({ messages: [] })).content).toBe("backup");
  });
  it("does not hide other errors", async () => {
    const bad: ModelClient = { provider: "main", model: "m", chat: async () => { throw new Error("bug"); } };
    await expect(withFallback(bad, ok("backup")).chat({ messages: [] })).rejects.toThrow("bug");
  });
});

import { geminiClient } from "./gemini";

describe("provider extras on tool calls", () => {
  it("sends back what the provider attached to a tool call (Gemini thought signatures)", async () => {
    const bodies: Record<string, unknown>[] = [];
    const real = globalThis.fetch;
    globalThis.fetch = (async (_u: unknown, init: { body: string }) => {
      bodies.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ model: "g", choices: [{ message: { content: "ok", tool_calls: [{ id: "c1", function: { name: "f", arguments: "{}" }, extra_content: { google: { thought_signature: "sig123" } } }] } }] }), { status: 200 });
    }) as unknown as typeof fetch;
    try {
      const c = geminiClient({ apiKey: "k", model: "g", timeoutMs: 1000 });
      const first = await c.chat({ messages: [{ role: "user", content: "hi" }] });
      expect(first.toolCalls[0].extra).toEqual({ google: { thought_signature: "sig123" } });
      await c.chat({ messages: [{ role: "user", content: "hi" }, { role: "assistant", content: null, toolCalls: first.toolCalls }, { role: "tool", toolCallId: "c1", content: "{}" }] });
      const sent = bodies[1].messages as { tool_calls?: { extra_content?: unknown }[] }[];
      expect(sent[1].tool_calls?.[0].extra_content).toEqual({ google: { thought_signature: "sig123" } });
    } finally {
      globalThis.fetch = real;
    }
  });
});
