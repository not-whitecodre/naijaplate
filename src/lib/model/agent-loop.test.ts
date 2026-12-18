import { describe, expect, it } from "vitest";
import { z } from "zod";
import { fakeClient } from "./fake";
import { generateObject, runAgentLoop, type AgentTool } from "./agent-loop";
import { ModelOfflineError, ModelShapeError } from "./types";

const add: AgentTool<{ a: number; b: number }> = {
  def: { name: "add", description: "adds", parameters: { type: "object" } },
  args: z.object({ a: z.number(), b: z.number() }),
  run: async ({ a, b }) => ({ sum: a + b }),
};

describe("runAgentLoop", () => {
  it("runs a tool the model asks for, then returns the final text", async () => {
    const client = fakeClient([
      { toolCalls: [{ id: "1", name: "add", arguments: '{"a":2,"b":3}' }] },
      { content: "The sum is 5." },
    ]);
    const r = await runAgentLoop({ client, system: "s", messages: [{ role: "user", content: "2+3" }], tools: [add] });
    expect(r.outcome).toBe("ok");
    expect(r.finalText).toBe("The sum is 5.");
    expect(r.steps).toEqual([{ tool: "add", args: { a: 2, b: 3 }, result: { sum: 5 }, ok: true }]);
    // the tool result went back to the model
    expect(client.calls[1].messages.at(-1)).toMatchObject({ role: "tool", toolCallId: "1" });
  });

  it("returns bad arguments and unknown tools to the model as errors instead of crashing", async () => {
    const client = fakeClient([
      { toolCalls: [{ id: "1", name: "add", arguments: '{"a":"x"}' }, { id: "2", name: "nope", arguments: "{}" }] },
      { content: "done" },
    ]);
    const r = await runAgentLoop({ client, system: "s", messages: [], tools: [add] });
    expect(r.steps.map((s) => s.ok)).toEqual([false, false]);
    expect(r.finalText).toBe("done");
  });

  it("stops at the step limit", async () => {
    const loop = { toolCalls: [{ id: "1", name: "add", arguments: '{"a":1,"b":1}' }] };
    const client = fakeClient(Array(10).fill(loop));
    const r = await runAgentLoop({ client, system: "s", messages: [], tools: [add], maxSteps: 2 });
    expect(r.outcome).toBe("step_limit");
    expect(r.finalText).toBeNull();
  });

  it("throws ModelOfflineError when the provider is unreachable", async () => {
    const client = fakeClient(["offline"]);
    await expect(runAgentLoop({ client, system: "s", messages: [], tools: [add] })).rejects.toBeInstanceOf(ModelOfflineError);
  });
});

describe("generateObject", () => {
  const schema = z.object({ items: z.array(z.string()) });
  it("accepts a valid reply, even inside a code fence", async () => {
    const client = fakeClient([{ content: '```json\n{"items":["a"]}\n```' }]);
    const r = await generateObject({ client, system: "s", prompt: "p", schema });
    expect(r.value.items).toEqual(["a"]);
  });
  it("asks once for a correction, then fails with ModelShapeError", async () => {
    const client = fakeClient([{ content: "not json" }, { content: '{"items":3}' }]);
    await expect(generateObject({ client, system: "s", prompt: "p", schema })).rejects.toBeInstanceOf(ModelShapeError);
    expect(client.calls).toHaveLength(2);
  });
});

describe("finalStepHint", () => {
  it("tells the model on the last round that it must finish", async () => {
    const loop = { toolCalls: [{ id: "1", name: "add", arguments: '{"a":1,"b":1}' }] };
    const client = fakeClient([loop, loop, { content: "saved" }]);
    const r = await runAgentLoop({ client, system: "s", messages: [], tools: [add], maxSteps: 2, finalStepHint: "Finish now." });
    expect(r.outcome).toBe("ok");
    expect(client.calls[2].messages.at(-1)).toMatchObject({ role: "user", content: "Finish now." });
    expect(client.calls[1].messages.some((m) => m.role === "user" && m.content === "Finish now.")).toBe(false);
  });
});

describe("mustCall", () => {
  const save: AgentTool<{ x: number }> = {
    def: { name: "save", description: "", parameters: { type: "object" } },
    args: z.object({ x: z.number() }),
    run: async () => ({ saved: true }),
  };
  it("reminds the model when it stops without saving, then accepts the save", async () => {
    const client = fakeClient([{ content: "Here is your plan in words." }, { toolCalls: [{ id: "1", name: "save", arguments: '{"x":1}' }] }, { content: "Saved." }]);
    const r = await runAgentLoop({ client, system: "s", messages: [], tools: [save], mustCall: { tool: "save", reminder: "Call save." } });
    expect(client.calls[1].messages.at(-1)).toMatchObject({ role: "user", content: "Call save." });
    expect(r.steps.map((s) => s.tool)).toEqual(["save"]);
    expect(r.finalText).toBe("Saved.");
  });
  it("gives up after two reminders", async () => {
    const client = fakeClient([{ content: "a" }, { content: "b" }, { content: "c" }]);
    const r = await runAgentLoop({ client, system: "s", messages: [], tools: [save], mustCall: { tool: "save", reminder: "Call save." } });
    expect(client.calls).toHaveLength(3);
    expect(r.finalText).toBe("c");
  });
});

describe("stopAfter", () => {
  it("ends the run right after the named tool succeeds, with no extra model call", async () => {
    const save: AgentTool<{ x: number }> = {
      def: { name: "save", description: "", parameters: { type: "object" } },
      args: z.object({ x: z.number() }),
      run: async () => ({ saved: true }),
    };
    const client = fakeClient([{ toolCalls: [{ id: "1", name: "save", arguments: '{"x":1}' }] }, { content: "never asked for" }]);
    const r = await runAgentLoop({ client, system: "s", messages: [], tools: [save], stopAfter: "save" });
    expect(client.calls).toHaveLength(1);
    expect(r.outcome).toBe("ok");
  });
});
