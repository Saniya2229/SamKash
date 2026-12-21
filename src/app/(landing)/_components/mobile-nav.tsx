"use client";

import { cn } from "cn";

import { buttonVariants } from "@/src/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/src/components/ui/sheet";
import { PROJECT_NAME } from "@/src/constants";
import { ArrowRight, Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { navLinks } from "./constants";

export function MobileNav() {
  const [open, setOpen] = useState(false);

  // Close the menu first, then scroll, so the page is not scroll-locked while jumping.
  function goToSection(
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) {
    event.preventDefault();
    setOpen(false);
    window.setTimeout(() => {
      document.querySelector(href)?.scrollIntoView();
      window.history.replaceState(null, "", href);
    }, 220);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className={cn(
          buttonVariants({ variant: "outline", size: "icon" }),
          "md:hidden",
        )}
      >
        <Menu />
      </SheetTrigger>

      <SheetContent side="right" className="gap-0">
        <SheetHeader className="border-b border-border/60">
          <SheetTitle>{PROJECT_NAME}</SheetTitle>
        </SheetHeader>

        <nav aria-label="Mobile" className="flex flex-col gap-1 p-3">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(event) => goToSection(event, link.href)}
              className="rounded-lg px-3 py-3 text-base font-medium text-foreground transition-colors hover:bg-muted"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-2 border-t border-border/60 p-4">
          <Link
            href="/auth/signup"
            className={cn(buttonVariants(), "h-11 text-base")}
          >
            Get started
            <ArrowRight className="size-4" data-icon="inline-end" />
          </Link>
          <Link
            href="/auth/login"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-11 text-base",
            )}
          >
            Sign in
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
