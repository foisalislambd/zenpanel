import { createSignal } from "solid-js";

export type AdminToastVariant = "success" | "error" | "info";

export type AdminToastInput = {
  title: string;
  description?: string;
  variant?: AdminToastVariant;
  /** Auto-dismiss after ms (default 4000, errors 8000). Pass 0 to keep until closed. */
  duration?: number;
};

export type AdminToastItem = AdminToastInput & { id: number; variant: AdminToastVariant };

const [toasts, setToasts] = createSignal<AdminToastItem[]>([]);
let nextId = 1;

type Timer = { handle: number | null; startedAt: number; remaining: number };
const timers = new Map<number, Timer>();

function dismiss(id: number) {
  const timer = timers.get(id);
  if (timer?.handle != null) window.clearTimeout(timer.handle);
  timers.delete(id);
  setToasts((items) => items.filter((t) => t.id !== id));
}

function schedule(id: number, remaining: number) {
  const timer: Timer = { handle: null, startedAt: Date.now(), remaining };
  timer.handle = window.setTimeout(() => dismiss(id), remaining);
  timers.set(id, timer);
}

/** Pause auto-dismiss while the toast is hovered or focused. */
function pause(id: number) {
  const timer = timers.get(id);
  if (!timer || timer.handle == null) return;
  window.clearTimeout(timer.handle);
  timer.handle = null;
  timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
}

function resume(id: number) {
  const timer = timers.get(id);
  if (!timer || timer.handle != null) return;
  schedule(id, timer.remaining);
}

function toast({ variant = "success", duration, ...rest }: AdminToastInput) {
  const id = nextId++;
  const effective = duration ?? (variant === "error" ? 8000 : 4000);
  setToasts((items) => {
    const next = [...items, { id, variant, duration: effective, ...rest }];
    // Keep at most 4; clear timers for any pushed out.
    for (const dropped of next.slice(0, -4)) {
      const timer = timers.get(dropped.id);
      if (timer?.handle != null) window.clearTimeout(timer.handle);
      timers.delete(dropped.id);
    }
    return next.slice(-4);
  });
  if (effective > 0) schedule(id, effective);
}

/** App-wide toast notifications, rendered by <AdminToastHost />. */
export function useAdminToast() {
  return { toasts, toast, dismiss, pause, resume };
}
