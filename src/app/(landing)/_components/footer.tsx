import { BrandLogo } from "@/src/components/shared/brand/brand-logo";
import { PROJECT_NAME } from "@/src/constants";

export function Footer() {
  return (
    <footer className="border-t border-border/60 py-10">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 px-4 text-center text-sm text-muted-foreground sm:px-6 md:grid-cols-3 lg:px-8">
        <div className="flex justify-center md:justify-start">
          <BrandLogo
            size={36}
            nameClassName="text-sm font-medium text-foreground"
          />
        </div>
        <p>AI workspace SaaS — create, organize, reuse.</p>
        <p className="md:text-right">
          &copy; {new Date().getFullYear()} {PROJECT_NAME}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
