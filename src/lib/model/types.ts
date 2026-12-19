// The model client interface. Nothing outside src/lib/model talks to a provider.

export type ChatMessage =
  | { role: "system"; content: string }
  | { role: "user"; content: string; images?: string[] } // images: data: URLs the model should look at
  | { role: "assistant"; content: string | null; toolCalls?: ToolCall[] }
  | { role: "tool"; toolCallId: string; content: string };

export interface ToolCall {
  id: string;
  name: string;
  arguments: string; // raw JSON text from the model
  /** Provider extras that must go back with this call on the next turn (Gemini 3 "thought signatures"). Opaque: pass it through untouched. */
  extra?: unknown;
}

export interface ToolDef {
  name: string;
  description: string;
  parameters: Record<string, unknown>; // JSON Schema
}

export interface ChatRequest {
  messages: ChatMessage[];
  tools?: ToolDef[];
  json?: boolean; // ask for a JSON object reply
  temperature?: number;
  maxTokens?: number;
}

export interface ChatResult {
  content: string | null;
  toolCalls: ToolCall[];
  model: string;
  usage?: { inputTokens: number; outputTokens: number };
  ms: number;
}

export interface ModelClient {
  provider: string;
  model: string;
  chat(req: ChatRequest): Promise<ChatResult>;
}

/** The model could not be reached or kept failing. The app must say "the planner is offline". */
export class ModelOfflineError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = "ModelOfflineError";
  }
}

/** The model answered, but not in the shape we asked for. */
export class ModelShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModelShapeError";
  }
}
