"use client";

import { Button } from "@/src/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { deleteChat, togglePinChat, updateChat } from "@/src/lib/actions/chat";
import { cn } from "@/src/lib/utils";
import {
  Check,
  Edit,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Pin,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";

interface Chat {
  id: string;
  title: string;
  workspaceId: string;
  created_at: string;
  isPinned: boolean;
}

type OptimisticAction =
  | { type: "delete"; id: string }
  | { type: "update_title"; id: string; title: string }
  | { type: "toggle_pin"; id: string; isPinned: boolean };

interface ChatItemRowProps {
  chat: Chat;
  onChatDeleted: (id: string) => void;
  onChatUpdated: (id: string, newTitle: string) => void;
  onChatPinToggled: (id: string, isPinned: boolean) => void;
  setOptimistic: (action: OptimisticAction) => void;
}

export function ChatItemRow({
  chat,
  onChatDeleted,
  onChatUpdated,
  onChatPinToggled,
  setOptimistic,
}: ChatItemRowProps) {
  const [isEditing, setIsEditing] = React.useState<boolean>(false);
  const [editTitle, setEditTitle] = React.useState<string>(chat.title);

  const [isPending, startTransition] = React.useTransition();
  const [currentAction, setCurrentAction] = React.useState<
    "delete" | "rename" | "pin" | null
  >(null);

  const handleUpdateTitle = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!editTitle.trim() || editTitle.trim() === chat.title || isPending) {
      setIsEditing(false);
      return;
    }
    const targetTitle = editTitle.trim();
    setIsEditing(false);
    setCurrentAction("rename");

    startTransition(async () => {
      setOptimistic({ type: "update_title", id: chat.id, title: targetTitle });
      try {
        const res = await updateChat(chat.id, targetTitle);
        if (res.success) {
          onChatUpdated(chat.id, targetTitle);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setCurrentAction(null);
      }
    });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isPending) return;

    setCurrentAction("delete");

    startTransition(async () => {
      setOptimistic({ type: "delete", id: chat.id });

      try {
        const res = await deleteChat(chat.id);
        if (res.success) {
          onChatDeleted(chat.id);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setCurrentAction(null);
      }
    });
  };

  const handleTogglePin = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isPending) return;

    const nextPinState = !chat.isPinned;
    setCurrentAction("pin");

    startTransition(async () => {
      setOptimistic({
        type: "toggle_pin",
        id: chat.id,
        isPinned: nextPinState,
      });
      try {
        const res = await togglePinChat(chat.id, nextPinState);
        if (res.success) {
          onChatPinToggled(chat.id, nextPinState);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setCurrentAction(null);
      }
    });
  };

  if (isEditing) {
    return (
      <div className="flex items-center justify-between p-4 bg-accent/60 ring-1 ring-inset ring-primary/30 border-b border-border/30 last:border-0">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <MessageSquare className="h-4 w-4 text-primary shrink-0" />
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleUpdateTitle(e)}
            autoFocus
            className="text-sm font-medium bg-transparent text-foreground border-b border-border focus:border-primary focus:outline-none flex-1 min-w-0 py-1"
          />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            size={"icon"}
            variant={"ghost"}
            onClick={(e) => handleUpdateTitle(e)}
            className={
              "h-8 w-8 rounded-lg text-emerald-500 hover:text-emerald-600 hover:bg-emerald-500/10"
            }
          >
            <Check className="h-4 w-4" />
          </Button>
          <Button
            size={"icon"}
            variant={"ghost"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setEditTitle(chat.title);
              setIsEditing(false);
            }}
            className={
              "h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
            }
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Link
      href={`/dashboard/chat/${chat.id}`}
      className={cn(
        "flex items-center justify-between p-4 bg-transparent hover:bg-accent/50 transition-colors group relative border-b border-border/30 last:border-0",
      )}
    >
      <div className="flex items-center gap-3 min-w-0 pr-20">
        {isPending && currentAction === "rename" ? (
          <Loader2 className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground transition-colors shrink-0" />
        ) : (
          <MessageSquare className="h-4 w-4 text-muted-foreground/60 transition-colors group-hover:text-primary shrink-0" />
        )}

        <span
          className={cn(
            "text-sm font-medium text-foreground/80 group-hover:text-foreground truncate transition-colors ",

            isPending &&
              currentAction === "rename" &&
              "text-muted-foreground/40",
          )}
        >
          {chat.title}
        </span>

        {chat.isPinned && (
          <Pin className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0 rotate-45 ml-1" />
        )}
      </div>

      <div
        className="flex items-center gap-1.5 absolute right-3"
        onClick={(e) => e.preventDefault()}
      >
        <Button
          size="icon"
          variant={"ghost"}
          onClick={handleTogglePin}
          disabled={isPending}
          className={cn(
            "h-8 w-8 rounded-lg border border-transparent transition-all shadow-sm",
            chat.isPinned
              ? "opacity-100 border-border/40 bg-background text-amber-500"
              : "opacity-100 md:opacity-0 md:group-hover:opacity-100 text-muted-foreground/60 hover:text-foreground hover:bg-background hover:border-border/40",
          )}
        >
          {isPending && currentAction === "pin" ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : (
            <Pin
              className={cn("h-3.5 w-3.5", chat.isPinned && "fill-amber-500")}
            />
          )}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                size="icon"
                variant="ghost"
                disabled={isPending && currentAction === "delete"}
                className={
                  "h-8 w-8 opacity-100 md:opacity-0 md:group-hover:opacity-100 data-[state=open]:opacity-100 transition-opacity rounded-lg border border-transparent hover:border-border/60 hover:bg-background shadow-sm"
                }
              >
                {isPending && currentAction === "delete" ? (
                  <Loader2 className="h-4 w-4 animate-spin text-destructive" />
                ) : (
                  <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            }
          />
          <DropdownMenuContent
            align="end"
            className={
              "w-36 rounded-xl border-border/60 bg-popover p-1.5 shadow-md"
            }
          >
            <DropdownMenuItem
              onClick={(e) => {
                e.preventDefault();
                setIsEditing(true);
              }}
              className={
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground focus:bg-accent focus:text-foreground cursor-pointer"
              }
            >
              <Edit className="h-3.5 w-3.5" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleDelete}
              className={
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground focus:bg-accent focus:text-foreground cursor-pointer"
              }
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </Link>
  );
}
