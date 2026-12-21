import {
  assertChatOwner,
  getAuthenticatedUser,
} from "@/src/lib/actions/ownership";
import { getUserMetadata } from "@/src/lib/actions/user";
import { db } from "@/src/lib/db";
import { messages } from "@/src/lib/db/schema";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChatInterface } from "./_components/chat-interface";

interface ChatPageProps {
  params: Promise<{
    chatId: string;
  }>;
}

interface FormattedMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachments?: { name: string; kind: "document" | "image" }[];
}

async function ChatContent({ params }: ChatPageProps) {
  await connection();

  const { chatId } = await params;

  if (!chatId) {
    notFound();
  }

  let currentChat;

  try {
    const user = await getAuthenticatedUser();
    currentChat = await assertChatOwner(user.id, chatId);
  } catch {
    notFound();
  }

  const initialMessages = await db.query.messages.findMany({
    where: eq(messages.chatId, chatId),
    orderBy: [asc(messages.created_at)],
  });

  const formattedMessages: FormattedMessage[] = initialMessages.map((msg) => {
    const safeRole: "user" | "assistant" =
      msg.role === "user" || msg.role === "assistant" ? msg.role : "user";

    return {
      id: msg.id,
      role: safeRole,
      content: msg.content,
      ...(msg.attachments && msg.attachments.length > 0
        ? {
            attachments: msg.attachments.map(({ name, kind }) => ({
              name,
              kind,
            })),
          }
        : {}),
    };
  });

  const userMetadata = await getUserMetadata();

  return (
    <div className="flex flex-1 flex-col bg-transparent h-full overflow-hidden">
      <div className="h-12 border-b border-border/40 flex items-center justify-between px-4 sm:px-8 shrink-0 bg-background/60 backdrop-blur-md z-10 rounded-t-2xl">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href={`/dashboard?workspaceId=${currentChat.workspaceId}`}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/60 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
            aria-label="Back to workspace chats"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <h2 className="text-sm font-semibold text-foreground truncate max-w-md">
            {currentChat.title}
          </h2>
        </div>
      </div>

      <ChatInterface
        chatId={chatId}
        workspaceId={currentChat.workspaceId}
        initialMessages={formattedMessages}
        userAvatarUrl={userMetadata?.avatarUrl ?? ""}
        userFullName={userMetadata?.fullName ?? "user"}
      />
    </div>
  );
}

export default function ChatPage({ params }: ChatPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col bg-transparent h-full overflow-hidden" />
      }
    >
      <ChatContent params={params} />
    </Suspense>
  );
}
