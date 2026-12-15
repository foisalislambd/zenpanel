import { reactive } from "vue";

export type AdminToastVariant = "success" | "error" | "info";

export type AdminToastInput = {
  title: string;
  description?: string;
  variant?: AdminToastVariant;
  /** Auto-dismiss after ms (default 4000, errors 8000). Pass 0 to keep until closed. */
  duration?: number;
};

export type AdminToastItem = AdminToastInput & { id: number; variant: AdminToastVariant; duration: number };

const toasts = reactive<AdminToastItem[]>([]);
const timers = new Map<number, { handle: number; startedAt: number; remaining: number; paused: boolean }>();
let nextId = 1;

function clearTimer(id: number) {
  const timer = timers.get(id);
  if (timer) window.clearTimeout(timer.handle);
  timers.delete(id);
}

function dismiss(id: number) {
  clearTimer(id);
  const index = toasts.findIndex((t) => t.id === id);
  if (index >= 0) toasts.splice(index, 1);
}

function startTimer(id: number, ms: number) {
  if (ms <= 0) return;
  const handle = window.setTimeout(() => dismiss(id), ms);
  timers.set(id, { handle, startedAt: Date.now(), remaining: ms, paused: false });
}

/** Pause auto-dismiss while the toast is hovered or focused. */
function pause(id: number) {
  const timer = timers.get(id);
  if (!timer || timer.paused) return;
  window.clearTimeout(timer.handle);
  timer.paused = true;
  timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
}

function resume(id: number) {
  const timer = timers.get(id);
  if (!timer || !timer.paused) return;
  startTimer(id, timer.remaining);
}

function toast({ variant = "success", duration, ...rest }: AdminToastInput) {
  const id = nextId++;
  const effective = duration ?? (variant === "error" ? 8000 : 4000);
  toasts.push({ id, variant, duration: effective, ...rest });
  while (toasts.length > 4) dismiss(toasts[0].id);
  startTimer(id, effective);
}

/** App-wide toast notifications, rendered by <AdminToastHost />. */
export function useAdminToast() {
  return { toasts, toast, dismiss, pause, resume };
}
