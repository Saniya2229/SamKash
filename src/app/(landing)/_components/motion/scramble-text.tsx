"use client";

import { cn } from "cn";
import { Fragment, useEffect, useMemo, useRef } from "react";
import { usePrefersReducedMotion } from "./use-motion";

export type ScrambleSegment = { text: string; className?: string };

const GLYPHS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#$%&*+<>?";
const STAGGER_MS = 32; // delay between neighbouring letters
const SCRAMBLE_MS = 380; // how long each letter shows random glyphs

type ScrambleTextProps = {
  /** Plain text, or styled pieces (e.g. a gradient word). */
  text?: string;
  segments?: ScrambleSegment[];
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  /** Delay before the effect starts (ms). */
  delay?: number;
  /** Start right away instead of waiting until the text is on screen. */
  immediate?: boolean;
  /** Colour class of the random glyphs (use a light one on dark backgrounds). */
  ghostClassName?: string;
};

/**
 * Letters resolve from blurred random glyphs into the real text.
 * The real text always occupies the layout (no jumping) and stays readable
 * by screen readers; the random glyphs are decorative overlays.
 */
export function ScrambleText({
  text,
  segments,
  as: Tag = "h2",
  className,
  delay = 0,
  immediate = false,
  ghostClassName = "text-foreground/70",
}: ScrambleTextProps) {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  const pieces = useMemo<ScrambleSegment[]>(
    () => segments ?? [{ text: text ?? "" }],
    [segments, text],
  );

  // words -> letters, so words never break in the middle while animating
  const words = useMemo(() => {
    const out: { key: string; chars: { ch: string; className?: string }[] }[] =
      [];
    let current: { ch: string; className?: string }[] = [];
    let n = 0;
    const flush = () => {
      if (current.length) out.push({ key: `w${n++}`, chars: current });
      current = [];
    };
    for (const piece of pieces) {
      for (const ch of piece.text) {
        if (ch === " ") flush();
        else current.push({ ch, className: piece.className });
      }
    }
    flush();
    return out;
  }, [pieces]);

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;

    const finals = Array.from(el.querySelectorAll<HTMLElement>("[data-final]"));
    const ghosts = Array.from(el.querySelectorAll<HTMLElement>("[data-ghost]"));
    if (!finals.length) return;

    let raf = 0;
    let started = false;
    let observer: IntersectionObserver | undefined;

    // hide the real letters, show blurred glyphs
    finals.forEach((f) => {
      f.style.opacity = "0";
    });
    ghosts.forEach((g) => {
      g.style.opacity = "0";
    });

    const run = () => {
      if (started) return;
      started = true;
      const t0 = performance.now() + delay;
      const lastChange = new Array(finals.length).fill(0);

      const tick = (now: number) => {
        let remaining = 0;
        finals.forEach((final, i) => {
          const ghost = ghosts[i];
          const t = now - t0 - i * STAGGER_MS;
          if (t < 0) {
            remaining++;
            return;
          }
          if (t < SCRAMBLE_MS) {
            remaining++;
            if (now - lastChange[i] > 55) {
              ghost.textContent =
                GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
              lastChange[i] = now;
            }
            const k = t / SCRAMBLE_MS;
            ghost.style.opacity = String(0.35 + 0.4 * k);
            ghost.style.filter = `blur(${(4 * (1 - k) + 0.5).toFixed(2)}px)`;
          } else if (t < SCRAMBLE_MS + 160) {
            remaining++;
            const k = (t - SCRAMBLE_MS) / 160;
            ghost.style.opacity = "0";
            final.style.opacity = String(k);
            final.style.filter = `blur(${(2 * (1 - k)).toFixed(2)}px)`;
          } else {
            ghost.style.opacity = "0";
            ghost.style.filter = "";
            ghost.textContent = "";
            final.style.opacity = "";
            final.style.filter = "";
          }
        });
        if (remaining > 0) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    if (immediate) {
      run();
    } else {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            run();
            observer?.disconnect();
          }
        },
        { threshold: 0.4 },
      );
      observer.observe(el);
    }

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      // leave the real text visible if the effect is torn down mid-way
      finals.forEach((f) => {
        f.style.opacity = "";
        f.style.filter = "";
      });
      ghosts.forEach((g) => {
        g.style.opacity = "0";
        g.textContent = "";
      });
    };
  }, [delay, immediate, reduced, words]);

  const label = pieces.map((p) => p.text).join("");

  return (
    <Tag ref={root as never} className={className} aria-label={label}>
      {words.map((word, wi) => (
        <Fragment key={word.key}>
          <span aria-hidden className="inline-block whitespace-nowrap">
            {word.chars.map((c, ci) => (
              <span
                key={ci}
                className={cn("relative inline-block", c.className)}
              >
                <span data-final>{c.ch}</span>
                <span
                  data-ghost
                  className={cn(
                    "pointer-events-none absolute inset-0 select-none text-center opacity-0 [-webkit-text-fill-color:currentColor]",
                    ghostClassName,
                  )}
                />
              </span>
            ))}
          </span>
          {wi < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
