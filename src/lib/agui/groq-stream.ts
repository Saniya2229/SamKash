/**
 * Reads Groq's OpenAI-compatible streaming response (Server-Sent Events) and
 * yields small, already-parsed pieces. Lines are buffered, so a line that is
 * split across two network chunks is never lost.
 */

export interface GroqToolCallDelta {
  index: number;
  id?: string;
  name?: string;
  arguments?: string;
}

export interface GroqDelta {
  reasoning?: string;
  content?: string;
  toolCalls?: GroqToolCallDelta[];
}

interface RawToolCall {
  index?: number;
  id?: string;
  function?: { name?: string; arguments?: string };
}

interface RawChunk {
  choices?: {
    delta?: {
      content?: string | null;
      reasoning?: string | null;
      reasoning_content?: string | null;
      tool_calls?: RawToolCall[];
    };
  }[];
}

function toDelta(raw: RawChunk): GroqDelta | null {
  const delta = raw.choices?.[0]?.delta;
  if (!delta) return null;

  const out: GroqDelta = {};

  const reasoning = delta.reasoning ?? delta.reasoning_content;
  if (typeof reasoning === "string" && reasoning) out.reasoning = reasoning;
  if (typeof delta.content === "string" && delta.content) {
    out.content = delta.content;
  }

  if (Array.isArray(delta.tool_calls) && delta.tool_calls.length > 0) {
    out.toolCalls = delta.tool_calls.map((call, position) => ({
      index: typeof call.index === "number" ? call.index : position,
      id: call.id || undefined,
      name: call.function?.name || undefined,
      arguments: call.function?.arguments || undefined,
    }));
  }

  return out.reasoning || out.content || out.toolCalls ? out : null;
}

function parseLine(line: string): GroqDelta | null {
  const cleaned = line.trim();
  if (!cleaned.startsWith("data:")) return null;

  const payload = cleaned.slice(5).trim();
  if (!payload || payload === "[DONE]") return null;

  try {
    return toDelta(JSON.parse(payload) as RawChunk);
  } catch (error) {
    console.error("Error parsing Groq response:", error);
    return null;
  }
}

export async function* readGroqStream(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<GroqDelta> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const delta = parseLine(line);
        if (delta) yield delta;
      }
    }

    buffer += decoder.decode();
    const last = parseLine(buffer);
    if (last) yield last;
  } finally {
    reader.releaseLock();
  }
}
