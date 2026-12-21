import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { getPrompts } from "@/src/lib/actions/prompts";
import { PromptPicker } from "./prompt-picker";

jest.mock("@/src/lib/actions/prompts", () => ({ getPrompts: jest.fn() }));
jest.mock("sonner", () => ({
  toast: { error: jest.fn(), success: jest.fn() },
}));
const load = jest.mocked(getPrompts);
const open = () =>
  fireEvent.click(screen.getByRole("button", { name: "Insert prompt" }));

describe("PromptPicker", () => {
  beforeEach(() => jest.clearAllMocks());

  it("loads on open and inserts the chosen prompt", async () => {
    load.mockResolvedValue([
      { id: "1", title: "Fix", content: "Fix this" },
    ] as never);
    const onSelect = jest.fn();
    render(<PromptPicker workspaceId="ws1" onSelect={onSelect} />);
    expect(load).not.toHaveBeenCalled();
    open();
    fireEvent.click(await screen.findByRole("button", { name: /Fix this/ }));
    expect(load).toHaveBeenCalledWith("ws1");
    expect(onSelect).toHaveBeenCalledWith("Fix this");
    expect(toast.success).toHaveBeenCalledWith('Inserted "Fix"');
  });

  it("shows the empty message", async () => {
    load.mockResolvedValue([]);
    render(<PromptPicker workspaceId="ws1" onSelect={jest.fn()} />);
    open();
    expect(await screen.findByText(/No prompts available/)).toBeInTheDocument();
  });

  it("reports a failed load", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    load.mockRejectedValue(new Error("x"));
    render(<PromptPicker workspaceId="ws1" onSelect={jest.fn()} />);
    open();
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Failed to load prompts."),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not load prompts",
    );
    expect(screen.queryByText(/No prompts available/)).not.toBeInTheDocument();
  });

  it("can be disabled", () => {
    render(<PromptPicker workspaceId="ws1" onSelect={jest.fn()} disabled />);
    expect(
      screen.getByRole("button", { name: "Insert prompt" }),
    ).toBeDisabled();
  });
});
