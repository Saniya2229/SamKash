import { BrandLogo } from "@/src/components/shared/brand/brand-logo";

export default function RootLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center"
    >
      <BrandLogo size={56} showName={false} className="animate-pulse" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}
