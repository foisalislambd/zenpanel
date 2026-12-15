export type AdminToastVariant = "success" | "error" | "info";

export type AdminToastInput = {
  title: string;
  description?: string;
  variant?: AdminToastVariant;
  /** Auto-dismiss after ms (default 4000, errors 8000). Pass 0 to keep until closed. */
  duration?: number;
};

export type AdminToastItem = AdminToastInput & { id: number; variant: AdminToastVariant; duration: number };

const state = $state<{ items: AdminToastItem[] }>({ items: [] });
let nextId = 1;
const timers = new Map<number, { handle: number; remaining: number; startedAt: number }>();

function clearTimer(id: number) {
  const t = timers.get(id);
  if (t) window.clearTimeout(t.handle);
  timers.delete(id);
}

function arm(id: number, ms: number) {
  clearTimer(id);
  if (ms <= 0) return;
  const handle = window.setTimeout(() => dismiss(id), ms);
  timers.set(id, { handle, remaining: ms, startedAt: Date.now() });
}

function dismiss(id: number) {
  clearTimer(id);
  state.items = state.items.filter((t) => t.id !== id);
}

/** Pause auto-dismiss while the toast is hovered or focused. */
function pause(id: number) {
  const t = timers.get(id);
  if (!t) return;
  window.clearTimeout(t.handle);
  t.remaining = Math.max(0, t.remaining - (Date.now() - t.startedAt));
}

function resume(id: number) {
  const t = timers.get(id);
  if (t) arm(id, t.remaining);
}

function toast({ variant = "success", duration, ...rest }: AdminToastInput) {
  const id = nextId++;
  const effective = duration ?? (variant === "error" ? 8000 : 4000);
  const next = [...state.items, { id, variant, duration: effective, ...rest }];
  // Cap the stack; drop (and untime) the oldest beyond four.
  for (const dropped of next.slice(0, Math.max(0, next.length - 4))) clearTimer(dropped.id);
  state.items = next.slice(-4);
  arm(id, effective);
}

/** App-wide toast notifications, rendered by <AdminToastHost />. */
export function useAdminToast() {
  return {
    get toasts() {
      return state.items;
    },
    toast,
    dismiss,
    pause,
    resume,
  };
}
