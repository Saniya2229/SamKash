import { BrandLogo } from "@/src/components/shared/brand/brand-logo";
import { buttonVariants } from "@/src/components/ui/button";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-4 text-center">
      <BrandLogo size={48} />

      <div className="space-y-2">
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Page not found
        </h1>
        <p className="mx-auto max-w-md text-muted-foreground">
          The page you are looking for does not exist or may have been moved.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          Go home
        </Link>
        <Link
          href="/dashboard"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          Open dashboard
        </Link>
      </div>
    </main>
  );
}
