import { BrandLoader } from "@/src/components/shared/brand/brand-loader";
import { DashboardFrame } from "@/src/components/shared/dashboard/dashboard-frame";
import { getUserSubscription } from "@/src/lib/actions/subscription";
import { getUserMetadata } from "@/src/lib/actions/user";
import { getWorkspaces } from "@/src/lib/actions/workspaces";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

async function DashboardShell({ children }: { children: React.ReactNode }) {
  await connection();

  const [user, subscription, workspacesList] = await Promise.all([
    getUserMetadata(),
    getUserSubscription(),
    getWorkspaces(),
  ]);

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <DashboardFrame
      user={user}
      subscription={subscription}
      workspaces={workspacesList}
    >
      {children}
    </DashboardFrame>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<BrandLoader size={56} fullScreen />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
