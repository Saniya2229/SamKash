"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

const MAX_PUPIL_TRAVEL = 3.5; // px the pupil can move inside the eye

/**
 * "Get started" pill with two eyes: the pupils follow the cursor anywhere on
 * the page and the eyes blink every few seconds. Purely decorative — the link
 * text is what assistive tech reads. Reduced motion: eyes stay still.
 */
export function GetStartedEyes() {
  const eyesRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = eyesRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const eyes = Array.from(root.querySelectorAll<HTMLElement>("[data-eye]"));
    const pupils = eyes.map((eye) =>
      eye.querySelector<HTMLElement>("[data-pupil]"),
    );

    let frame = 0;
    let x = 0;
    let y = 0;

    const look = () => {
      frame = 0;
      eyes.forEach((eye, i) => {
        const pupil = pupils[i];
        if (!pupil) return;
        const rect = eye.getBoundingClientRect();
        const dx = x - (rect.left + rect.width / 2);
        const dy = y - (rect.top + rect.height / 2);
        const distance = Math.hypot(dx, dy) || 1;
        // pupils reach full travel once the cursor is ~90px away
        const travel = Math.min(1, distance / 90) * MAX_PUPIL_TRAVEL;
        pupil.style.transform = `translate(${(dx / distance) * travel}px, ${(dy / distance) * travel}px)`;
      });
    };

    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(look);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // blink every 2-5 seconds, sometimes twice in a row
    const timers: number[] = [];
    const setEyes = (value: string) =>
      eyes.forEach((eye) => {
        eye.style.transform = value;
      });
    const blink = (again = Math.random() < 0.2) => {
      setEyes("scaleY(0.08)");
      timers.push(
        window.setTimeout(() => {
          setEyes("");
          if (again) timers.push(window.setTimeout(() => blink(false), 180));
        }, 130),
      );
    };
    const loop = () => {
      blink();
      timers.push(window.setTimeout(loop, 2200 + Math.random() * 3000));
    };
    timers.push(window.setTimeout(loop, 1800));

    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      timers.forEach((t) => window.clearTimeout(t));
      setEyes("");
    };
  }, []);

  return (
    <Link
      href="/auth/signup"
      className="group hidden h-9 items-center gap-2.5 rounded-full bg-primary pr-2 pl-4 text-sm font-medium text-primary-foreground ring-[3px] ring-primary/25 transition duration-200 hover:ring-primary/45 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:translate-y-px sm:inline-flex"
    >
      Get started
      <span ref={eyesRef} aria-hidden className="flex items-center gap-0.5">
        {[0, 1].map((i) => (
          <span
            key={i}
            data-eye
            className="relative flex size-5 items-center justify-center rounded-full bg-white transition-transform duration-100 ease-out"
          >
            <span
              data-pupil
              className="size-2 rounded-full bg-neutral-900 transition-transform duration-75 ease-out"
              style={{ transform: "translate(1px, 1px)" }}
            />
          </span>
        ))}
      </span>
    </Link>
  );
}
