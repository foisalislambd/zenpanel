import { useAdminAuth } from "@/components/admin/auth/admin-auth-provider";
import { AdminLoading } from "@/components/admin/ui/admin-loading";
import { safeAdminNext } from "@/lib/admin-nav";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useEffect } from "react";

/** Redirects authenticated admins away from login (and other guest-only routes). */
export function AdminGuestGuard({ children }: { children: React.ReactNode }) {
  const { admin, loading } = useAdminAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (!loading && admin) {
      navigate(safeAdminNext(searchParams.get("next")), { replace: true });
    }
  }, [admin, loading, navigate, searchParams]);

  if (loading) {
    return <AdminLoading message="Loading…" fullHeight />;
  }

  if (admin) {
    return <AdminLoading message="Redirecting to dashboard…" fullHeight />;
  }

  return <>{children}</>;
}
