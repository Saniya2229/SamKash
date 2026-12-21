import { cn } from "cn";
import type { ReactNode } from "react";
import { Reveal } from "./motion/reveal";

const VIDEO_SRC =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260421_072701_f6a01abb-eb30-4559-9d6e-774362defbc3.mp4";

const shell =
  "relative h-[380px] overflow-hidden rounded-2xl border border-border/80 bg-card sm:h-[460px]";

/** Heading style shared by every card. */
export const cardTitle =
  "text-xl leading-tight font-medium tracking-tight sm:text-2xl";

/** Three-column card grid (stacks on mobile). */
export function CardGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
      {children}
    </div>
  );
}

/** Text card with a soft primary-coloured glow. */
export function GlowCard({
  glow,
  delay,
  children,
}: {
  glow: "left" | "corner";
  delay?: number;
  children: ReactNode;
}) {
  return (
    <Reveal delay={delay} className={cn(shell, "p-6 sm:p-8")}>
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute rounded-full bg-primary opacity-25 blur-3xl dark:opacity-30",
          glow === "left"
            ? "top-1/2 -left-[420px] size-[460px] -translate-y-1/2"
            : "-top-28 -right-28 size-56",
        )}
      />
      <div className="relative z-10 flex h-full flex-col">{children}</div>
    </Reveal>
  );
}

/** Card with a looping video on top and a caption below. */
export function VideoCard({
  delay,
  children,
}: {
  delay?: number;
  children: ReactNode;
}) {
  return (
    <Reveal delay={delay} className={cn(shell, "flex flex-col")}>
      <div
        className="relative w-full overflow-hidden bg-linear-to-br from-primary/30 via-primary/10 to-transparent"
        style={{ height: "75%" }}
      >
        <video
          className="block h-full w-full object-cover motion-reduce:hidden"
          src={VIDEO_SRC}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden
        />
        <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-32 bg-linear-to-b from-transparent to-card" />
      </div>
      <div className="flex flex-1 items-center justify-start p-6 sm:p-8">
        <div className="text-left">{children}</div>
      </div>
    </Reveal>
  );
}
