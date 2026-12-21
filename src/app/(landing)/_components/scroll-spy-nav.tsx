"use client";

import { cn } from "cn";
import { useEffect, useState } from "react";
import { navLinks } from "./constants";

/** Desktop nav links; the link of the section in view gets an animated underline. */
export function ScrollSpyNav() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const targets = navLinks
      .map((l) => document.querySelector<HTMLElement>(l.href))
      .filter((el): el is HTMLElement => !!el);
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(`#${entry.target.id}`);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    targets.forEach((t) => observer.observe(t));

    // back at the very top: nothing is active
    const onScroll = () => {
      if (window.scrollY < 120) setActive(null);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {navLinks.map((link) => {
        const isActive = active === link.href;
        return (
          <a
            key={link.href}
            href={link.href}
            aria-current={isActive ? "location" : undefined}
            className={cn(
              "relative rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              "after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-primary after:transition-transform after:duration-300",
              isActive && "text-foreground after:scale-x-100",
            )}
          >
            {link.label}
          </a>
        );
      })}
    </nav>
  );
}
