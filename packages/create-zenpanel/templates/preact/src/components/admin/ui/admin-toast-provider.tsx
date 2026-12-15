import { cn } from "@/lib/cn";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type AdminToastVariant = "success" | "error" | "info";

export type AdminToastInput = {
  title: string;
  description?: string;
  variant?: AdminToastVariant;
  /** Auto-dismiss after ms (default 4000). Pass 0 to keep until closed. */
  duration?: number;
};

type ToastItem = AdminToastInput & { id: number; variant: AdminToastVariant };

type ToastContextValue = {
  toast: (input: AdminToastInput) => void;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
} as const;

const iconColors: Record<AdminToastVariant, string> = {
  success: "text-success-600 dark:text-success-500",
  error: "text-error-500",
  info: "text-brand-500 dark:text-brand-400",
};

/** App-wide toast notifications (bottom-right, polite live region). */
export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const timers = useRef(new Map<number, { handle: number; remaining: number; startedAt: number }>());

  const clearTimer = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer.handle);
    timers.current.delete(id);
  }, []);

  const dismiss = useCallback(
    (id: number) => {
      clearTimer(id);
      setToasts((list) => list.filter((t) => t.id !== id));
    },
    [clearTimer],
  );

  const startTimer = useCallback(
    (id: number, duration: number) => {
      if (duration <= 0) return;
      const handle = window.setTimeout(() => dismiss(id), duration);
      timers.current.set(id, { handle, remaining: duration, startedAt: Date.now() });
    },
    [dismiss],
  );

  const pauseTimer = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (!timer) return;
    window.clearTimeout(timer.handle);
    timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
  }, []);

  const resumeTimer = useCallback(
    (id: number) => {
      const timer = timers.current.get(id);
      if (timer) startTimer(id, timer.remaining);
    },
    [startTimer],
  );

  const toast = useCallback(
    ({ variant = "success", duration, ...rest }: AdminToastInput) => {
      // Errors stay longer so they can actually be read.
      const effective = duration ?? (variant === "error" ? 8000 : 4000);
      const id = nextId.current++;
      setToasts((list) => {
        const next = [...list.slice(-3), { id, variant, duration: effective, ...rest }];
        // Clear timers for toasts pushed out of the stack.
        list.slice(0, Math.max(0, list.length - 3)).forEach((t) => clearTimer(t.id));
        return next;
      });
      startTimer(id, effective);
    },
    [clearTimer, startTimer],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-3 z-[70] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5"
      >
        {toasts.map((t) => {
          const Icon = icons[t.variant];
          return (
            <div
              key={t.id}
              role={t.variant === "error" ? "alert" : "status"}
              className="admin-toast pointer-events-auto flex w-full items-start gap-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-lg sm:w-[360px] dark:border-gray-700 dark:bg-gray-900"
              onMouseEnter={() => pauseTimer(t.id)}
              onMouseLeave={() => resumeTimer(t.id)}
              onFocus={() => pauseTimer(t.id)}
              onBlur={() => resumeTimer(t.id)}
            >
              <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", iconColors[t.variant])} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{t.title}</p>
                {t.description && (
                  <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="-m-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/10 dark:hover:text-gray-200"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useAdminToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useAdminToast must be used within AdminToastProvider");
  return ctx;
}
