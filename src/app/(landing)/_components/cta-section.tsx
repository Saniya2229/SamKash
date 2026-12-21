import { PROJECT_NAME } from "@/src/constants";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal } from "./motion/reveal";
import { ScrambleText } from "./motion/scramble-text";

export function CtaSection() {
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Reveal
          exit
          className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#3525cd] via-indigo-950 to-slate-900 px-6 py-14 text-center text-white shadow-2xl ring-1 ring-white/10 sm:px-16 sm:py-20"
        >
          {/* ambient glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 size-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#4d3de8]/30 blur-3xl"
          />

          <div className="relative">
            <ScrambleText
              as="h2"
              ghostClassName="text-white/70"
              className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl"
              text="Ready to turn AI chats into organized work?"
            />
            <Reveal
              as="p"
              delay={250}
              className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/80 text-pretty sm:text-lg"
            >
              Join {PROJECT_NAME} and build a structured environment where every
              conversation, prompt, and output has a place.
            </Reveal>

            <Reveal
              delay={450}
              className="mt-10 flex flex-col items-center justify-center gap-5 sm:flex-row sm:gap-6"
            >
              <Link href="/auth/signup" className="btn-3d-pill">
                Get started
                <span className="pill-arrow" aria-hidden>
                  <ArrowRight className="size-[18px]" strokeWidth={2.5} />
                </span>
              </Link>
              <a
                href="#roadmap"
                className="inline-flex h-[60px] items-center justify-center rounded-full border border-white/25 bg-white/10 px-8 text-[15px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                View roadmap
              </a>
            </Reveal>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
