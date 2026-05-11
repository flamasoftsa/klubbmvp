"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";

export default function RootPage() {
  const { user, canOrganize, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user || !canOrganize) {
        router.replace("/login");
      } else {
        router.replace("/dashboard");
      }
    }
  }, [user, canOrganize, loading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <Loader2 className="h-5 w-5 animate-spin text-[#fcee21]" />
    </div>
  );
}
