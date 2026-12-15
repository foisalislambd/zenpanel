import { useAdminSidebar } from "@/context/admin-sidebar-context";
import { Show } from "solid-js";

/** Mobile drawer backdrop. Not focusable/tabbable; Escape is handled by the
 *  drawer's focus trap so only the topmost layer closes. */
export function AdminBackdrop() {
  const { isMobileOpen, isDesktop, closeMobileSidebar } = useAdminSidebar();

  return (
    <Show when={isMobileOpen() && !isDesktop()}>
      <div
        class="fixed inset-0 z-40 bg-gray-900/60 lg:hidden"
        aria-hidden="true"
        onClick={closeMobileSidebar}
      />
    </Show>
  );
}
