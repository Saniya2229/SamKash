import { BrandLoader } from "@/src/components/shared/brand/brand-loader";
import { Suspense } from "react";
import { connection } from "next/server";
import { LandingPage } from "./_components";

async function DynamicLandingPage() {
  await connection();

  return <LandingPage />;
}

export default function Home() {
  return (
    <Suspense fallback={<BrandLoader size={56} fullScreen />}>
      <DynamicLandingPage />
    </Suspense>
  );
}
