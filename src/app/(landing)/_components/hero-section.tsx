import { cn } from "cn";
import { Badge } from "@/src/components/ui/badge";
import { buttonVariants } from "@/src/components/ui/button";
import { PROJECT_NAME } from "@/src/constants";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { HeroPreview } from "./hero-preview";
import { Reveal } from "./motion/reveal";
import { ScrambleText } from "./motion/scramble-text";

export function HeroSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
      <div className="mx-auto max-w-4xl text-center motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700 fill-mode-both">
        <Badge variant="secondary" className="mb-6 h-6 px-3 text-sm">
          {PROJECT_NAME}
        </Badge>
        <ScrambleText
          as="h1"
          immediate
          delay={150}
          className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl"
          segments={[
            { text: "Create, organize, and " },
            {
              text: "reuse",
              className:
                "bg-linear-to-r from-primary to-indigo-500 bg-clip-text text-transparent dark:from-violet-400 dark:to-indigo-300",
            },
            { text: " your AI work" },
          ]}
        />

        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground text-pretty sm:text-xl">
          {PROJECT_NAME} is not just another chat app. It is a structured
          productivity environment for working with AI — workspaces, persistent
          conversations, and a prompt library built in.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/auth/signup"
            className={cn(
              buttonVariants(),
              "h-11 w-full px-6 text-base sm:w-auto",
            )}
          >
            Get started
            <ArrowRight className="size-4" data-icon="inline-end" />
          </Link>
          <a
            href="#features"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-11 w-full px-6 text-base sm:w-auto",
            )}
          >
            Explore features
          </a>
        </div>
      </div>

      <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-700 motion-safe:delay-200 fill-mode-both">
        <HeroPreview />
      </div>

      <div className="mx-auto mt-14 grid max-w-4xl gap-4 sm:grid-cols-2">
        <Reveal className="rounded-xl border border-dashed border-border bg-muted/30 p-5">
          <p className="text-sm font-medium text-muted-foreground">
            Instead of…
          </p>
          <p className="mt-1.5 text-base text-foreground/80">
            Just chatting with AI and losing context every session.
          </p>
        </Reveal>
        <Reveal
          delay={120}
          className="rounded-xl border border-primary/30 bg-primary/5 p-5"
        >
          <p className="text-sm font-medium text-primary">You get…</p>
          <p className="mt-1.5 text-base text-foreground/90">
            A system to create, organize, and reuse AI output inside structured
            workspaces.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
