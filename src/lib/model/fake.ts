import { ModelOfflineError, type ChatRequest, type ChatResult, type ModelClient } from "./types";

// Tests and failure injection only. Never used by the product.
// Each step is either a prepared reply or "offline" (throws as the real client would).
export type FakeStep = Partial<Omit<ChatResult, "ms" | "model">> | "offline";

export function fakeClient(steps: FakeStep[]): ModelClient & { calls: ChatRequest[] } {
  const calls: ChatRequest[] = [];
  let i = 0;
  return {
    provider: "fake",
    model: "fake",
    calls,
    async chat(req) {
      calls.push(structuredClone(req));
      const step = steps[i++];
      if (step === undefined) throw new Error("fake client ran out of prepared steps");
      if (step === "offline") throw new ModelOfflineError("fake offline");
      return { content: null, toolCalls: [], model: "fake", ms: 0, ...step };
    },
  };
}
