import { useAdminAuth } from "@/components/admin/auth/admin-auth-provider";
import { AdminLoading } from "@/components/admin/ui/admin-loading";
import { safeInternalPath } from "@/lib/admin-nav";
import { useNavigate, useSearchParams } from "@solidjs/router";
import { createEffect, Show, type JSX } from "solid-js";

/** Redirects authenticated admins away from login (and other guest-only routes). */
export function AdminGuestGuard(props: { children: JSX.Element }) {
  const { admin, loading } = useAdminAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  createEffect(() => {
    if (!loading && admin()) {
      navigate(safeInternalPath(typeof searchParams.next === "string" ? searchParams.next : null), {
        replace: true,
      });
    }
  });

  return (
    <Show
      when={!loading && !admin()}
      fallback={<AdminLoading message={loading ? "Loading…" : "Redirecting to dashboard…"} fullHeight />}
    >
      {props.children}
    </Show>
  );
}
