import { PROJECT_NAME } from "@/src/constants";
import { cn } from "@/src/lib/utils";
import Image from "next/image";

interface BrandLogoProps {
  /** Logo width/height in px. Keep it 36 or more: the monogram has thin lines. */
  size?: number;
  /** Show the brand name text next to the logo. */
  showName?: boolean;
  className?: string;
  /** Replaces the default brand-name text style. */
  nameClassName?: string;
}

const DEFAULT_NAME_CLASS = "text-base sm:text-lg";

export function BrandLogo({
  size = 40,
  showName = true,
  className,
  nameClassName,
}: BrandLogoProps) {
  // The name is already visible as text, so the image is decorative then.
  const alt = showName ? "" : PROJECT_NAME;

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* Light theme: dark logo */}
      <Image
        src="/brand/ks-logo-light.png"
        alt={alt}
        width={size}
        height={size}
        className="shrink-0 rounded-xl object-contain ring-1 ring-primary/20 shadow-sm dark:hidden"
      />
      {/* Dark theme: light logo */}
      <Image
        src="/brand/ks-logo-dark.png"
        alt={alt}
        width={size}
        height={size}
        className="hidden shrink-0 rounded-xl object-contain ring-1 ring-primary/30 shadow-sm dark:block"
      />
      {showName && (
        <span
          className={cn(
            "font-brand font-bold tracking-[0.02em] bg-clip-text text-transparent",
            nameClassName ?? DEFAULT_NAME_CLASS,
          )}
          style={{
            backgroundImage:
              "linear-gradient(90deg, var(--foreground) 0%, var(--foreground) 44%, #818cf8 46%, #38bdf8 100%)",
          }}
        >
          {PROJECT_NAME}
        </span>
      )}
    </span>
  );
}
