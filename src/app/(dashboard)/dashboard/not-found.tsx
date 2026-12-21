import { buttonVariants } from "@/src/components/ui/button";
import { SearchX } from "lucide-react";
import Link from "next/link";

export default function DashboardNotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground shadow-sm">
        <SearchX className="size-4" />
      </div>

      <div className="space-y-1.5">
        <h2 className="text-base font-semibold tracking-tight">Not found</h2>
        <p className="mx-auto max-w-sm text-sm text-muted-foreground">
          This chat or page does not exist, or you do not have access to it.
        </p>
      </div>

      <Link href="/dashboard" className={buttonVariants()}>
        Back to dashboard
      </Link>
    </div>
  );
}
