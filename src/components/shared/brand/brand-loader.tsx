"use client";

import { PROJECT_NAME } from "@/src/constants";
import { cn } from "@/src/lib/utils";
import * as React from "react";

const STATUS_MESSAGES = [
  "Initializing workspace...",
  "Loading persistent conversations...",
  "Syncing prompt library...",
  "Preparing agentic environment...",
];

/** "SamKash" -> ["Sam", "Kash"]: the last capital letter starts the coloured part. */
function splitName(name: string): [string, string] {
  const index = name.search(/[A-Z](?![\s\S]*[A-Z])/);
  return index > 0 ? [name.slice(0, index), name.slice(index)] : [name, ""];
}

interface BrandLoaderProps {
  size?: number;
  fullScreen?: boolean;
  label?: string;
  className?: string;
}

export function BrandLoader({
  fullScreen = false,
  label,
  className,
}: BrandLoaderProps) {
  const [messageIndex, setMessageIndex] = React.useState(0);
  const [first, second] = splitName(PROJECT_NAME);

  React.useEffect(() => {
    if (label) return;
    const timer = window.setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [label]);

  const activeLabel = label ?? STATUS_MESSAGES[messageIndex];

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "relative isolate flex flex-col items-center justify-center overflow-hidden px-4",
        fullScreen
          ? "min-h-screen w-full"
          : "h-full w-full flex-1 min-h-[260px]",
        className,
      )}
    >
      {/* Cosmic background: faint dot grid + soft indigo glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-60 dark:opacity-100 [background-image:radial-gradient(circle,color-mix(in_oklab,var(--foreground)_14%,transparent)_1px,transparent_1.2px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_20%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 size-[28rem] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.22)_0%,rgba(99,102,241,0.08)_40%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(99,102,241,0.3)_0%,rgba(99,102,241,0.1)_40%,transparent_70%)]"
      />

      {/* Squircle badge with the self-drawing KS monogram */}
      <div className="relative flex size-[72px] items-center justify-center rounded-[22px] border border-violet-500/35 bg-[#12121f] shadow-[0_0_36px_rgba(139,92,246,0.35)]">
        <svg
          className="size-full"
          viewBox="0 0 72 72"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ks-grad-k" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c4a6ff" />
              <stop offset="60%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
            <linearGradient id="ks-grad-s" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d0a8ff" />
              <stop offset="55%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>

          {/* Faint ring */}
          <circle
            cx="36"
            cy="36"
            r="26"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="2.2"
          />

          <g transform="translate(36 36) scale(0.93) translate(-36 -36)">
            {/* < (the K) */}
            <path
              d="M32.6 23.4 L19.2 36 L32.4 48.8"
              pathLength={100}
              stroke="url(#ks-grad-k)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-ks-stroke"
            />

            {/* S */}
            <path
              d="M50.2 27.6 H42.6 C37.8 27.6 36.8 32.4 41.6 34.4 L45.8 36.4 C51.6 38.8 50.8 48.8 43.4 48.8 H35"
              pathLength={100}
              stroke="url(#ks-grad-s)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-ks-stroke"
            />
          </g>
        </svg>
      </div>

      {/* Wordmark */}
      <span className="mt-8 text-xl font-bold leading-none tracking-tight text-foreground">
        {first}
        {second && (
          <span className="bg-linear-to-r from-[#818cf8] to-[#38bdf8] bg-clip-text text-transparent">
            {second}
          </span>
        )}
      </span>

      {/* Floating shimmer bar */}
      <div className="relative mt-6 h-1 w-[200px] overflow-hidden rounded-full bg-foreground/10">
        <div className="animate-shimmer-slide h-full w-1/2 rounded-full bg-linear-to-r from-[#a78bfa] via-[#818cf8] to-[#38bdf8]" />
      </div>

      {/* Status text */}
      <p className="mt-6 text-xs text-muted-foreground">{activeLabel}</p>
    </div>
  );
}
