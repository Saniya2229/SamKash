"use client";

import { PromptPicker } from "@/src/components/shared/dashboard/prompt-picker";
import { ChatEmptyState } from "./chat-empty-state";
import { AgUiEventLog } from "./agui-event-log";
import { AgUiEventsPanel } from "./agui-events-panel";
import { ThinkingBlock } from "./thinking-block";
import { useAttachments, type PendingAttachment } from "./use-attachments";
import { useSpeechInput } from "./use-speech-input";
import { VoiceWaveform } from "./voice-waveform";
import { SavePromptCard, type ToolCallStatus } from "./tool-approval-card";
import { Button } from "@/src/components/ui/button";
import { CREDITS_CONSUMED_EVENT, PROJECT_NAME } from "@/src/constants";
import { ATTACH_ACCEPT, DEFAULT_FILE_PROMPT } from "@/src/lib/attachments";
import { createPrompt } from "@/src/lib/actions/prompts";
import {
  readSavePromptArgs,
  SAVE_PROMPT_TOOL,
  SAVE_PROMPT_TOOL_NAME,
  type SavePromptDraft,
} from "@/src/lib/agui/tools";
import { cn } from "@/src/lib/utils";
import { HttpAgent, type AgentSubscriber } from "@ag-ui/client";
import {
  EventType,
  type ReasoningMessageContentEvent,
  type RunErrorEvent,
  type TextMessageContentEvent,
  type ToolCallArgsEvent,
  type ToolCallEndEvent,
  type ToolCallStartEvent,
} from "@ag-ui/core";
import {
  Check,
  Copy,
  FileText,
  ImageIcon,
  Loader2,
  Mic,
  Paperclip,
  Send,
  Sparkles,
  Square,
  User,
  X,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ComponentPropsWithoutRef } from "react";
import * as React from "react";
import type { Components, ExtraProps } from "react-markdown";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

interface LocalToolCall {
  id: string;
  name: string;
  draft: SavePromptDraft | null;
  status: ToolCallStatus;
  error?: string;
}

interface LocalMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachments?: { name: string; kind: "document" | "image" }[];
  reasoning?: string;
  reasoningActive?: boolean;
  reasoningMs?: number;
  toolCalls?: LocalToolCall[];
}

type RunPhase = "idle" | "connecting" | "thinking" | "writing" | "action";

interface ChatInterfaceProps {
  chatId: string;
  workspaceId: string;
  initialMessages: LocalMessage[];
  userAvatarUrl: string;
  userFullName: string;
}

interface CustomCodeBlockProps {
  children: string;
  className?: string;
}

function useCopyToClipboard() {
  const [copied, setCopied] = React.useState<boolean>(false);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const copy = React.useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  }, []);

  return { copied, copy };
}

function CustomCodeBlock({ children, className }: CustomCodeBlockProps) {
  const { copied, copy } = useCopyToClipboard();
  const lang = className ? className.replace("language-", "") : "javascript";
  const code = children.trim();
  const showLineNumbers = code.split("\n").length > 4;

  return (
    <div className="not-prose group/code relative my-5 overflow-hidden rounded-xl border border-white/10 bg-[#1e222a] font-mono text-[13px] shadow-lg">
      <div className="flex h-10 items-center justify-between border-b border-white/10 bg-[#252a33] px-4 select-none">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/80" />
          </span>
          <span className="font-sans text-xs font-medium uppercase tracking-wider text-zinc-400">
            {lang}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void copy(code)}
          aria-label={copied ? "Code copied" : "Copy code"}
          className="flex h-7 items-center gap-1.5 rounded-md px-2.5 font-sans text-xs text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-ring"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          {copied ? "Copied!" : "Copy code"}
        </button>
      </div>
      <div className="scrollbar-thin overflow-x-auto [&_span]:!bg-transparent [&_code]:!bg-transparent">
        <SyntaxHighlighter
          language={lang}
          style={oneDark}
          showLineNumbers={showLineNumbers}
          lineNumberStyle={{
            minWidth: "2.25em",
            paddingRight: "1em",
            color: "#5c6370",
            userSelect: "none",
          }}
          customStyle={{
            margin: 0,
            padding: "1rem 1.25rem",
            background: "transparent",
            fontSize: "13px",
            lineHeight: "1.7",
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}

function CopyMessageButton({ text }: { text: string }) {
  const { copied, copy } = useCopyToClipboard();

  return (
    <button
      type="button"
      onClick={() => void copy(text)}
      aria-label={copied ? "Response copied" : "Copy response"}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

function UserMessageAvatar({
  avatarUrl,
  fullName,
}: {
  avatarUrl: string;
  fullName: string;
}) {
  if (avatarUrl) {
    return (
      <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-border/60 bg-muted shadow-inner mt-0.5">
        <Image
          src={avatarUrl.split("?")[0]}
          alt={fullName}
          width={32}
          height={32}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="h-8 w-8 rounded-full border border-border/60 bg-muted flex items-center justify-center text-muted-foreground shadow-inner shrink-0 mt-0.5">
      <User className="h-4 w-4" />
    </div>
  );
}

const markdownRenderers: Components = {
  code({
    className,
    children,
    ...props
  }: ComponentPropsWithoutRef<"code"> & ExtraProps) {
    const match = /language-(\w+)/.exec(className || "");
    return match ? (
      <CustomCodeBlock className={className}>
        {String(children)}
      </CustomCodeBlock>
    ) : (
      <code
        className="not-prose px-1.5 py-0.5 rounded-md bg-muted font-mono text-[0.85em] text-pink-600 dark:text-pink-400"
        {...props}
      >
        {children}
      </code>
    );
  },
  pre({ children }: ComponentPropsWithoutRef<"pre"> & ExtraProps) {
    return <pre className="not-prose">{children}</pre>;
  },
  p({ children }: ComponentPropsWithoutRef<"p"> & ExtraProps) {
    return <p className="mb-2 leading-relaxed">{children}</p>;
  },
  strong({ children }: ComponentPropsWithoutRef<"strong"> & ExtraProps) {
    return (
      <strong className="font-semibold text-foreground">{children}</strong>
    );
  },
  ul({ children }: ComponentPropsWithoutRef<"ul"> & ExtraProps) {
    return <ul className="list-disc pl-5 my-2 space-y-1">{children}</ul>;
  },
  ol({ children }: ComponentPropsWithoutRef<"ol"> & ExtraProps) {
    return <ol className="list-decimal pl-5 my-2 space-y-1">{children}</ol>;
  },
  li({ children }: ComponentPropsWithoutRef<"li"> & ExtraProps) {
    return <li className="leading-relaxed">{children}</li>;
  },
};

const ROUND_BUTTON =
  "h-9 w-9 shrink-0 rounded-full border border-border/60 bg-muted/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

function AttachmentChip({
  item,
  onRemove,
  disabled,
}: {
  item: PendingAttachment;
  onRemove: () => void;
  disabled: boolean;
}) {
  return (
    <div className="flex max-w-[220px] items-center gap-2 rounded-xl border border-border/60 bg-muted/40 py-1.5 pl-1.5 pr-2 text-xs text-foreground">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
        {item.status === "reading" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : item.dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.dataUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <FileText className="h-3.5 w-3.5" />
        )}
      </span>
      <span className="truncate" title={item.name}>
        {item.name}
      </span>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${item.name}`}
        className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ChatInterface({
  chatId,
  workspaceId,
  initialMessages,
  userAvatarUrl,
  userFullName,
}: ChatInterfaceProps) {
  const router = useRouter();
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const scrollRafRef = React.useRef<number | null>(null);
  const streamRafRef = React.useRef<number | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const [messages, setMessages] =
    React.useState<LocalMessage[]>(initialMessages);
  const [input, setInput] = React.useState<string>("");
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [streamingMessageId, setStreamingMessageId] = React.useState<
    string | null
  >(null);
  const [runPhase, setRunPhase] = React.useState<RunPhase>("idle");
  const [eventsOpen, setEventsOpen] = React.useState<boolean>(false);
  const [eventLog] = React.useState(() => new AgUiEventLog());
  // The input box grows with files and text, so the messages need matching room.
  const composerRef = React.useRef<HTMLDivElement>(null);
  const [composerHeight, setComposerHeight] = React.useState<number>(160);

  const scrollToBottom = React.useCallback(
    (behavior: ScrollBehavior = "auto") => {
      const container = scrollContainerRef.current;
      if (!container) return;

      if (behavior === "auto") {
        container.scrollTop = container.scrollHeight;
        return;
      }

      container.scrollTo({ top: container.scrollHeight, behavior });
    },
    [],
  );

  const scheduleScrollToBottom = React.useCallback(
    (behavior: ScrollBehavior = "auto") => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }

      scrollRafRef.current = requestAnimationFrame(() => {
        scrollToBottom(behavior);
        scrollRafRef.current = null;
      });
    },
    [scrollToBottom],
  );

  React.useEffect(() => {
    scheduleScrollToBottom("auto");
  }, [scheduleScrollToBottom]);

  React.useEffect(() => {
    const composer = composerRef.current;
    if (!composer) return;

    const observer = new ResizeObserver(() => {
      const container = scrollContainerRef.current;
      const wasNearBottom = container
        ? container.scrollHeight -
            container.scrollTop -
            container.clientHeight <
          160
        : false;

      setComposerHeight(Math.ceil(composer.getBoundingClientRect().height));
      if (wasNearBottom) scheduleScrollToBottom("auto");
    });
    observer.observe(composer);
    return () => observer.disconnect();
  }, [scheduleScrollToBottom]);

  React.useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
      if (streamRafRef.current !== null) {
        cancelAnimationFrame(streamRafRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
    }
  }, [input]);

  const attachments = useAttachments();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const voice = useSpeechInput({
    onText: setInput,
    onError: (message) => toast.error(message),
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    // Typing by hand takes over from the microphone.
    voice.stop();
    setInput(e.target.value);
  };

  const handleMicClick = () => {
    if (voice.isListening) {
      voice.stop();
      return;
    }
    voice.start(input);
    textareaRef.current?.focus();
  };

  const handleChatSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const hasFiles = attachments.items.length > 0;
    if ((!input.trim() && !hasFiles) || isLoading || attachments.isReading) {
      return;
    }

    voice.stop();
    const typedInput = input.trim();
    const userMessageContent = typedInput || DEFAULT_FILE_PROMPT;
    const sentItems = attachments.items;
    const attachmentPayload = attachments.toPayload();
    const previousMessages = messages;
    setInput("");
    attachments.clear();
    setIsLoading(true);
    setRunPhase("connecting");

    const userMessage: LocalMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: userMessageContent,
      ...(sentItems.length > 0
        ? {
            attachments: sentItems.map(({ name, kind }) => ({ name, kind })),
          }
        : {}),
    };

    const updatedHistory = [...messages, userMessage];
    setMessages(updatedHistory);
    scheduleScrollToBottom("smooth");

    const assistantMessageId = crypto.randomUUID();
    let assistantCreated = false;
    let creditCounted = false;
    let latestText = "";
    let latestReasoning = "";
    let reasoningStartedAt = 0;
    let runError: string | null = null;
    let toolCallCount = 0;
    const toolBuffers = new Map<string, { name: string; args: string }>();

    const patchAssistant = (patch: (m: LocalMessage) => LocalMessage) => {
      setMessages((prev) =>
        prev.map((msg) => (msg.id === assistantMessageId ? patch(msg) : msg)),
      );
    };

    const ensureAssistant = () => {
      if (assistantCreated) return;
      assistantCreated = true;
      setMessages((prev) => [
        ...prev,
        { id: assistantMessageId, role: "assistant", content: "" },
      ]);
      setStreamingMessageId(assistantMessageId);
      scheduleScrollToBottom("auto");
    };

    // The credit is only counted once the AI really answers. A run that fails
    // before that is refunded by the server, so the sidebar must not move.
    const countCredit = () => {
      if (creditCounted) return;
      creditCounted = true;
      window.dispatchEvent(new CustomEvent(CREDITS_CONSUMED_EVENT));
    };

    const flushStreamUpdate = () => {
      patchAssistant((msg) => ({
        ...msg,
        content: latestText,
        reasoning: latestReasoning || msg.reasoning,
      }));
      scheduleScrollToBottom("auto");
    };

    const scheduleFlush = () => {
      if (streamRafRef.current !== null) return;
      streamRafRef.current = requestAnimationFrame(() => {
        streamRafRef.current = null;
        flushStreamUpdate();
      });
    };

    const agent = new HttpAgent({
      url: "/api/chat",
      threadId: chatId,
      initialMessages: updatedHistory
        .filter((m) => m.content.trim() !== "")
        .map((m) => ({ id: m.id, role: m.role, content: m.content })),
    });

    const subscriber: AgentSubscriber = {
      onEvent: ({ event }) => {
        eventLog.push(event);

        switch (event.type) {
          case EventType.REASONING_START:
            ensureAssistant();
            reasoningStartedAt = Date.now();
            setRunPhase("thinking");
            patchAssistant((msg) => ({
              ...msg,
              reasoning: msg.reasoning ?? "",
              reasoningActive: true,
            }));
            break;

          case EventType.REASONING_MESSAGE_CONTENT:
            latestReasoning += (event as ReasoningMessageContentEvent).delta;
            scheduleFlush();
            break;

          case EventType.REASONING_END:
            patchAssistant((msg) => ({
              ...msg,
              reasoningActive: false,
              reasoningMs: Date.now() - reasoningStartedAt,
            }));
            break;

          case EventType.TEXT_MESSAGE_START:
            ensureAssistant();
            setRunPhase("writing");
            break;

          case EventType.TEXT_MESSAGE_CONTENT:
            countCredit();
            latestText += (event as TextMessageContentEvent).delta;
            scheduleFlush();
            break;

          case EventType.TOOL_CALL_START: {
            const start = event as ToolCallStartEvent;
            ensureAssistant();
            countCredit();
            setRunPhase("action");
            toolBuffers.set(start.toolCallId, {
              name: start.toolCallName,
              args: "",
            });
            break;
          }

          case EventType.TOOL_CALL_ARGS: {
            const args = event as ToolCallArgsEvent;
            const buffer = toolBuffers.get(args.toolCallId);
            if (buffer) buffer.args += args.delta;
            break;
          }

          case EventType.TOOL_CALL_END: {
            const end = event as ToolCallEndEvent;
            const buffer = toolBuffers.get(end.toolCallId);
            if (!buffer) break;

            let parsedArgs: unknown = null;
            try {
              parsedArgs = JSON.parse(buffer.args);
            } catch {
              parsedArgs = null;
            }

            const draft =
              buffer.name === SAVE_PROMPT_TOOL_NAME
                ? readSavePromptArgs(parsedArgs)
                : null;
            toolCallCount += 1;

            patchAssistant((msg) => ({
              ...msg,
              toolCalls: [
                ...(msg.toolCalls ?? []),
                {
                  id: end.toolCallId,
                  name: buffer.name,
                  draft,
                  status: draft ? "pending" : "invalid",
                },
              ],
            }));
            scheduleScrollToBottom("smooth");
            break;
          }

          case EventType.RUN_ERROR:
            runError = (event as RunErrorEvent).message;
            break;

          default:
            break;
        }
      },
    };

    try {
      await agent.runAgent(
        {
          tools: [SAVE_PROMPT_TOOL],
          ...(attachmentPayload.length > 0
            ? { forwardedProps: { attachments: attachmentPayload } }
            : {}),
        },
        subscriber,
      );

      if (streamRafRef.current !== null) {
        cancelAnimationFrame(streamRafRef.current);
        streamRafRef.current = null;
      }

      if (runError) throw new Error(runError);

      if (assistantCreated) flushStreamUpdate();
      scheduleScrollToBottom("auto");

      window.setTimeout(() => router.refresh(), 300);
    } catch (error) {
      if (streamRafRef.current !== null) {
        cancelAnimationFrame(streamRafRef.current);
        streamRafRef.current = null;
      }

      const status = (error as { status?: number }).status;
      const gotAnswer = latestText.trim() !== "" || toolCallCount > 0;

      if (status === 402) {
        setMessages(previousMessages);
        setInput(typedInput);
        attachments.restore(sentItems);
        toast.error("You have used all your message credits.", {
          description: "Upgrade your plan in Settings to continue chatting.",
        });
      } else if (gotAnswer) {
        // Part of the answer was already saved, so keep it on screen.
        flushStreamUpdate();
        toast.error("The response was interrupted.");
        window.setTimeout(() => router.refresh(), 300);
      } else {
        setMessages(previousMessages);
        setInput(typedInput);
        attachments.restore(sentItems);

        if (runError) {
          toast.error(runError);
        } else if (status === 413 || status === 429) {
          // The server already wrote a clear message for these.
          const detail =
            error instanceof Error
              ? error.message.replace(/^HTTP \d+:\s*/, "")
              : "";
          toast.error(detail || "The AI could not take this request.");
        } else if (typeof status === "number") {
          toast.error("Failed to send message. Please try again.");
        } else {
          console.error("Streaming error:", error);
          toast.error("Something went wrong while streaming the response.");
        }
      }
    } finally {
      patchAssistant((msg) => ({ ...msg, reasoningActive: false }));
      setStreamingMessageId(null);
      setRunPhase("idle");
      setIsLoading(false);
    }
  };

  const updateToolCall = (
    messageId: string,
    toolCallId: string,
    patch: Partial<LocalToolCall>,
  ) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              toolCalls: msg.toolCalls?.map((call) =>
                call.id === toolCallId ? { ...call, ...patch } : call,
              ),
            }
          : msg,
      ),
    );
  };

  const handleApproveToolCall = async (
    messageId: string,
    call: LocalToolCall,
  ) => {
    if (!call.draft || call.status === "saving") return;
    updateToolCall(messageId, call.id, { status: "saving", error: undefined });

    try {
      const result = await createPrompt({ ...call.draft, workspaceId });

      if (result.success) {
        updateToolCall(messageId, call.id, { status: "saved" });
        toast.success("Prompt saved to your library.");
      } else {
        updateToolCall(messageId, call.id, {
          status: "pending",
          error: result.error || "Could not save the prompt.",
        });
      }
    } catch {
      updateToolCall(messageId, call.id, {
        status: "pending",
        error: "Could not save the prompt. Please try again.",
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter while an IME (Hindi, Japanese...) is composing only picks the word.
    // Safari reports that keypress as keyCode 229.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (
        (input.trim() || attachments.items.length > 0) &&
        !isLoading &&
        !attachments.isReading
      ) {
        const fakeEvent = {
          preventDefault: () => {},
        } as React.FormEvent<HTMLFormElement>;
        void handleChatSubmit(fakeEvent);
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 relative bg-transparent">
      <AgUiEventsPanel
        log={eventLog}
        open={eventsOpen}
        onOpenChange={setEventsOpen}
      />
      {messages.length === 0 && !isLoading && (
        <ChatEmptyState name={userFullName} />
      )}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 sm:px-8 pt-12 pb-6 space-y-6 scrollbar-thin overscroll-contain"
      >
        <div
          className="max-w-3xl mx-auto space-y-8"
          style={{ paddingBottom: composerHeight + 16 }}
        >
          {messages.map((msg: LocalMessage) => {
            const isUser = msg.role === "user";
            const isStreamingThis =
              !isUser && isLoading && msg.id === streamingMessageId;

            return (
              <div
                key={msg.id}
                className={cn(
                  "flex items-start gap-3 sm:gap-4 animate-in fade-in duration-200",
                  isUser ? "justify-end" : "justify-start",
                )}
              >
                {!isUser && (
                  <div className="hidden sm:flex h-8 w-8 rounded-full border border-primary/30 bg-primary/10 items-center justify-center text-primary shadow-sm shrink-0 mt-0.5">
                    <Sparkles className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={cn(
                    "max-w-[85%] min-w-0 rounded-2xl px-4 py-3 text-sm leading-7 transition-all",
                    isUser
                      ? "bg-primary/10 text-foreground border border-primary/20 shadow-sm rounded-tr-md"
                      : "text-foreground font-normal w-full px-0 py-1",
                  )}
                >
                  {!isUser && msg.reasoning && (
                    <ThinkingBlock
                      text={msg.reasoning}
                      active={Boolean(msg.reasoningActive)}
                      durationMs={msg.reasoningMs}
                    />
                  )}
                  {isUser && msg.attachments && msg.attachments.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {msg.attachments.map((file, index) => (
                        <span
                          key={`${file.name}-${index}`}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-primary/20 bg-background/60 px-2 py-1 text-xs text-foreground/80"
                        >
                          {file.kind === "image" ? (
                            <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="truncate">{file.name}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : isStreamingThis ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="prose prose-sm max-w-none space-y-2 text-sm leading-7 text-foreground/90 selection:bg-accent/50 prose-headings:font-semibold prose-headings:tracking-tight prose-a:underline-offset-4 prose-blockquote:border-primary/40 prose-table:text-sm">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={markdownRenderers}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  )}
                  {!isUser && !isStreamingThis && msg.content && (
                    <div className="mt-2 -ml-2.5">
                      <CopyMessageButton text={msg.content} />
                    </div>
                  )}
                  {!isUser &&
                    isStreamingThis &&
                    runPhase === "action" &&
                    !msg.toolCalls?.length && (
                      <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Preparing an action…
                      </p>
                    )}
                  {!isUser &&
                    msg.toolCalls?.map((call) => (
                      <SavePromptCard
                        key={call.id}
                        workspaceId={workspaceId}
                        title={call.draft?.title}
                        content={call.draft?.content}
                        category={call.draft?.category}
                        status={call.status}
                        error={call.error}
                        onApprove={() =>
                          void handleApproveToolCall(msg.id, call)
                        }
                        onDismiss={() =>
                          updateToolCall(msg.id, call.id, {
                            status: "dismissed",
                            error: undefined,
                          })
                        }
                      />
                    ))}
                </div>

                {isUser && (
                  <UserMessageAvatar
                    avatarUrl={userAvatarUrl}
                    fullName={userFullName}
                  />
                )}
              </div>
            );
          })}

          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="flex items-center gap-4 max-w-3xl mx-auto animate-pulse">
              <div className="h-8 w-8 rounded-full border border-primary/30 bg-primary/10 flex items-center justify-center text-primary shadow-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
              <span className="text-sm text-muted-foreground italic">
                {PROJECT_NAME} AI is generating response...
              </span>
            </div>
          )}
        </div>
      </div>

      <div
        ref={composerRef}
        className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-background via-background/95 to-transparent pt-10 pb-4 sm:pb-6 px-3 sm:px-8 z-10 pointer-events-none"
      >
        <div className="max-w-3xl mx-auto w-full pointer-events-auto">
          <form
            onSubmit={(e) => void handleChatSubmit(e)}
            className="relative flex flex-col rounded-3xl border border-border/60 bg-card/90 p-3 shadow-sm backdrop-blur-md transition-all focus-within:border-primary/60 focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_14%,transparent),0_0_28px_-6px_color-mix(in_oklab,var(--primary)_55%,transparent)]"
          >
            {attachments.items.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2 px-1">
                {attachments.items.map((item) => (
                  <AttachmentChip
                    key={item.id}
                    item={item}
                    onRemove={() => attachments.remove(item.id)}
                    disabled={isLoading}
                  />
                ))}
              </div>
            )}

            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onPaste={(e) => {
                if (e.clipboardData.files.length > 0) {
                  e.preventDefault();
                  attachments.addFiles(e.clipboardData.files);
                }
              }}
              placeholder={
                voice.isListening
                  ? "Listening..."
                  : `Ask ${PROJECT_NAME} AI anything...`
              }
              disabled={isLoading}
              className="w-full resize-none bg-transparent px-2 pb-2 pt-1 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none min-h-[40px] max-h-[160px] leading-relaxed"
            />

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ATTACH_ACCEPT}
              className="hidden"
              onChange={(e) => {
                if (e.target.files) attachments.addFiles(e.target.files);
                e.target.value = "";
              }}
            />

            <div className="mt-1 flex items-center gap-2 border-t border-border/50 pt-3">
              {voice.isListening ? (
                <VoiceWaveform activityRef={voice.activityRef} />
              ) : (
                <>
                  <PromptPicker
                    workspaceId={workspaceId}
                    disabled={isLoading}
                    triggerClassName={ROUND_BUTTON}
                    onSelect={(content) => {
                      setInput(content);
                      textareaRef.current?.focus();
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={isLoading}
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Attach files"
                    title="Attach PDF, DOCX, TXT, MD or images"
                    className={ROUND_BUTTON}
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <span className="flex-1" />
                </>
              )}

              {voice.isSupported && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleMicClick}
                  disabled={isLoading}
                  aria-label={
                    voice.isListening ? "Stop voice input" : "Start voice input"
                  }
                  aria-pressed={voice.isListening}
                  title={voice.isListening ? "Stop voice input" : "Voice input"}
                  className={cn(
                    ROUND_BUTTON,
                    voice.isListening &&
                      "border-destructive/40 bg-destructive/15 text-destructive hover:bg-destructive/20 hover:text-destructive animate-pulse",
                  )}
                >
                  {voice.isListening ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </Button>
              )}

              <Button
                type="submit"
                disabled={
                  (!input.trim() && attachments.items.length === 0) ||
                  isLoading ||
                  attachments.isReading
                }
                size="icon"
                aria-label="Send message"
                className="h-9 w-9 shrink-0 rounded-full bg-primary text-primary-foreground shadow-sm transition-all hover:scale-105 hover:bg-primary/90 disabled:opacity-30 disabled:hover:scale-100"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </form>
          <p className="text-xs text-center text-muted-foreground/60 mt-2">
            {PROJECT_NAME} AI can make mistakes. Verify important code blocks.
          </p>
        </div>
      </div>
    </div>
  );
}
