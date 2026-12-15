import { Injectable, signal } from '@angular/core';

export type AdminToastVariant = 'success' | 'error' | 'info';

export type AdminToastInput = {
  title: string;
  description?: string;
  variant?: AdminToastVariant;
  /** Auto-dismiss after ms (default 4000, errors 8000). Pass 0 to keep until closed. */
  duration?: number;
};

export type AdminToastItem = AdminToastInput & { id: number; variant: AdminToastVariant };

type Timer = { handle: number | null; remaining: number; startedAt: number };

/** App-wide toast notifications, rendered by <app-admin-toast-host />. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<AdminToastItem[]>([]);
  private nextId = 1;
  private readonly timers = new Map<number, Timer>();

  toast({ variant = 'success', duration, ...rest }: AdminToastInput): void {
    const id = this.nextId++;
    // Errors need longer to read; explicit durations win.
    const effective = duration ?? (variant === 'error' ? 8000 : 4000);
    this.toasts.update((items) => [...items, { id, variant, duration: effective, ...rest }].slice(-4));
    // Drop timers for toasts pushed out by the cap.
    const live = new Set(this.toasts().map((t) => t.id));
    for (const key of [...this.timers.keys()]) {
      if (!live.has(key)) this.clearTimer(key);
    }
    if (effective > 0) {
      this.timers.set(id, { handle: null, remaining: effective, startedAt: 0 });
      this.arm(id);
    }
  }

  /** Pause auto-dismiss while the pointer/focus is on the toast. */
  pause(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.handle === null) return;
    window.clearTimeout(timer.handle);
    timer.handle = null;
    timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
  }

  resume(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.handle !== null) return;
    this.arm(id);
  }

  dismiss(id: number): void {
    this.clearTimer(id);
    this.toasts.update((items) => items.filter((t) => t.id !== id));
  }

  private arm(id: number): void {
    const timer = this.timers.get(id);
    if (!timer) return;
    timer.startedAt = Date.now();
    timer.handle = window.setTimeout(() => this.dismiss(id), timer.remaining);
  }

  private clearTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer && timer.handle !== null) window.clearTimeout(timer.handle);
    this.timers.delete(id);
  }
}
