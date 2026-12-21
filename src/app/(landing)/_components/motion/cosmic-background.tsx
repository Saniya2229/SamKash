"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "./use-motion";

type Star = { x: number; y: number; z: number };

const PALETTES = {
  light: {
    star: "79, 70, 229", // indigo
    orbCore: "53, 37, 205",
    orbGlow: "99, 102, 241",
    ring: "79, 70, 229",
    glowAlpha: 0.22,
    ringAlpha: 0.1,
    starAlpha: 0.55,
  },
  dark: {
    star: "226, 232, 255",
    orbCore: "255, 255, 255",
    orbGlow: "96, 120, 255",
    ring: "190, 200, 255",
    glowAlpha: 0.3,
    ringAlpha: 0.11,
    starAlpha: 0.85,
  },
} as const;

function makeStar(randomZ = true): Star {
  return {
    x: (Math.random() * 2 - 1) * 1.4,
    y: (Math.random() * 2 - 1) * 1.4,
    z: randomZ ? 0.08 + Math.random() * 0.92 : 1,
  };
}

/**
 * Fixed, page-wide backdrop: drifting stars that stretch into streaks while you
 * scroll (the "warp" feel), plus a glowing orb with orbit rings that travels
 * across the page as you scroll. Pure 2D canvas, no extra dependencies.
 */
export function CosmicBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const reduced = usePrefersReducedMotion();
  const paletteRef = useRef<keyof typeof PALETTES>("light");

  useEffect(() => {
    paletteRef.current = resolvedTheme === "dark" ? "dark" : "light";
  }, [resolvedTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const small = window.matchMedia("(max-width: 767px)").matches;
    const stars: Star[] = Array.from({ length: small ? 70 : 140 }, () =>
      makeStar(),
    );

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let lastY = window.scrollY;
    let velocity = 0; // smoothed scroll speed (px / frame)
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    function resize() {
      const c = canvasRef.current;
      if (!c || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      c.width = Math.floor(w * dpr);
      c.height = Math.floor(h * dpr);
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(animate: boolean) {
      if (!ctx) return;
      const pal = PALETTES[paletteRef.current];
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - h);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));

      if (animate) {
        const dy = window.scrollY - lastY;
        lastY = window.scrollY;
        velocity += (dy - velocity) * 0.12;
        pointer.x += (pointer.tx - pointer.x) * 0.05;
        pointer.y += (pointer.ty - pointer.y) * 0.05;
      }

      const warp = Math.min(1, Math.abs(velocity) / 55);
      const cx = w / 2 + pointer.x * 14;
      const cy = h / 2 + pointer.y * 10;
      const R = Math.min(w, h) * 0.6;

      ctx.clearRect(0, 0, w, h);

      // --- orb, travelling with scroll ---------------------------------
      const base = Math.min(w, h);
      const ox = w * (0.5 + 0.3 * Math.sin(progress * Math.PI * 3));
      const oy = h * (0.4 + 0.1 * Math.cos(progress * Math.PI * 2));
      const glow = ctx.createRadialGradient(ox, oy, 0, ox, oy, base * 0.32);
      glow.addColorStop(0, `rgba(${pal.orbGlow}, ${pal.glowAlpha})`);
      glow.addColorStop(1, `rgba(${pal.orbGlow}, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(ox - base * 0.4, oy - base * 0.4, base * 0.8, base * 0.8);

      const pulse =
        1 + (animate ? Math.sin(performance.now() / 1800) * 0.03 : 0);
      [0.22, 0.38, 0.58].forEach((k, i) => {
        ctx.beginPath();
        ctx.arc(ox, oy, base * k * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${pal.ring}, ${pal.ringAlpha * (1 - i * 0.25)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      ctx.beginPath();
      ctx.arc(ox, oy, 9, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${pal.orbCore}, 0.9)`;
      ctx.shadowColor = `rgba(${pal.orbGlow}, 0.9)`;
      ctx.shadowBlur = 24;
      ctx.fill();
      ctx.shadowBlur = 0;

      // --- stars / warp streaks ----------------------------------------
      const drift = 0.0009;
      const push = velocity * 0.0011; // scrolling down rushes the stars at you
      ctx.lineCap = "round";
      for (const s of stars) {
        const prevZ = s.z;
        if (animate) s.z -= drift + push;
        if (s.z < 0.06) Object.assign(s, makeStar(false));
        else if (s.z > 1.05) {
          Object.assign(s, makeStar(false));
          s.z = 0.07;
        }

        const px = cx + (s.x / s.z) * R * 0.5;
        const py = cy + (s.y / s.z) * R * 0.5;
        if (px < -50 || px > w + 50 || py < -50 || py > h + 50) {
          if (animate) Object.assign(s, makeStar(false));
          continue;
        }
        const depth = 1 - s.z;
        const alpha = pal.starAlpha * Math.min(1, depth * 1.6) * 0.8;
        if (warp > 0.08 && animate) {
          const qx = cx + (s.x / prevZ) * R * 0.5;
          const qy = cy + (s.y / prevZ) * R * 0.5;
          const stretch = 1 + warp * 5;
          ctx.beginPath();
          ctx.moveTo(px - (qx - px) * stretch, py - (qy - py) * stretch);
          ctx.lineTo(px, py);
          ctx.strokeStyle = `rgba(${pal.star}, ${alpha})`;
          ctx.lineWidth = 0.6 + depth * 1.4;
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, 0.4 + depth * 1.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${pal.star}, ${alpha})`;
          ctx.fill();
        }
      }
    }

    function frame() {
      if (!document.hidden) draw(true);
      raf = requestAnimationFrame(frame);
    }

    function onPointer(event: PointerEvent) {
      pointer.tx = (event.clientX / w) * 2 - 1;
      pointer.ty = (event.clientY / h) * 2 - 1;
    }

    function onResize() {
      resize();
      if (reduced) draw(false);
    }

    resize();
    if (reduced) {
      draw(false);
    } else {
      raf = requestAnimationFrame(frame);
      if (!small)
        window.addEventListener("pointermove", onPointer, { passive: true });
    }
    window.addEventListener("resize", onResize);
    if (reduced) window.addEventListener("scroll", onResize, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 opacity-90"
    />
  );
}
