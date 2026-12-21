import { cn } from "@/src/lib/utils";

/**
 * Decorative, non-interactive layer for the settings page: slow drifting
 * glows and a faint rotating ring in the empty side space. Also holds the
 * keyframes used by the plan cards and the credits ring.
 */
export function SettingsAmbient() {
  return (
    <>
      <style>{`
        @keyframes sk-drift {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(-24px, 28px, 0) scale(1.08); }
        }
        @keyframes sk-ring {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes sk-beam {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes sk-ring-fill {
          from { stroke-dashoffset: var(--sk-circ); }
          to { stroke-dashoffset: var(--sk-target); }
        }
      `}</style>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 hidden md:block"
      >
        <div className="absolute -right-24 -top-10 size-80 rounded-full bg-primary/20 blur-3xl motion-safe:animate-[sk-drift_16s_ease-in-out_infinite]" />
        <div className="absolute -left-20 top-[55%] size-72 rounded-full bg-sky-500/10 blur-3xl motion-safe:animate-[sk-drift_20s_ease-in-out_infinite_reverse]" />
        <div className="absolute -right-32 top-24 size-[26rem] rounded-full border border-dashed border-primary/20 motion-safe:animate-[sk-ring_80s_linear_infinite]" />
        <div className="absolute -right-12 top-44 size-[18rem] rounded-full border border-primary/10 motion-safe:animate-[sk-ring_55s_linear_infinite_reverse]" />
      </div>
    </>
  );
}

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function CreditsRing({
  creditsLeft,
  creditsAllowed,
  className,
}: {
  creditsLeft: number;
  creditsAllowed: number;
  className?: string;
}) {
  const ratio =
    creditsAllowed > 0
      ? Math.min(1, Math.max(0, creditsLeft / creditsAllowed))
      : 0;
  const isEmpty = creditsLeft <= 0;
  const isLow = !isEmpty && ratio <= 0.1;
  const target = RING_CIRCUMFERENCE * (1 - ratio);

  return (
    <div
      role="img"
      aria-label={`${creditsLeft} of ${creditsAllowed} message credits left`}
      className={cn("relative size-32", className)}
    >
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="9"
          className="stroke-muted"
        />
        <circle
          cx="60"
          cy="60"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          className={cn(
            "stroke-primary motion-safe:animate-[sk-ring-fill_1.2s_cubic-bezier(0.22,1,0.36,1)_both]",
            isLow && "stroke-amber-500",
            isEmpty && "stroke-destructive",
          )}
          style={
            {
              strokeDashoffset: target,
              "--sk-circ": RING_CIRCUMFERENCE,
              "--sk-target": target,
            } as React.CSSProperties
          }
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-2xl font-bold tabular-nums text-foreground">
          {creditsLeft}
        </span>
        <span className="text-xs text-muted-foreground">
          of {creditsAllowed}
        </span>
      </div>
    </div>
  );
}
