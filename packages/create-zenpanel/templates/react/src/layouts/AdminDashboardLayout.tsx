import { AdminGuard } from "@/components/admin/auth/admin-guard";
import { AdminChatRouteBridge } from "@/components/admin/chat/admin-chat-route-bridge";
import { AdminBackdrop } from "@/components/admin/layout/admin-backdrop";
import { AdminHeader } from "@/components/admin/layout/admin-header";
import { AdminSidebar } from "@/components/admin/layout/admin-sidebar";
import { useAdminChatPanel } from "@/context/admin-chat-panel-context";
import {
  SIDEBAR_WIDTH_COLLAPSED,
  SIDEBAR_WIDTH_EXPANDED,
  useAdminSidebar,
} from "@/context/admin-sidebar-context";
import { cn } from "@/lib/cn";
import { matchAdminNavItem, normalizePathname } from "@/lib/admin-nav";
import { useDocumentTitle } from "@/hooks/use-document-title";
import { Outlet, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect, useRef } from "react";

const AdminChatPanel = lazy(() =>
  import("@/components/admin/chat/admin-chat-panel").then((m) => ({
    default: m.AdminChatPanel,
  })),
);

export function AdminDashboardLayout() {
  const { pathname } = useLocation();
  const path = normalizePathname(pathname);
  const isFullBleedPage = path === "/admin/messages";
  const navItem = matchAdminNavItem(path);
  useDocumentTitle(navItem?.name);
  const { isExpanded, isDesktop } = useAdminSidebar();
  const { isOpen: isChatOpen, isDesktop: isChatDesktop } = useAdminChatPanel();
  const mainRef = useRef<HTMLElement>(null);
  const prevPathRef = useRef(path);

  // Route change: scroll back to top and move focus to main (announced below).
  useEffect(() => {
    if (prevPathRef.current === path) return;
    prevPathRef.current = path;
    mainRef.current?.scrollTo({ top: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [path]);

  const sidebarWidth = isDesktop
    ? isExpanded
      ? SIDEBAR_WIDTH_EXPANDED
      : SIDEBAR_WIDTH_COLLAPSED
    : 0;

  const chatPushLayout = isChatOpen && isChatDesktop && !isFullBleedPage;
  const chatOverlay = isChatOpen && (isFullBleedPage || !isChatDesktop);

  return (
    <AdminGuard>
      <AdminChatRouteBridge />
      <a href="#admin-main" className="admin-skip-link">
        Skip to content
      </a>
      <div className="admin-shell admin-main flex h-dvh w-full overflow-hidden">
        <div
          className="hidden shrink-0 transition-[width] duration-300 ease-in-out lg:block"
          style={{ width: sidebarWidth }}
          aria-hidden
        />

        <AdminSidebar />
        <AdminBackdrop />

        <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <AdminHeader />
            <p className="sr-only" aria-live="polite">
              {navItem?.name ?? "Admin"}
            </p>
            <main
              ref={mainRef}
              id="admin-main"
              tabIndex={-1}
              className={cn(
                "focus:outline-none",
                "admin-scrollbar min-h-0 flex-1",
                isFullBleedPage
                  ? "overflow-hidden"
                  : "overflow-y-auto overflow-x-hidden",
              )}
            >
              <div
                className={cn(
                  "w-full",
                  isFullBleedPage
                    ? "flex h-full min-h-0 flex-col px-0"
                    : "px-3 py-4 sm:px-4 sm:py-5",
                )}
              >
                <div
                  className={cn(
                    "mx-auto w-full max-w-[1600px]",
                    isFullBleedPage && "flex min-h-0 max-w-none flex-1 flex-col",
                  )}
                >
                  <Outlet />
                </div>
              </div>
            </main>
          </div>

          {chatPushLayout && (
            <Suspense fallback={null}>
              <AdminChatPanel overlay={false} />
            </Suspense>
          )}
        </div>

        {chatOverlay && (
          <Suspense fallback={null}>
            <AdminChatPanel overlay />
          </Suspense>
        )}
      </div>
    </AdminGuard>
  );
}
