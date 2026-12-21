import { Badge } from "@/src/components/ui/badge";
import { cn } from "cn";
import type { ReactNode } from "react";
import { phases } from "./constants";
import { Reveal } from "./motion/reveal";
import { ScrambleText } from "./motion/scramble-text";

// Phases 1-3 are the MVP (see the badge text), so they get the stronger glow.
const MVP_PHASES = 3;

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/* ---------- glowing glass icons, one per phase ---------- */

function LayersIcon() {
  return (
    <>
      <path d="M20 78 60 98 100 78" {...stroke} opacity={0.5} />
      <path d="M20 62 60 82 100 62" {...stroke} opacity={0.75} />
      <g className="transition-transform duration-300 group-hover:-translate-y-2">
        <path
          d="M60 20 100 40 60 60 20 40Z"
          fill="currentColor"
          fillOpacity={0.22}
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      </g>
    </>
  );
}

function DashboardIcon() {
  return (
    <>
      <rect
        x="18"
        y="26"
        width="84"
        height="68"
        rx="10"
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <path d="M44 26v68" {...stroke} opacity={0.6} />
      <rect
        x="54"
        y="38"
        width="38"
        height="18"
        rx="4"
        fill="currentColor"
        fillOpacity={0.4}
        className="motion-safe:animate-pulse [animation-duration:2.8s]"
      />
      <rect
        x="54"
        y="64"
        width="38"
        height="18"
        rx="4"
        fill="currentColor"
        fillOpacity={0.18}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <path d="M26 40h10M26 52h10M26 64h10" {...stroke} opacity={0.6} />
    </>
  );
}

function ChatIcon() {
  return (
    <>
      <path
        d="M24 30h72a8 8 0 0 1 8 8v36a8 8 0 0 1-8 8H58L40 98V82H24a8 8 0 0 1-8-8V38a8 8 0 0 1 8-8Z"
        fill="currentColor"
        fillOpacity={0.16}
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {[40, 60, 80].map((cx, i) => (
        <circle
          key={cx}
          cx={cx}
          cy="56"
          r="5"
          fill="currentColor"
          className="motion-safe:animate-pulse"
          style={{ animationDelay: `${i * 220}ms`, animationDuration: "1.6s" }}
        />
      ))}
    </>
  );
}

function SearchIcon() {
  return (
    <>
      <circle
        cx="52"
        cy="52"
        r="28"
        fill="currentColor"
        fillOpacity={0.16}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <path d="M73 73 100 100" {...stroke} strokeWidth={6} />
      <path d="M40 44h24M40 54h24M40 64h14" {...stroke} opacity={0.7} />
    </>
  );
}

function SparkleIcon() {
  return (
    <g className="origin-center [transform-box:fill-box] transition-transform duration-500 group-hover:rotate-12">
      <path
        d="M56 16C58 44 70 56 98 58 70 60 58 72 56 100 54 72 42 60 14 58 42 56 54 44 56 16Z"
        fill="currentColor"
        fillOpacity={0.22}
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <path
        d="M96 14c1 10 5 14 15 15-10 1-14 5-15 15-1-10-5-14-15-15 10-1 14-5 15-15Z"
        fill="currentColor"
        className="motion-safe:animate-pulse"
      />
    </g>
  );
}

function CoinsIcon() {
  return (
    <>
      {[84, 62, 40].map((y, i) => (
        <g key={y} opacity={0.6 + i * 0.2}>
          <path
            d={`M26 ${y}v9a34 10 0 0 0 68 0v-9`}
            fill="var(--card)"
            stroke="currentColor"
            strokeWidth={2.5}
          />
          <path
            d={`M26 ${y}v9a34 10 0 0 0 68 0v-9`}
            fill="currentColor"
            fillOpacity={0.16}
          />
          <ellipse
            cx="60"
            cy={y}
            rx="34"
            ry="10"
            fill="var(--card)"
            stroke="currentColor"
            strokeWidth={2.5}
          />
          <ellipse
            cx="60"
            cy={y}
            rx="34"
            ry="10"
            fill="currentColor"
            fillOpacity={0.25}
          />
        </g>
      ))}
    </>
  );
}

const icons: ReactNode[] = [
  <LayersIcon key="layers" />,
  <DashboardIcon key="dashboard" />,
  <ChatIcon key="chat" />,
  <SearchIcon key="search" />,
  <SparkleIcon key="sparkle" />,
  <CoinsIcon key="coins" />,
];

/* ---------- section ---------- */

export function RoadmapSection() {
  return (
    <section className="py-20 sm:py-24" id="roadmap">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-xl text-center sm:mb-16">
          <ScrambleText
            as="h2"
            className="text-3xl font-semibold tracking-tight sm:text-4xl"
            segments={[
              {
                text: "Production",
                className:
                  "bg-linear-to-r from-primary to-indigo-500 bg-clip-text text-transparent dark:from-violet-400 dark:to-indigo-300",
              },
              { text: " build order" },
            ]}
          />
          <Reveal as="p" delay={200} className="mt-4 text-muted-foreground">
            Core first — chat and workspaces — then productivity and polish.
            Scale when the product works.
          </Reveal>
          <Reveal delay={300} className="mt-5">
            <Badge variant="outline" className="h-7 px-3 text-sm">
              6 phases · MVP in phases 1–3
            </Badge>
          </Reveal>
        </div>

        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {phases.map((phase, index) => {
            const isMvp = index < MVP_PHASES;

            return (
              <Reveal
                as="li"
                key={phase.step}
                delay={(index % 3) * 110 + Math.floor(index / 3) * 160}
              >
                <div
                  className={cn(
                    "group relative flex h-full min-h-[300px] flex-col overflow-hidden rounded-2xl border bg-card p-6 transition duration-300 motion-safe:hover:-translate-y-1.5 hover:shadow-lg",
                    isMvp
                      ? "border-primary/25 hover:border-primary/55"
                      : "border-border/80 hover:border-primary/35",
                  )}
                >
                  {/* soft glow behind the icon */}
                  <div
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute inset-x-0 top-0 h-52 bg-[radial-gradient(circle_at_50%_42%,color-mix(in_oklab,var(--primary)_32%,transparent),transparent_62%)] transition-opacity duration-300 group-hover:opacity-100",
                      isMvp ? "opacity-80" : "opacity-45",
                    )}
                  />

                  <span
                    className={cn(
                      "relative font-mono text-sm font-semibold",
                      isMvp ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {phase.step}
                  </span>

                  <div className="relative flex flex-1 items-center justify-center py-4">
                    <svg
                      viewBox="0 0 120 120"
                      aria-hidden
                      className="size-28 text-primary drop-shadow-[0_0_14px_color-mix(in_oklab,var(--primary)_60%,transparent)] transition-transform duration-300 group-hover:scale-105 dark:text-violet-300"
                    >
                      {icons[index]}
                    </svg>
                  </div>

                  <div className="relative">
                    <h3 className="text-lg font-medium tracking-tight">
                      {phase.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {phase.items}
                    </p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
