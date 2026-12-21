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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu";
import { PROJECT_NAME } from "@/src/constants";
import { createClient } from "@/src/lib/supabase/client";
import { cn } from "@/src/lib/utils";
import { ChevronsUpDown, LogOut, Settings } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getPlan } from "./plan";

type UserMenuProps = {
  user: {
    email: string | undefined;
    fullName: string;
    avatarUrl: string;
  };
  planType: string;
  /** "avatar": round avatar button (top bar). "card": avatar + name + email (sidebar). */
  variant: "avatar" | "card";
  align?: "start" | "center" | "end";
  side?: "top" | "right" | "bottom" | "left";
};

function UserAvatar({
  user,
  className,
}: {
  user: UserMenuProps["user"];
  className?: string;
}) {
  const initials = user.fullName
    ? user.fullName.slice(0, 2).toUpperCase()
    : "US";

  return (
    <span
      className={cn(
        "relative flex size-9 shrink-0 select-none items-center justify-center overflow-hidden rounded-full border border-border bg-muted",
        className,
      )}
    >
      {user.avatarUrl ? (
        <Image
          src={user.avatarUrl.split("?")[0]}
          alt={user.fullName}
          className="h-full w-full object-cover"
          width={36}
          height={36}
        />
      ) : (
        <span className="text-xs font-bold text-primary">{initials}</span>
      )}
    </span>
  );
}

export function UserMenu({
  user,
  planType,
  variant,
  align = "end",
  side = "bottom",
}: UserMenuProps) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const plan = getPlan(planType);

  const handleLogout = async () => {
    try {
      const { error } = await createClient().auth.signOut();
      if (error) throw error;
      router.push("/auth/login");
      router.refresh();
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            variant === "avatar" ? (
              <button
                type="button"
                aria-label="Open user menu"
                className="rounded-full outline-none transition-shadow hover:ring-2 hover:ring-primary/30 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserAvatar user={user} />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Open user menu"
                className="group flex w-full items-center gap-3 rounded-xl border border-border/60 bg-background/40 p-2 text-left outline-none transition-colors hover:border-primary/30 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserAvatar user={user} className="size-9 rounded-lg" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-1 truncate text-sm font-semibold text-foreground">
                    <span className="truncate">{user.fullName}</span>
                    {plan.icon}
                  </span>
                  <span className="truncate text-xs leading-tight text-muted-foreground">
                    {user.email}
                  </span>
                </span>
                <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
              </button>
            )
          }
        />
        <DropdownMenuContent
          align={align}
          side={side}
          sideOffset={8}
          className="w-64 rounded-xl p-1.5"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-2">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <span className="truncate">{user.fullName}</span>
                {plan.icon}
                <span className="ml-auto rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {plan.label}
                </span>
              </span>
              <span className="truncate text-xs font-normal text-muted-foreground">
                {user.email}
              </span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="h-9 cursor-pointer gap-2.5 px-2 text-sm"
            onClick={() => router.push("/dashboard/settings")}
          >
            <Settings />
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            className="h-9 cursor-pointer gap-2.5 px-2 text-sm"
            onClick={() => setConfirmOpen(true)}
          >
            <LogOut />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="max-w-sm rounded-2xl border border-border bg-popover">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold text-foreground">
              Confirm Sign Out
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-muted-foreground">
              Are you sure you want to log out of your {PROJECT_NAME} account?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-2">
            <AlertDialogCancel className="h-9 rounded-xl border-border bg-transparent text-sm text-muted-foreground hover:bg-accent">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLogout}
              className="h-9 rounded-xl bg-destructive text-sm text-destructive-foreground hover:bg-destructive/90"
            >
              Sign Out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
