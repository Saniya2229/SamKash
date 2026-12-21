import { Badge } from "@/src/components/ui/badge";
import { cn } from "cn";
import { features } from "./constants";
import { Reveal } from "./motion/reveal";
import { ScrambleText } from "./motion/scramble-text";

export function FeaturesSection() {
  return (
    <section
      className="border-t border-border/60 bg-muted/20 py-20 sm:py-24"
      id="features"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <ScrambleText
            as="h2"
            className="text-3xl font-semibold tracking-tight sm:text-4xl"
            text="Everything you need for a real SaaS"
          />
          <Reveal as="p" delay={200} className="mt-4 text-muted-foreground">
            From auth and workspaces to streaming chat and billing — built in
            the right order, without overengineering early.
          </Reveal>
        </div>

        {/* Zig-zag timeline: cards alternate left / right on md+, stack on mobile */}
        <ol className="mt-20 flex flex-col gap-12 md:gap-14">
          {features.map((feature, index) => {
            const isLeft = index % 2 === 0;
            const isLast = index === features.length - 1;

            return (
              <li
                key={feature.title}
                className="relative md:grid md:grid-cols-2"
              >
                {/* dashed connector: from this card's inner edge, curving down into the next card */}
                {!isLast && (
                  <Reveal
                    as="span"
                    from="none"
                    blur={false}
                    delay={450}
                    className={cn(
                      "pointer-events-none absolute top-1/2 hidden h-[calc(50%+3.5rem+1px)] w-1/4 border-t-2 border-dashed border-primary/40 md:block",
                      isLeft
                        ? "left-1/2 rounded-tr-[2rem] border-r-2"
                        : "right-1/2 rounded-tl-[2rem] border-l-2",
                    )}
                  >
                    {null}
                  </Reveal>
                )}

                <Reveal
                  from={isLeft ? "left" : "right"}
                  exit
                  className={cn(
                    "relative z-10",
                    isLeft ? "md:col-start-1" : "md:col-start-2",
                  )}
                >
                  {/* icon with soft halo rings */}
                  <div
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute -top-7 z-20 flex size-24 items-center justify-center rounded-full bg-primary/5 dark:bg-primary/10",
                      isLeft
                        ? "-left-3 sm:-left-5 md:-left-4 lg:-left-7"
                        : "-left-3 sm:-left-5 md:left-auto md:-right-4 lg:-right-7",
                    )}
                  >
                    <div className="flex size-[4.5rem] items-center justify-center rounded-full bg-primary/10 dark:bg-primary/20">
                      <div className="flex size-12 items-center justify-center rounded-full border border-primary/20 bg-card text-primary shadow-md">
                        <feature.icon className="size-5" />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-border/80 bg-card p-6 pt-11 shadow-[0_10px_35px_rgba(0,0,0,0.05)] transition duration-200 hover:border-primary/30 motion-safe:hover:-translate-y-1 sm:p-8 sm:pt-12 dark:shadow-[0_10px_35px_rgba(0,0,0,0.3)]">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-semibold tracking-tight">
                        {feature.title}
                      </h3>
                      <Badge
                        className="mt-0.5 shrink-0"
                        variant={
                          feature.status === "MVP" ? "default" : "outline"
                        }
                      >
                        {feature.status}
                      </Badge>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
