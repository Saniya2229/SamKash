import { Reveal } from "@/src/app/(landing)/_components/motion/reveal";
import { cn } from "@/src/lib/utils";

type AuthCardProps = {
  children: React.ReactNode;
  className?: string;
};

export function AuthCard({ children, className }: AuthCardProps) {
  return (
    <Reveal
      delay={150}
      className={cn(
        "rounded-2xl border border-border/80 bg-card/90 p-6 shadow-[0_10px_35px_rgba(0,0,0,0.06)] backdrop-blur-sm sm:p-8 dark:shadow-[0_10px_35px_rgba(0,0,0,0.35)]",
        className,
      )}
    >
      {children}
    </Reveal>
  );
}
