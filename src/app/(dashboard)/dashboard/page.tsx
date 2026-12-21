"use client";

import { ChatsList } from "@/src/components/shared/dashboard/chats-list";
import { WorkspaceCreateModel } from "@/src/components/shared/dashboard/workspace-create-model";
import { Button } from "@/src/components/ui/button";
import { PROJECT_NAME } from "@/src/constants";
import { createChat, getChats } from "@/src/lib/actions/chat";
import {
  LayoutGrid,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  Plus,
  Sparkles,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

interface Chat {
  id: string;
  title: string;
  workspaceId: string;
  created_at: string;
  isPinned: boolean;
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const activeWorkspaceId = searchParams.get("workspaceId") || "";
  const [chatsList, setChatsList] = useState<Chat[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCreatingTop, setIsCreatingTop] = useState<boolean>(false);
  const [isCreatingCenter, setIsCreatingCenter] = useState<boolean>(false);

  useEffect(() => {
    if (!activeWorkspaceId) return;

    const loadWorkspaceChats = async () => {
      try {
        setIsLoading(true);
        const data = await getChats(activeWorkspaceId);

        const formattedData = data.map((c) => ({
          ...c,
          created_at: new Date(c.created_at).toISOString(),
          isPinned: c.isPinned || false,
        }));

        setChatsList(formattedData);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    loadWorkspaceChats();
  }, [activeWorkspaceId]);

  const anyCreating = isCreatingTop || isCreatingCenter;

  if (activeWorkspaceId && isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-transparent h-full">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground/30" />
      </div>
    );
  }

  if (activeWorkspaceId) {
    return (
      <div className="flex flex-1 justify-center bg-transparent h-full overflow-y-auto">
        <div className="max-w-4xl w-full flex flex-col pt-6 sm:pt-10 px-1 sm:px-8 pb-16 animate-in fade-in duration-300">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-border/40 mb-8 sm:mb-10 shrink-0">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground flex items-center gap-2.5">
                <Sparkles className="h-5 w-5 text-primary" />
                Workspace Dashboard
              </h1>
              <p className="text-sm text-muted-foreground">
                Manage your ongoing thread, pinned reference contexts, and quick
                sessions
              </p>
            </div>

            {chatsList.length > 0 && (
              <Button
                onClick={async () => {
                  if (!activeWorkspaceId || anyCreating) return;
                  try {
                    setIsCreatingTop(true);
                    const res = await createChat(
                      activeWorkspaceId,
                      "Fresh Analytics Stream",
                    );
                    if (res.success && res.data) {
                      router.push(`/dashboard/chat/${res.data.id}`);
                    }
                  } catch (error) {
                    console.error(error);
                  } finally {
                    setIsCreatingTop(false);
                  }
                }}
                disabled={anyCreating}
                variant="outline"
                className={
                  "h-10 rounded-xl border-primary/30 bg-primary/10 font-medium text-sm shadow-sm flex items-center gap-2 px-4 text-foreground transition-all hover:-translate-y-px hover:bg-primary/15 hover:border-primary/50"
                }
              >
                {isCreatingTop ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <MessageSquarePlus className="h-4 w-4 text-primary" />
                )}
                New AI Chat
              </Button>
            )}
          </div>

          <div className="w-full flex-1 flex flex-col min-h-0">
            {chatsList.length === 0 ? (
              <div className="flex flex-1 items-center justify-center py-16">
                <div className="max-w-md w-full text-center space-y-5">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary shadow-sm">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-base font-semibold text-foreground tracking-tight">
                      No chats in this workspace yet
                    </h2>
                    <p className="text-sm text-muted-foreground max-w-xs mx-auto leading-relaxed">
                      Kickstart your agentic flow by creating your very first
                      conversational thread.
                    </p>
                  </div>

                  <Button
                    onClick={async () => {
                      if (!activeWorkspaceId || anyCreating) return;
                      try {
                        setIsCreatingCenter(true);
                        const res = await createChat(
                          activeWorkspaceId,
                          "Fresh Analytics Stream",
                        );

                        if (res.success && res.data) {
                          router.push(`/dashboard/chat/${res.data.id}`);
                        }
                      } catch (error) {
                        console.error(error);
                      } finally {
                        setIsCreatingCenter(false);
                      }
                    }}
                    disabled={anyCreating}
                    className={
                      "h-10 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm flex items-center justify-center gap-2 mx-auto px-5 transition-all hover:-translate-y-px"
                    }
                  >
                    {isCreatingCenter ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5 " />
                    )}
                    Create Fresh Thread
                  </Button>
                </div>
              </div>
            ) : (
              <ChatsList
                key={activeWorkspaceId}
                initialChats={chatsList}
                onChatDeleted={(id) =>
                  setChatsList((p) => p.filter((i) => i.id !== id))
                }
                onChatUpdated={(id, t) =>
                  setChatsList((p) =>
                    p.map((i) => (i.id === id ? { ...i, title: t } : i)),
                  )
                }
                onChatPinToggled={(id, pin) =>
                  setChatsList((p) =>
                    p.map((i) => (i.id == id ? { ...i, isPinned: pin } : i)),
                  )
                }
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 justify-center bg-transparent h-full overflow-y-auto">
      <div className="max-w-md w-full flex flex-col items-center justify-center text-center p-8 animate-in fade-in duration-300">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 shadow-sm text-primary mb-5">
          <LayoutGrid className="h-6 w-6" />
        </div>

        <div className="space-y-1.5 mb-6">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Welcome to {PROJECT_NAME}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
            Select an existing workspace from the sidebar or build a new agentic
            environment to start streaming chats.
          </p>
        </div>

        <WorkspaceCreateModel>
          <Button
            className={
              "h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-sm shadow-sm flex items-center justify-center gap-2 px-5 transition-all hover:-translate-y-px"
            }
          >
            <Plus className="h-3.5 w-3.5" />
            Create Workspace
          </Button>
        </WorkspaceCreateModel>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center bg-transparent h-full">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground/30" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
