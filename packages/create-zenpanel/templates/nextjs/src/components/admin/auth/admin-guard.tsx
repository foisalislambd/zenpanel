"use client";

import { useAdminAuth } from "@/components/admin/auth/admin-auth-provider";
import { AdminLoading } from "@/components/admin/ui/admin-loading";
import { adminLoginHref } from "@/lib/admin-nav";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { admin, loading } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !admin) {
      router.replace(adminLoginHref());
    }
  }, [admin, loading, router]);

  // Do not mount children pre-auth: hidden pages would still open portals
  // (e.g. ?new=1 dialogs). The admin layout opts out of Cache Components
  // instant validation (`export const instant = false`), so this is safe.
  if (loading || !admin) {
    return (
      <AdminLoading
        message={loading ? "Loading…" : "Redirecting to sign in…"}
        fullHeight
      />
    );
  }

  return <>{children}</>;
}
