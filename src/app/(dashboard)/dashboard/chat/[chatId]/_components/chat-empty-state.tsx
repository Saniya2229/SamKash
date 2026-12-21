"use client";

import { usePrefersReducedMotion } from "@/src/app/(landing)/_components/motion/use-motion";
import { PROJECT_NAME } from "@/src/constants";
import { useEffect, useState, useSyncExternalStore } from "react";

const LINES = [
  "Ask anything. Ship faster.",
  `Draft, debug or brainstorm with ${PROJECT_NAME} AI.`,
  "Your threads stay saved, so pick up anytime.",
  "Tip: keep your best prompts in the Prompts Library.",
  "Coffee not included. Ideas are.",
];

const TYPE_MS = 45;
const DELETE_MS = 22;
const HOLD_MS = 2800;
const GAP_MS = 400;

function subscribeNever() {
  return () => {};
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

/** Greeting for the visitor's local time; "Hello" on the server so hydration matches. */
function useGreeting() {
  return useSyncExternalStore(subscribeNever, getGreeting, () => "Hello");
}

type TypeState = { line: number; chars: number; deleting: boolean };

/** Types a line, holds it, deletes it, then moves to the next one. */
function useTypewriter(active: boolean) {
  const [state, setState] = useState<TypeState>({
    line: 0,
    chars: 0,
    deleting: false,
  });

  useEffect(() => {
    if (!active) return;
    const full = LINES[state.line].length;
    let delay: number;
    let next: TypeState;

    if (!state.deleting && state.chars < full) {
      delay = TYPE_MS + Math.random() * 40;
      next = { ...state, chars: state.chars + 1 };
    } else if (!state.deleting) {
      delay = HOLD_MS;
      next = { ...state, deleting: true };
    } else if (state.chars > 0) {
      delay = DELETE_MS;
      next = { ...state, chars: state.chars - 1 };
    } else {
      delay = GAP_MS;
      next = {
        line: (state.line + 1) % LINES.length,
        chars: 0,
        deleting: false,
      };
    }

    const timer = window.setTimeout(() => setState(next), delay);
    return () => window.clearTimeout(timer);
  }, [state, active]);

  return active ? LINES[state.line].slice(0, state.chars) : LINES[0];
}

function Orb() {
  return (
    <div className="relative size-24 sm:size-28" aria-hidden>
      <div className="absolute -inset-6 rounded-full bg-primary/30 blur-2xl motion-safe:animate-pulse motion-safe:[animation-duration:4s]" />
      <div className="relative size-full overflow-hidden rounded-full shadow-[0_0_40px_-4px_color-mix(in_oklab,var(--primary)_70%,transparent)] ring-1 ring-primary/40">
        <div className="absolute inset-0 bg-[conic-gradient(from_0deg,color-mix(in_oklab,var(--primary)_92%,white),#38bdf8,color-mix(in_oklab,var(--primary)_55%,black),#6366f1,color-mix(in_oklab,var(--primary)_92%,white))] blur-[3px] motion-safe:animate-spin motion-safe:[animation-duration:14s]" />
        <div className="absolute inset-0 bg-[conic-gradient(from_90deg,transparent,#a5b4fc,transparent,#38bdf8,transparent)] opacity-60 mix-blend-screen blur-[6px] motion-safe:animate-spin motion-safe:[animation-direction:reverse] motion-safe:[animation-duration:9s]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_34%_28%,rgba(255,255,255,0.6),transparent_42%)]" />
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_50%,transparent_45%,rgba(0,0,0,0.4)_100%)]" />
      </div>
    </div>
  );
}

export function ChatEmptyState({ name }: { name: string }) {
  const greeting = useGreeting();
  const reduced = usePrefersReducedMotion();
  const typed = useTypewriter(!reduced);
  const firstName = name.trim().split(/\s+/)[0];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 bottom-32 z-0 flex flex-col items-center justify-center gap-7 overflow-hidden px-6 text-center">
      <Orb />
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">
          {greeting}
          {firstName ? `, ${firstName}` : ""}
        </p>
        <h2 className="text-2xl font-semibold uppercase tracking-wide text-foreground sm:text-3xl">
          What&apos;s on your mind?
        </h2>
      </div>
      <p
        className="min-h-6 max-w-md text-sm text-muted-foreground"
        aria-label={LINES[0]}
      >
        <span aria-hidden>{typed}</span>
        {!reduced && (
          <span
            aria-hidden
            className="ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-primary motion-safe:animate-pulse"
          />
        )}
      </p>
    </div>
  );
}
