import { z } from "zod";
import { ModelOfflineError, ModelShapeError, type ChatMessage, type ModelClient, type ToolDef } from "./types";

export interface AgentTool<A = unknown> {
  def: ToolDef;
  args: z.ZodType<A>;
  run(args: A): Promise<unknown>;
}

export interface AgentStep {
  tool: string;
  args: unknown;
  result: unknown;
  ok: boolean;
}

export interface AgentRunResult {
  outcome: "ok" | "step_limit";
  finalText: string | null;
  steps: AgentStep[];
  model: string;
  tokens: number;
  ms: number;
}

/**
 * The agent loop: the model decides which tools to call until it answers in text
 * or hits the step limit. Tool errors and bad arguments go back to the model as
 * results, so it can correct itself. A provider failure throws ModelOfflineError.
 */
export async function runAgentLoop(opts: {
  client: ModelClient;
  system: string;
  messages: ChatMessage[];
  tools: AgentTool<any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  maxSteps?: number;
  /** Said to the model when one round is left, so it can finish instead of running out. */
  finalStepHint?: string;
  /** A tool that must succeed before the run may end. If the model stops early, it is reminded (at most twice). */
  mustCall?: { tool: string; reminder: string };
  /** End the run as soon as this tool succeeds, without another model round for a closing sentence. */
  stopAfter?: string;
}): Promise<AgentRunResult> {
  const started = Date.now();
  const maxSteps = opts.maxSteps ?? 12;
  const byName = new Map(opts.tools.map((t) => [t.def.name, t]));
  const messages: ChatMessage[] = [{ role: "system", content: opts.system }, ...opts.messages];
  const steps: AgentStep[] = [];
  let tokens = 0;
  let model = opts.client.model;
  let reminders = 0;

  for (let turn = 0; turn <= maxSteps; turn++) {
    if (opts.finalStepHint && turn === maxSteps) messages.push({ role: "user", content: opts.finalStepHint });
    const res = await opts.client.chat({ messages, tools: opts.tools.map((t) => t.def) });
    model = res.model;
    tokens += (res.usage?.inputTokens ?? 0) + (res.usage?.outputTokens ?? 0);

    if (!res.toolCalls.length) {
      const done = !opts.mustCall || steps.some((st) => st.tool === opts.mustCall!.tool && isSuccess(st.result));
      if (done || reminders >= 2 || turn === maxSteps) {
        return { outcome: "ok", finalText: res.content, steps, model, tokens, ms: Date.now() - started };
      }
      reminders++;
      messages.push({ role: "assistant", content: res.content });
      messages.push({ role: "user", content: opts.mustCall!.reminder });
      continue;
    }

    messages.push({ role: "assistant", content: res.content, toolCalls: res.toolCalls });
    for (const call of res.toolCalls) {
      const tool = byName.get(call.name);
      let result: unknown;
      let ok = false;
      let args: unknown = call.arguments;
      try {
        if (!tool) throw new Error(`Unknown tool "${call.name}"`);
        args = JSON.parse(call.arguments);
        const parsed = tool.args.safeParse(args);
        if (!parsed.success) throw new Error(`Bad arguments: ${parsed.error.message}`);
        result = await tool.run(parsed.data);
        ok = true;
      } catch (e) {
        if (e instanceof ModelOfflineError) throw e;
        result = { error: (e as Error).message };
      }
      steps.push({ tool: call.name, args, result, ok });
      messages.push({ role: "tool", toolCallId: call.id, content: JSON.stringify(result) });
    }
    if (opts.stopAfter && steps.some((st) => st.tool === opts.stopAfter && isSuccess(st.result))) {
      return { outcome: "ok", finalText: null, steps, model, tokens, ms: Date.now() - started };
    }
  }
  return { outcome: "step_limit", finalText: null, steps, model, tokens, ms: Date.now() - started };
}

function isSuccess(result: unknown): boolean {
  return typeof result === "object" && result !== null && (result as { saved?: unknown }).saved === true;
}

/** One structured reply (single-shot mode and intake parsing), checked against a schema. */
export async function generateObject<T>(opts: {
  client: ModelClient;
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
}): Promise<{ value: T; model: string; ms: number }> {
  const messages: ChatMessage[] = [
    { role: "system", content: opts.system },
    { role: "user", content: opts.prompt },
  ];
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await opts.client.chat({ messages, json: true });
    const text = (res.content ?? "").replace(/^```(?:json)?\s*|\s*```$/g, "");
    try {
      const parsed = opts.schema.safeParse(JSON.parse(text));
      if (parsed.success) return { value: parsed.data, model: res.model, ms: res.ms };
      messages.push({ role: "assistant", content: res.content });
      messages.push({ role: "user", content: `That did not match the required shape: ${parsed.error.message}. Reply with corrected JSON only.` });
    } catch {
      messages.push({ role: "assistant", content: res.content });
      messages.push({ role: "user", content: "That was not valid JSON. Reply with JSON only." });
    }
  }
  throw new ModelShapeError("The model did not return the expected shape after one correction.");
}
