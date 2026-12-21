import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import * as actions from "@/src/lib/actions/prompts";
import { PromptsLibrary } from "./prompt-library";

jest.mock("@/src/lib/actions/prompts", () => ({
  getPrompts: jest.fn(),
  createPrompt: jest.fn(),
  updatePrompt: jest.fn(),
  deletePrompt: jest.fn(),
  toggleFavoritePrompt: jest.fn(),
}));
jest.mock("sonner", () => ({
  toast: { error: jest.fn(), success: jest.fn() },
}));
const mockParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn() }),
  useSearchParams: () => mockParams,
}));

const api = jest.mocked(actions);
const prompt = (id: string, extra = {}) => ({
  id,
  title: `Title ${id}`,
  content: `Body ${id}`,
  category: "GENERAL",
  isFavorite: false,
  workspaceId: null,
  createdAt: new Date(),
  ...extra,
});

async function setup(
  list = [prompt("a"), prompt("b", { category: "Coding", isFavorite: true })],
) {
  api.getPrompts.mockResolvedValue(list as never);
  render(<PromptsLibrary workspaces={[{ id: "ws1", name: "Work" }]} />);
  await screen.findByRole("heading", { name: "Prompt Library" });
}
const has = (title: string) =>
  screen.queryByRole("heading", { name: title }) !== null;

describe("PromptsLibrary", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows the empty state", async () => {
    await setup([]);
    expect(screen.getByText("No prompts yet")).toBeInTheDocument();
  });

  it("filters by search, category and favorite", async () => {
    await setup();
    const search = screen.getByPlaceholderText("Search prompts...");
    fireEvent.change(search, { target: { value: "body A" } });
    expect([has("Title a"), has("Title b")]).toEqual([true, false]);
    fireEvent.change(search, { target: { value: "" } });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "Coding" },
    });
    expect([has("Title a"), has("Title b")]).toEqual([false, true]);
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "all" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Favorites" }));
    expect([has("Title a"), has("Title b")]).toEqual([false, true]);
  });

  it("validates, then creates a prompt", async () => {
    const user = userEvent.setup();
    api.createPrompt.mockResolvedValue({ success: true } as never);
    await setup([]);
    await user.click(screen.getByRole("button", { name: "New Prompt" }));
    await user.click(screen.getByRole("button", { name: "Create prompt" }));
    expect(await screen.findByText("Title is required")).toBeInTheDocument();
    expect(api.createPrompt).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Title"), "New");
    await user.type(screen.getByLabelText("Prompt content"), "Text");
    await user.click(screen.getByRole("button", { name: "Create prompt" }));
    await waitFor(() =>
      expect(api.createPrompt).toHaveBeenCalledWith({
        title: "New",
        content: "Text",
        category: "GENERAL",
        workspaceId: null,
      }),
    );
    expect(toast.success).toHaveBeenCalledWith("Prompt created.");
  });

  it("edits a prompt and keeps the dialog open on failure", async () => {
    const user = userEvent.setup();
    api.updatePrompt.mockResolvedValue({ success: false, error: "No access" });
    await setup([prompt("a")]);
    await user.click(screen.getByRole("button", { name: "Edit prompt" }));
    expect(screen.getByLabelText("Title")).toHaveValue("Title a");
    await user.selectOptions(screen.getByLabelText("Scope"), "ws1");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("No access"));
    expect(api.updatePrompt).toHaveBeenCalledWith(
      "a",
      expect.objectContaining({ workspaceId: "ws1" }),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  const openDelete = async () => {
    fireEvent.click(screen.getByRole("button", { name: "Delete prompt" }));
    return screen.findByRole("alertdialog", { name: "Delete this prompt?" });
  };
  const confirmDelete = () =>
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

  it("deletes only after confirmation", async () => {
    api.deletePrompt.mockResolvedValue({ success: true });
    await setup([prompt("a")]);
    expect(await openDelete()).toHaveTextContent("Title a");
    expect(api.deletePrompt).not.toHaveBeenCalled();
    confirmDelete();
    await waitFor(() => expect(has("Title a")).toBe(false));
    expect(api.deletePrompt).toHaveBeenCalledWith("a");
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
  });

  it("keeps the prompt when deletion is cancelled", async () => {
    await setup([prompt("a")]);
    await openDelete();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(api.deletePrompt).not.toHaveBeenCalled();
    expect(has("Title a")).toBe(true);
  });

  it.each([
    [
      "is refused",
      () =>
        api.deletePrompt.mockResolvedValue({
          success: false,
          error: "No access",
        }),
      "No access",
    ],
    [
      "throws",
      () => api.deletePrompt.mockRejectedValue(new Error("offline")),
      "Failed to delete prompt.",
    ],
  ])(
    "keeps the dialog open when deletion %s",
    async (_name, arrange, message) => {
      jest.spyOn(console, "error").mockImplementation(() => {});
      arrange();
      await setup([prompt("a")]);
      await openDelete();
      confirmDelete();
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    },
  );

  it("says nothing matches, and clears the filters", async () => {
    await setup([prompt("a")]);
    fireEvent.change(screen.getByPlaceholderText("Search prompts..."), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("No matching prompts")).toBeInTheDocument();
    expect(screen.queryByText("No prompts yet")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(has("Title a")).toBe(true);
  });

  it("shows a load error instead of an empty library, then retries", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    api.getPrompts.mockRejectedValueOnce(new Error("db down"));
    api.getPrompts.mockResolvedValue([prompt("a")] as never);
    render(<PromptsLibrary workspaces={[]} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load your prompts",
    );
    expect(screen.queryByText("No prompts yet")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Title a" }),
    ).toBeInTheDocument();
  });

  it("toggles favorite, and reports a failure", async () => {
    api.toggleFavoritePrompt.mockResolvedValue({
      success: false,
      error: "Nope",
    });
    await setup([prompt("a")]);
    fireEvent.click(screen.getByRole("button", { name: "Toggle favorite" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Nope"));
    expect(api.toggleFavoritePrompt).toHaveBeenCalledWith("a", true);
  });
});
