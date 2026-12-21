import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EventType } from "@ag-ui/core";
import { toast } from "sonner";
import { createPrompt } from "@/src/lib/actions/prompts";
import { CREDITS_CONSUMED_EVENT } from "@/src/constants";
import { ChatInterface } from "./chat-interface";

const mockRun = jest.fn();
jest.mock("@ag-ui/client", () => ({
  HttpAgent: jest.fn().mockImplementation(() => ({ runAgent: mockRun })),
}));
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: jest.fn() }) }));
jest.mock("sonner", () => ({ toast: { error: jest.fn(), success: jest.fn() } }));
jest.mock("@/src/lib/actions/prompts", () => ({ createPrompt: jest.fn() }));
jest.mock("@/src/components/shared/dashboard/prompt-picker", () => ({
  PromptPicker: ({ onSelect }: { onSelect: (c: string) => void }) => (
    <button type="button" onClick={() => onSelect("saved prompt")}>pick</button>
  ),
}));
// These ship as ESM only; Jest does not transform node_modules.
jest.mock("react-markdown", () => ({
  __esModule: true,
  default: ({ children }: { children: string }) => <div>{children}</div>,
}));
jest.mock("remark-gfm", () => ({ __esModule: true, default: () => {} }));
jest.mock("react-syntax-highlighter", () => ({ Prism: () => null }));
jest.mock("react-syntax-highlighter/dist/esm/styles/prism", () => ({ oneDark: {} }));
jest.mock("@/src/app/(landing)/_components/motion/use-motion", () => ({
  usePrefersReducedMotion: () => true,
}));

type Emit = (type: EventType, extra?: object) => void;
/** Makes the fake agent send the given events, then optionally fail. */
function agentSends(script: (emit: Emit) => void, failure?: object) {
  mockRun.mockImplementation(async (_input, subscriber) => {
    script((type, extra = {}) =>
      subscriber.onEvent({ event: { type, ...extra } }),
    );
    if (failure) throw failure;
  });
}

const renderChat = (initialMessages: Parameters<typeof ChatInterface>[0]["initialMessages"] = []) =>
  render(
    <ChatInterface
      chatId="c1"
      workspaceId="ws1"
      initialMessages={initialMessages}
      userAvatarUrl=""
      userFullName="Asha"
    />,
  );
const box = () => screen.getByRole("textbox");
async function send(text: string) {
  fireEvent.change(box(), { target: { value: text } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  });
}

describe("ChatInterface", () => {
  let id = 0;
  const credits = jest.fn();

  beforeAll(() => {
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    HTMLElement.prototype.scrollTo = jest.fn();
    Object.defineProperty(globalThis.crypto, "randomUUID", {
      configurable: true,
      value: () => `id-${++id}`,
    });
    window.addEventListener(CREDITS_CONSUMED_EVENT, credits);
  });
  beforeEach(() => jest.clearAllMocks());

  it("shows saved messages and their attachments", () => {
    renderChat([
      { id: "u", role: "user", content: "Question", attachments: [{ name: "a.pdf", kind: "document" }] },
      { id: "a", role: "assistant", content: "Answer" },
    ]);
    expect(screen.getByText("Question")).toBeInTheDocument();
    expect(screen.getByText("a.pdf")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy response" })).toBeInTheDocument();
    expect(screen.queryByText("What's on your mind?")).not.toBeInTheDocument();
  });

  it("copies a response", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    renderChat([{ id: "a", role: "assistant", content: "Answer" }]);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy response" }));
    });
    expect(writeText).toHaveBeenCalledWith("Answer");
    expect(screen.getByRole("button", { name: "Response copied" })).toBeInTheDocument();
  });

  it("does not send an empty message", () => {
    renderChat();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(mockRun).not.toHaveBeenCalled();
  });

  it("sends on Enter but not on Shift+Enter", async () => {
    agentSends(() => {});
    renderChat();
    fireEvent.change(box(), { target: { value: "Hi" } });
    fireEvent.keyDown(box(), { key: "Enter", shiftKey: true });
    expect(mockRun).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.keyDown(box(), { key: "Enter" });
    });
    expect(mockRun).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["while an IME is composing", { isComposing: true }],
    ["for Safari's IME keypress", { keyCode: 229 }],
  ])("does not send on Enter %s", (_name, extra) => {
    renderChat();
    fireEvent.change(box(), { target: { value: "namaste" } });
    fireEvent.keyDown(box(), { key: "Enter", ...extra });
    expect(mockRun).not.toHaveBeenCalled();
    expect(box()).toHaveValue("namaste");
  });

  it("streams reasoning and text, counting one credit", async () => {
    agentSends((emit) => {
      emit(EventType.REASONING_START);
      emit(EventType.REASONING_MESSAGE_CONTENT, { delta: "because" });
      emit(EventType.REASONING_END);
      emit(EventType.TEXT_MESSAGE_START);
      emit(EventType.TEXT_MESSAGE_CONTENT, { delta: "Hello " });
      emit(EventType.TEXT_MESSAGE_CONTENT, { delta: "world" });
    });
    renderChat();
    await send("Hi");
    expect(screen.getByText("Hello world")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Thought for/ })).toBeInTheDocument();
    expect(box()).toHaveValue("");
    expect(credits).toHaveBeenCalledTimes(1);
  });

  it("restores the message when credits run out", async () => {
    agentSends(() => {}, { status: 402 });
    renderChat();
    await send("Hi");
    expect(box()).toHaveValue("Hi");
    expect(toast.error).toHaveBeenCalledWith(
      "You have used all your message credits.",
      expect.anything(),
    );
    expect(credits).not.toHaveBeenCalled();
  });

  it.each([
    [{ status: 429, message: "HTTP 429: Slow down" }, "Slow down"],
    [{ status: 500 }, "Failed to send message. Please try again."],
  ])("shows a useful error for %j", async (failure, shown) => {
    agentSends(() => {}, Object.assign(new Error((failure as { message?: string }).message), failure));
    renderChat();
    await send("Hi");
    expect(toast.error).toHaveBeenCalledWith(shown);
    expect(box()).toHaveValue("Hi");
  });

  it("shows the server's run error", async () => {
    agentSends((emit) => emit(EventType.RUN_ERROR, { message: "Model is busy" }));
    renderChat();
    await send("Hi");
    expect(toast.error).toHaveBeenCalledWith("Model is busy");
    expect(box()).toHaveValue("Hi");
  });

  it("keeps a partial answer when the stream breaks", async () => {
    agentSends((emit) => {
      emit(EventType.TEXT_MESSAGE_START);
      emit(EventType.TEXT_MESSAGE_CONTENT, { delta: "Half" });
    }, new Error("cut"));
    renderChat();
    await send("Hi");
    expect(screen.getByText("Half")).toBeInTheDocument();
    expect(box()).toHaveValue("");
    expect(toast.error).toHaveBeenCalledWith("The response was interrupted.");
  });

  const proposePrompt = (args: string) =>
    agentSends((emit) => {
      emit(EventType.TOOL_CALL_START, { toolCallId: "t", toolCallName: "save_prompt" });
      emit(EventType.TOOL_CALL_ARGS, { toolCallId: "t", delta: args });
      emit(EventType.TOOL_CALL_END, { toolCallId: "t" });
    });
  const draft = JSON.stringify({ title: "T", content: "C", category: "Coding" });

  it("saves a proposed prompt only after approval", async () => {
    proposePrompt(draft);
    jest.mocked(createPrompt).mockResolvedValue({ success: true } as never);
    renderChat();
    await send("save it");
    expect(createPrompt).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });
    expect(createPrompt).toHaveBeenCalledWith({
      title: "T", content: "C", category: "Coding", workspaceId: "ws1",
    });
    expect(screen.getByText("Saved to this workspace")).toBeInTheDocument();
  });

  it("lets the person retry a failed save or dismiss it", async () => {
    proposePrompt(draft);
    jest.mocked(createPrompt).mockRejectedValue(new Error("offline"));
    renderChat();
    await send("save it");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/try again/));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.getByText(/Nothing was saved/)).toBeInTheDocument();
  });

  it("marks unreadable tool arguments as invalid", async () => {
    proposePrompt("{broken");
    renderChat();
    await send("save it");
    expect(screen.getByText(/details were incomplete/)).toBeInTheDocument();
  });

  it("fills the box from the prompt picker", () => {
    renderChat();
    fireEvent.click(screen.getByRole("button", { name: "pick" }));
    expect(box()).toHaveValue("saved prompt");
  });

  it("hides the mic where speech is unsupported", () => {
    renderChat();
    expect(screen.queryByRole("button", { name: "Start voice input" })).not.toBeInTheDocument();
  });
});
