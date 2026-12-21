import { getWorkspaces } from "@/src/lib/actions/workspaces";
import { connection } from "next/server";
import { Suspense } from "react";
import { PromptsLibrary } from "./_components/prompt-library";

async function PromptsContent() {
  await connection();

  const workspaces = await getWorkspaces();

  return (
    <div className="flex flex-1 flex-col h-full overflow-hidden px-1 pt-4 pb-4 sm:px-4 sm:pt-8 max-w-5xl w-full mx-auto">
      <PromptsLibrary
        workspaces={workspaces.map((workspace) => ({
          id: workspace.id,
          name: workspace.name,
        }))}
      />
    </div>
  );
}

export default function PromptsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col h-full overflow-hidden px-1 pt-4 pb-4 sm:px-4 sm:pt-8 max-w-5xl w-full mx-auto" />
      }
    >
      <PromptsContent />
    </Suspense>
  );
}
