"use client";

import * as React from "react";

const BAR_COUNT = 44;

interface VoiceWaveformProps {
  /** performance.now() of the last moment speech was heard. */
  activityRef: React.RefObject<number>;
}

/** Timer plus moving bars that rise while the person is speaking. */
export function VoiceWaveform({ activityRef }: VoiceWaveformProps) {
  const barsRef = React.useRef<HTMLDivElement>(null);
  const [seconds, setSeconds] = React.useState<number>(0);

  React.useEffect(() => {
    const interval = window.setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  React.useEffect(() => {
    const container = barsRef.current;
    if (!container) return;

    const bars = Array.from(container.children) as HTMLElement[];
    const levels = new Array<number>(bars.length).fill(0);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let frame = 0;
    let lastShift = 0;
    let level = 0;

    const draw = (now: number) => {
      const speaking = now - activityRef.current < 700;
      const target = speaking ? 0.35 + Math.random() * 0.65 : 0.04;
      level += (target - level) * 0.4;

      if (now - lastShift > 60) {
        lastShift = now;
        levels.push(level);
        levels.shift();
      }

      for (let index = 0; index < bars.length; index += 1) {
        bars[index].style.height =
          `${Math.max(3, Math.round(levels[index] * 28))}px`;
      }
      if (!reduceMotion) frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [activityRef]);

  const label = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div
      className="flex min-w-0 flex-1 items-center gap-3 px-1"
      role="status"
      aria-label="Listening"
    >
      <span className="w-8 shrink-0 text-xs tabular-nums text-muted-foreground">
        {label}
      </span>
      <div
        ref={barsRef}
        className="flex h-8 min-w-0 flex-1 items-center gap-[3px] overflow-hidden"
        aria-hidden="true"
      >
        {Array.from({ length: BAR_COUNT }, (_, index) => (
          <span
            key={index}
            className="h-[3px] w-[3px] max-w-[4px] flex-1 rounded-full bg-primary"
          />
        ))}
      </div>
    </div>
  );
}
