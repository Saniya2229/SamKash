import { Separator } from "@/src/components/ui/separator";
import { ArrowRight } from "lucide-react";
import { keyPrinciples, mvpItems } from "./constants";
import { Reveal } from "./motion/reveal";
import { ScrambleText } from "./motion/scramble-text";
import { CardGrid, GlowCard, VideoCard, cardTitle } from "./video-cards";

export function MvpSection() {
  return (
    <section
      className="border-t border-border/60 bg-muted/20 py-20 sm:py-24"
      id="mvp"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center sm:mb-16">
          <ScrambleText
            as="h2"
            className="text-3xl font-semibold tracking-tight sm:text-4xl"
            text="Ship something real, not perfect"
          />
          <Reveal as="p" delay={200} className="mt-4 text-muted-foreground">
            Cut everything else down and you still have a production-ready
            product — fully usable, feeling like a real SaaS, simple enough to
            finish in one build.
          </Reveal>
        </div>

        <CardGrid>
          <GlowCard glow="left">
            <h3 className={cardTitle}>Final MVP</h3>
            <ul className="mt-10 space-y-3 sm:mt-14">
              {mvpItems.map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <ArrowRight className="size-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </GlowCard>

          <VideoCard delay={120}>
            <h3 className={cardTitle}>
              Production-ready,
              <br />
              fully usable
            </h3>
          </VideoCard>

          <GlowCard glow="corner" delay={240}>
            <h3 className={cardTitle}>Key principles</h3>
            <p className="mt-2 text-[13px] text-muted-foreground sm:text-sm">
              How we keep the build focused and shippable.
            </p>
            <div className="mt-auto space-y-2">
              {keyPrinciples.map((principle) => (
                <div
                  key={principle}
                  className="flex gap-3 text-[13px] sm:text-sm"
                >
                  <Separator
                    orientation="vertical"
                    className="h-auto min-h-5 shrink-0"
                  />
                  <span className="text-muted-foreground">{principle}</span>
                </div>
              ))}
            </div>
          </GlowCard>
        </CardGrid>
      </div>
    </section>
  );
}
