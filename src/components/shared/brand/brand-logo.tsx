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

const DEFAULT_NAME_CLASS = "text-base font-semibold tracking-tight sm:text-lg";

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
        src="/brand/logo-light.png"
        alt={alt}
        width={size}
        height={size}
        className="shrink-0 dark:hidden"
      />
      {/* Dark theme: light logo */}
      <Image
        src="/brand/logo-dark.png"
        alt={alt}
        width={size}
        height={size}
        className="hidden shrink-0 dark:block"
      />
      {showName && (
        <span className={nameClassName ?? DEFAULT_NAME_CLASS}>
          {PROJECT_NAME}
        </span>
      )}
    </span>
  );
}
