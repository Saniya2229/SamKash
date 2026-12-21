"use client";

import { cn } from "cn";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useHydrated, usePrefersReducedMotion } from "./use-motion";

type From = "up" | "left" | "right" | "none";

// Hidden (pre-reveal) state per direction. Sideways moves only on md+ so
// phones never get horizontal overflow.
const HIDDEN: Record<From, string> = {
  up: "translate-y-6",
  left: "translate-y-6 md:translate-y-0 md:-translate-x-10",
  right: "translate-y-6 md:translate-y-0 md:translate-x-10",
  none: "",
};

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Where the element travels from while it appears. */
  from?: From;
  /** Delay in ms (use it to stagger siblings). */
  delay?: number;
  /** Add the soft blur-to-sharp effect. */
  blur?: boolean;
  /** Fade/blur away while scrolling out of the top (Chromium / Safari). */
  exit?: boolean;
  as?: "div" | "li" | "span" | "p";
};

/**
 * Fades, slides and un-blurs its content once when it scrolls into view.
 * Server HTML is fully visible; the hidden state is only applied after
 * hydration, so nothing is lost without JavaScript.
 */
export function Reveal({
  children,
  className,
  from = "up",
  delay = 0,
  blur = true,
  exit = false,
  as: Tag = "div",
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const hydrated = useHydrated();
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shown]);

  const hidden = hydrated && !reduced && !shown;

  return (
    <Tag
      ref={ref as never}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn(
        "transition-[opacity,transform,filter] duration-700 ease-out",
        hidden && ["opacity-0", HIDDEN[from], blur && "blur-[6px]"],
        exit && "scroll-exit",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
