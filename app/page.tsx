"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

export default function Home() {
  const s = useStore();
  const router = useRouter();
  useEffect(() => {
    if (s.hydrated) router.replace(s.onboarded ? "/dashboard" : "/onboarding");
  }, [s.hydrated, s.onboarded, router]);
  return <div className="h-screen bg-canvas" />;
}
