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
