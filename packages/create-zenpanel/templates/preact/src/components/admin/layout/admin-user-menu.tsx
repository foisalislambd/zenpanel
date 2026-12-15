import { useAdminAuth } from "@/components/admin/auth/admin-auth-provider";
import { ChevronDown, LogOut, Settings, SlidersHorizontal } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { isTopOverlay, popOverlay, pushOverlay } from "@/lib/overlay-stack";
import { useEffect, useId, useRef, useState } from "react";

export function AdminUserMenu() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (!open) return;
    const token = Symbol("user-menu");
    pushOverlay(token);
    const items = () => [...(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    items()[0]?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (!isTopOverlay(token)) return;
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const list = items();
        const index = list.indexOf(document.activeElement as HTMLElement);
        const next = e.key === "ArrowDown" ? (index + 1) % list.length : (index - 1 + list.length) % list.length;
        list[next]?.focus();
      }
      if (e.key === "Tab") setOpen(false);
    }

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      popOverlay(token);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open]);

  function handleLogout() {
    setOpen(false);
    logout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="relative" ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 min-w-10 items-center gap-2 rounded-lg border border-gray-200 bg-white pr-2 pl-1 text-sm font-medium transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-white/5"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-label={`Account menu for ${admin?.username ?? "admin"}`}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-500 text-xs font-semibold text-white">
          {admin?.username?.charAt(0)?.toUpperCase() ?? "A"}
        </span>
        <span className="hidden min-w-0 text-left md:block">
          <span className="block truncate text-sm font-medium text-gray-900 dark:text-white">
            {admin?.username ?? "admin"}
          </span>
        </span>
        <ChevronDown
          className={`hidden h-4 w-4 shrink-0 text-gray-500 transition md:block ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Account"
          className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
            <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
              {admin?.username}
            </p>
            <p className="truncate text-xs text-gray-500 dark:text-gray-400">{admin?.email}</p>
          </div>
          <Link
            to="/admin/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex min-h-10 items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus-visible:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5 dark:focus-visible:bg-white/5"
          >
            <Settings className="h-4 w-4" aria-hidden />
            Account settings
          </Link>
          <Link
            to="/admin/settings?tab=preferences"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex min-h-10 items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus-visible:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5 dark:focus-visible:bg-white/5"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Preferences
          </Link>
          <div className="my-1 h-px bg-gray-100 dark:bg-gray-800" role="separator" />
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleLogout()}
            className="flex min-h-10 w-full items-center gap-2 px-4 py-2.5 text-sm text-error-500 hover:bg-error-50 focus-visible:bg-error-50 dark:hover:bg-error-500/10 dark:focus-visible:bg-error-500/10"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
