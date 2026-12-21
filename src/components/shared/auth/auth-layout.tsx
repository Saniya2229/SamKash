import { LandingBackground } from "@/src/app/(landing)/_components/landing-background";
import { CosmicBackground } from "@/src/app/(landing)/_components/motion/cosmic-background";
import { Reveal } from "@/src/app/(landing)/_components/motion/reveal";
import { ScrambleText } from "@/src/app/(landing)/_components/motion/scramble-text";
import { BrandLogo } from "@/src/components/shared/brand/brand-logo";
import { ModeToggle } from "@/src/components/ui/theme-toggle";
import { PROJECT_NAME } from "@/src/constants";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type AuthLayoutProps = {
  children: React.ReactNode;
  title: string;
  description: string;
};

export function AuthLayout({ children, title, description }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <LandingBackground />
      <CosmicBackground />

      <header className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4">
          <Link
            href={"/"}
            aria-label={PROJECT_NAME}
            className="flex items-center transition-opacity hover:opacity-80"
          >
            <BrandLogo size={40} />
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href={"/"}
              className="group hidden items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:inline-flex"
            >
              <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
              Back to home
            </Link>
            <ModeToggle />
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pt-4 pb-16 sm:px-6">
        <div className="w-full max-w-md space-y-2 text-center">
          <ScrambleText
            as="h1"
            immediate
            delay={100}
            className="text-2xl font-semibold tracking-tight sm:text-3xl"
            text={title}
          />
          <Reveal
            as="p"
            delay={200}
            className="text-sm text-muted-foreground sm:text-base"
          >
            {description}
          </Reveal>
        </div>
        <div className="mt-8 w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
