import { PROMPT_CATEGORIES } from "@/src/constants";
import type { Tool } from "@ag-ui/core";

/**
 * Frontend tool: the AI can *propose* saving a prompt to the Prompt Library.
 * Nothing is saved until the user presses "Save" on the approval card.
 */
export const SAVE_PROMPT_TOOL_NAME = "save_prompt";

export const SAVE_PROMPT_TOOL: Tool = {
  name: SAVE_PROMPT_TOOL_NAME,
  description:
    "Propose saving a reusable prompt to the user's Prompt Library. Call this only when the user explicitly asks to save a prompt. The user must approve it before anything is saved.",
  parameters: {
    type: "object",
    properties: {
      title: {
        type: "string",
        description: "Short title for the prompt, at most 80 characters.",
      },
      content: {
        type: "string",
        description: "The full text of the prompt to save.",
      },
      category: {
        type: "string",
        enum: [...PROMPT_CATEGORIES],
        description: "Best matching category.",
      },
    },
    required: ["title", "content", "category"],
  },
};

export interface SavePromptDraft {
  title: string;
  content: string;
  category: (typeof PROMPT_CATEGORIES)[number];
}

/** Turns whatever the model sent into a safe draft, or null if unusable. */
export function readSavePromptArgs(args: unknown): SavePromptDraft | null {
  if (!args || typeof args !== "object") return null;
  const raw = args as Record<string, unknown>;

  const title =
    typeof raw.title === "string" ? raw.title.trim().slice(0, 80) : "";
  const content =
    typeof raw.content === "string" ? raw.content.trim().slice(0, 4000) : "";
  if (!title || !content) return null;

  const category = PROMPT_CATEGORIES.find((item) => item === raw.category);

  return { title, content, category: category ?? "GENERAL" };
}
