import { cn } from "cn";
import { BrandLogo } from "@/src/components/shared/brand/brand-logo";
import { buttonVariants } from "@/src/components/ui/button";
import { ModeToggle } from "@/src/components/ui/theme-toggle";
import { PROJECT_NAME } from "@/src/constants";
import Link from "next/link";
import { GetStartedEyes } from "./get-started-eyes";
import { MobileNav } from "./mobile-nav";
import { ScrollSpyNav } from "./scroll-spy-nav";

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 dark:bg-[#0E1019]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a href="#" aria-label={PROJECT_NAME} className="flex items-center">
          <BrandLogo size={40} />
        </a>

        <ScrollSpyNav />

        <div className="flex items-center gap-2">
          <ModeToggle />
          <Link
            href="/auth/login"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "hidden h-9 px-3 text-sm md:inline-flex",
            )}
          >
            Sign in
          </Link>
          <GetStartedEyes />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
