import { EventType, type BaseEvent } from "@ag-ui/core";

export interface AgUiLogEntry {
  id: number;
  /** Milliseconds since the run started. */
  at: number;
  type: string;
  summary: string;
  /** How many raw events were folded into this row (streamed deltas). */
  count: number;
}

const MAX_ENTRIES = 300;
const PREVIEW_LENGTH = 72;

type LooseEvent = BaseEvent & Record<string, unknown>;

function short(value: unknown) {
  return typeof value === "string" ? value.slice(0, 8) : "";
}

function oneLine(value: unknown) {
  return typeof value === "string" ? value.replace(/\s+/g, " ") : "";
}

function describe(event: LooseEvent): string {
  switch (event.type) {
    case EventType.RUN_STARTED:
      return `thread ${short(event.threadId)} · run ${short(event.runId)}`;
    case EventType.RUN_FINISHED:
      return "run complete";
    case EventType.RUN_ERROR:
      return oneLine(event.message);
    case EventType.TEXT_MESSAGE_START:
    case EventType.REASONING_MESSAGE_START:
      return `role: ${String(event.role ?? "")}`;
    case EventType.TEXT_MESSAGE_CONTENT:
    case EventType.REASONING_MESSAGE_CONTENT:
    case EventType.TOOL_CALL_ARGS:
      return oneLine(event.delta);
    case EventType.TOOL_CALL_START:
      return String(event.toolCallName ?? "");
    default:
      return "";
  }
}

/** Events whose consecutive deltas are shown as one growing row. */
function foldKey(event: LooseEvent): string | null {
  switch (event.type) {
    case EventType.TEXT_MESSAGE_CONTENT:
    case EventType.REASONING_MESSAGE_CONTENT:
      return `${event.type}:${String(event.messageId ?? "")}`;
    case EventType.TOOL_CALL_ARGS:
      return `${event.type}:${String(event.toolCallId ?? "")}`;
    default:
      return null;
  }
}

/**
 * A tiny store that remembers the AG-UI events of the current chat session so
 * the Events panel can show them. React reads it with useSyncExternalStore.
 */
export class AgUiEventLog {
  private entries: AgUiLogEntry[] = [];
  private listeners = new Set<() => void>();
  private nextId = 1;
  private origin = 0;
  private lastKey: string | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.entries;

  clear = () => {
    this.entries = [];
    this.lastKey = null;
    this.emit();
  };

  push(event: BaseEvent) {
    const loose = event as LooseEvent;
    const now = Date.now();

    if (event.type === EventType.RUN_STARTED || this.origin === 0) {
      this.origin = now;
    }

    const key = foldKey(loose);
    const last = this.entries[this.entries.length - 1];
    const text = describe(loose);

    if (key && key === this.lastKey && last) {
      const merged = `${last.summary}${text}`;
      const updated: AgUiLogEntry = {
        ...last,
        count: last.count + 1,
        summary: merged.slice(-PREVIEW_LENGTH),
      };
      this.entries = [...this.entries.slice(0, -1), updated];
    } else {
      const entry: AgUiLogEntry = {
        id: this.nextId++,
        at: now - this.origin,
        type: String(event.type),
        summary: text.slice(-PREVIEW_LENGTH),
        count: 1,
      };
      const next = [...this.entries, entry];
      this.entries =
        next.length > MAX_ENTRIES ? next.slice(next.length - MAX_ENTRIES) : next;
    }

    this.lastKey = key;
    this.schedule();
  }

  private schedule() {
    if (this.timer !== null) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.emit();
    }, 60);
  }

  private emit() {
    this.listeners.forEach((listener) => listener());
  }
}
