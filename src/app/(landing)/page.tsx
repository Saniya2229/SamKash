import { Suspense } from "react";
import { connection } from "next/server";
import { LandingPage } from "./_components";

async function DynamicLandingPage() {
  await connection();

  return <LandingPage />;
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <DynamicLandingPage />
    </Suspense>
  );
}
