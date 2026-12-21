"use client";

import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { createWorkspace } from "@/src/lib/actions/workspaces";
import { Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactElement } from "react";
import { toast } from "sonner";

interface WorkspaceCreateModelProps {
  children?: ReactElement;
}

export function WorkspaceCreateModel({ children }: WorkspaceCreateModelProps) {
  const router = useRouter();
  const [isOpen, SetIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [isCreating, setIscreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isCreating) return;

    try {
      setIscreating(true);
      const result = await createWorkspace(name);
      if (result.success && result.data) {
        setName("");
        SetIsOpen(false);
        router.refresh();
      } else {
        toast.error(result.error || "Failed to create workspace");
      }
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong while creating the workspace.");
    } finally {
      setIscreating(false);
    }
  };

  const triggerElement = children ?? (
    <Button
      type="button"
      variant={"ghost"}
      size={"icon"}
      className={
        "h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-primary/10 rounded-lg transition-colors"
      }
    >
      <Plus className="h-4 w-4" />
    </Button>
  );

  return (
    <Dialog open={isOpen} onOpenChange={SetIsOpen}>
      <DialogTrigger render={triggerElement} />
      <DialogContent
        className={"bg-popover border border-border rounded-2xl max-w-sm p-6"}
      >
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className={"text-foreground text-lg font-semibold"}>
              Create workspace
            </DialogTitle>
            <DialogDescription className={"text-muted-foreground text-sm"}>
              Create a new space to organize your AI chats and projects.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="workspace-name"
                className="text-sm text-muted-foreground font-medium"
              >
                Workspace name
              </label>
              <Input
                id="workspace-name"
                placeholder="e.g., Nextjs saas, German study"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl border-border h-10 text-sm"
                maxLength={30}
                required
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => SetIsOpen(false)}
              className={"rounded-xl border-border text-sm h-10"}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className={
                "rounded-xl text-sm h-10 bg-primary text-primary-foreground font-medium"
              }
              disabled={isCreating}
            >
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
