import { useAdminSidebar } from "@/context/admin-sidebar-context";
import { isTopOverlay, popOverlay, pushOverlay } from "@/lib/overlay-stack";
import { useEffect } from "react";

export function AdminBackdrop() {
  const { isMobileOpen, isDesktop, closeMobileSidebar } = useAdminSidebar();

  useEffect(() => {
    if (!isMobileOpen || isDesktop) return;
    const token = Symbol("sidebar-backdrop");
    pushOverlay(token);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isTopOverlay(token)) {
        e.preventDefault();
        e.stopPropagation();
        closeMobileSidebar();
      }
    }

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      popOverlay(token);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isMobileOpen, isDesktop, closeMobileSidebar]);

  if (!isMobileOpen || isDesktop) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-gray-900/60 lg:hidden"
      onClick={closeMobileSidebar}
      aria-hidden
    />
  );
}
