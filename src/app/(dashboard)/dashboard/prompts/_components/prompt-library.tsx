"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/src/components/ui/alert-dialog";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { PROMPT_CATEGORIES } from "@/src/constants";
import { cn } from "@/src/lib/utils";
import {
  createPrompt,
  deletePrompt,
  getPrompts,
  toggleFavoritePrompt,
  updatePrompt,
} from "@/src/lib/actions/prompts";
import { createZodResolver } from "@/src/lib/resolvers";
import {
  promptSchema,
  type promptFormValues,
} from "@/src/lib/validation/prompt";
import {
  BookMarked,
  FolderOpen,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

interface Prompt {
  id: string;
  title: string;
  content: string;
  category: string;
  isFavorite: boolean;
  workspaceId: string | null;
  createdAt: Date;
}

interface PromptsLibraryProps {
  workspaces: { id: string; name: string }[];
}

export function PromptsLibrary({ workspaces }: PromptsLibraryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeWorkspaceId = searchParams.get("workspaceId") || "";

  const [promptsList, setPromptsList] = React.useState<Prompt[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadFailed, setLoadFailed] = React.useState(false);
  const [promptToDelete, setPromptToDelete] = React.useState<Prompt | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [loadedWorkspaceId, setLoadedWorkspaceId] =
    React.useState(activeWorkspaceId);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [showFavoritesOnly, setShowFavoritesOnly] = React.useState(false);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingPrompt, setEditingPrompt] = React.useState<Prompt | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [scopeWorkspaceId, setScopeWorkspaceId] = React.useState<string>("");

  if (loadedWorkspaceId !== activeWorkspaceId) {
    setLoadedWorkspaceId(activeWorkspaceId);
    setIsLoading(true);
    setPromptsList([]);
    setLoadFailed(false);
  }

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<promptFormValues>({
    resolver: createZodResolver(promptSchema),
    defaultValues: {
      title: "",
      content: "",
      category: "GENERAL",
      workspaceId: null,
    },
  });

  const mapPrompts = React.useCallback(
    (data: Awaited<ReturnType<typeof getPrompts>>) =>
      data.map((prompt) => ({
        ...prompt,
        createdAt: new Date(prompt.createdAt),
      })),
    [],
  );

  const loadPrompts = React.useCallback(async () => {
    try {
      setIsLoading(true);
      setLoadFailed(false);
      const data = await getPrompts(activeWorkspaceId || null);
      setPromptsList(mapPrompts(data));
    } catch (error) {
      console.error(error);
      setLoadFailed(true);
      toast.error("Failed to load prompts.");
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspaceId, mapPrompts]);

  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await getPrompts(activeWorkspaceId || null);
        if (cancelled) return;
        setPromptsList(mapPrompts(data));
      } catch (error) {
        if (cancelled) return;
        console.error(error);
        setLoadFailed(true);
        toast.error("Failed to load prompts.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeWorkspaceId, mapPrompts]);

  const openCreateDialog = () => {
    setEditingPrompt(null);
    setScopeWorkspaceId(activeWorkspaceId);
    reset({
      title: "",
      content: "",
      category: "GENERAL",
      workspaceId: activeWorkspaceId || null,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (prompt: Prompt) => {
    setEditingPrompt(prompt);
    setScopeWorkspaceId(prompt.workspaceId ?? "");
    reset({
      title: prompt.title,
      content: prompt.content,
      category: prompt.category as promptFormValues["category"],
      workspaceId: prompt.workspaceId,
    });
    setDialogOpen(true);
  };

  const onSubmit = async (values: promptFormValues) => {
    try {
      setIsSaving(true);
      const payload = {
        ...values,
        workspaceId: scopeWorkspaceId || null,
      };

      const result = editingPrompt
        ? await updatePrompt(editingPrompt.id, payload)
        : await createPrompt(payload);

      if (!result.success) {
        toast.error(result.error ?? "Failed to save prompt.");
        return;
      }

      toast.success(editingPrompt ? "Prompt updated." : "Prompt created.");
      setDialogOpen(false);
      await loadPrompts();
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong while saving the prompt.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setIsDeleting(true);
      const result = await deletePrompt(id);
      if (!result.success) {
        toast.error(result.error ?? "Failed to delete prompt.");
        return;
      }
      toast.success("Prompt deleted.");
      setPromptsList((prev) => prev.filter((prompt) => prompt.id !== id));
      setPromptToDelete(null);
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete prompt.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleFavorite = async (prompt: Prompt) => {
    const result = await toggleFavoritePrompt(prompt.id, !prompt.isFavorite);
    if (!result.success) {
      toast.error(result.error ?? "Failed to update favorite.");
      return;
    }
    setPromptsList((prev) =>
      prev.map((item) =>
        item.id === prompt.id
          ? { ...item, isFavorite: !prompt.isFavorite }
          : item,
      ),
    );
  };

  const filteredPrompts = promptsList.filter((prompt) => {
    const matchesSearch =
      prompt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prompt.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      categoryFilter === "all" || prompt.category === categoryFilter;
    const matchesFavorite = !showFavoritesOnly || prompt.isFavorite;
    return matchesSearch && matchesCategory && matchesFavorite;
  });

  const workspaceNameById = (id: string | null) => {
    if (!id) return "All workspaces";
    return workspaces.find((ws) => ws.id === id)?.name ?? "Workspace";
  };

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-primary/60" />
      </div>
    );
  }

  if (loadFailed) {
    return (
      <div
        role="alert"
        className="flex flex-1 flex-col items-center justify-center gap-3 h-full px-6 text-center"
      >
        <p className="text-base font-semibold text-foreground">
          Could not load your prompts
        </p>
        <p className="text-sm text-muted-foreground">
          Your saved prompts are not lost. Please try again.
        </p>
        <Button
          onClick={() => void loadPrompts()}
          className="h-10 rounded-xl px-5 text-sm"
        >
          Try again
        </Button>
      </div>
    );
  }

  const hasNoPrompts = promptsList.length === 0;

  const clearFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setShowFavoritesOnly(false);
  };

  return (
    <div className="flex flex-1 flex-col h-full overflow-hidden animate-in fade-in duration-300">
      <div className="flex flex-col gap-5 border-b border-border/50 pb-6 shrink-0">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="relative flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary shadow-[0_0_24px_-6px_var(--primary)]">
              <BookMarked className="h-5 w-5" />
            </span>
            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Prompt Library
              </h1>
              <p className="text-sm text-muted-foreground">
                Save reusable prompts and insert them directly into chat.
              </p>
            </div>
          </div>
          <Button
            onClick={openCreateDialog}
            className="h-10 rounded-xl px-4 text-sm font-medium flex items-center gap-2 shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus className="h-4 w-4" />
            New Prompt
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-muted-foreground/60" />
            <input
              type="text"
              placeholder="Search prompts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 w-full rounded-xl border border-border/60 bg-card/60 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground/60 shadow-sm outline-none transition-colors focus:border-primary/50 focus:ring-3 focus:ring-primary/15"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 rounded-xl border border-border/60 bg-card/60 px-3 text-sm text-foreground shadow-sm outline-none transition-colors focus:border-primary/50 focus:ring-3 focus:ring-primary/15"
          >
            <option value="all">All categories</option>
            {PROMPT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant={showFavoritesOnly ? "default" : "outline"}
            onClick={() => setShowFavoritesOnly((prev) => !prev)}
            aria-pressed={showFavoritesOnly}
            className="h-10 rounded-xl px-4 text-sm"
          >
            <Star
              className={cn(
                "h-4 w-4 mr-1.5",
                showFavoritesOnly && "fill-current",
              )}
            />
            Favorites
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pt-6 pb-10 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {filteredPrompts.length === 0 ? (
          <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border/70 bg-card/40 px-6 py-16 text-center">
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-0 h-40 w-72 -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
            />
            <span className="relative mb-4 flex size-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary">
              <BookMarked className="h-5 w-5" />
            </span>
            <p className="relative text-base font-semibold text-foreground">
              {hasNoPrompts ? "No prompts yet" : "No matching prompts"}
            </p>
            <p className="relative mt-1.5 max-w-xs text-sm text-muted-foreground">
              {hasNoPrompts
                ? "Create your first reusable prompt to speed up your AI workflows."
                : "Try a different search, category or favorites filter."}
            </p>
            <Button
              onClick={hasNoPrompts ? openCreateDialog : clearFilters}
              className="relative mt-5 h-10 rounded-xl px-5 text-sm"
            >
              {hasNoPrompts ? "Create Prompt" : "Clear filters"}
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredPrompts.map((prompt, index) => (
              <div
                key={prompt.id}
                style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                className="group relative flex flex-col gap-3 rounded-2xl border border-border/60 bg-card/70 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:fill-mode-backwards"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="min-w-0 truncate text-base font-semibold text-foreground">
                    {prompt.title}
                  </h3>
                  <div className="flex shrink-0 items-center gap-0.5 -mr-1.5 -mt-1">
                    <button
                      type="button"
                      onClick={() => void handleToggleFavorite(prompt)}
                      className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-amber-500"
                      aria-label="Toggle favorite"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          prompt.isFavorite
                            ? "fill-amber-500 text-amber-500"
                            : ""
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditDialog(prompt)}
                      className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-muted hover:text-foreground [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100"
                      aria-label="Edit prompt"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPromptToDelete(prompt)}
                      className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100"
                      aria-label="Delete prompt"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                  {prompt.content}
                </p>

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                  <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    {prompt.category}
                  </span>
                  <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-border/70 px-2.5 py-0.5 text-xs text-muted-foreground">
                    <FolderOpen className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {workspaceNameById(prompt.workspaceId)}
                    </span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-popover border border-border rounded-2xl sm:max-w-lg">
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">
                {editingPrompt ? "Edit Prompt" : "Create Prompt"}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="title" className="text-sm">
                  Title
                </Label>
                <Input
                  id="title"
                  className="h-11 rounded-xl text-sm"
                  {...register("title")}
                />
                {errors.title && (
                  <p className="text-xs text-destructive">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="content" className="text-sm">
                  Prompt content
                </Label>
                <textarea
                  id="content"
                  rows={6}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground outline-none transition-colors focus:border-primary/50 focus:ring-3 focus:ring-primary/15 resize-none"
                  {...register("content")}
                />
                {errors.content && (
                  <p className="text-xs text-destructive">
                    {errors.content.message}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="category" className="text-sm">
                    Category
                  </Label>
                  <select
                    id="category"
                    className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition-colors focus:border-primary/50 focus:ring-3 focus:ring-primary/15"
                    {...register("category")}
                  >
                    {PROMPT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="scope" className="text-sm">
                    Scope
                  </Label>
                  <select
                    id="scope"
                    value={scopeWorkspaceId}
                    onChange={(e) => setScopeWorkspaceId(e.target.value)}
                    className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none transition-colors focus:border-primary/50 focus:ring-3 focus:ring-primary/15"
                  >
                    <option value="">All workspaces</option>
                    {workspaces.map((workspace) => (
                      <option key={workspace.id} value={workspace.id}>
                        {workspace.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="rounded-xl text-sm h-10"
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-xl text-sm h-10"
                disabled={isSaving}
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : editingPrompt ? (
                  "Save changes"
                ) : (
                  "Create prompt"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={promptToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setPromptToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this prompt?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{promptToDelete?.title}&quot; will be permanently deleted.
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={() => {
                if (promptToDelete) void handleDelete(promptToDelete.id);
              }}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
