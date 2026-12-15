/**
 * Framework-agnostic dialog behaviour: focus trap, Escape to close,
 * body scroll lock and focus restore. Call `activate` when the panel is
 * mounted and run the returned cleanup when it closes.
 *
 * Dialogs form a stack: only the topmost dialog traps focus and answers
 * Escape, so a confirmation opened over a drawer never closes both.
 */
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

type DialogEntry = { panel: HTMLElement; onClose: () => void };
const dialogStack: DialogEntry[] = [];

/** True while any modal dialog/drawer is open (non-modal layers yield Escape). */
export function hasOpenDialog(): boolean {
  return dialogStack.length > 0;
}

function focusableIn(panel: HTMLElement): HTMLElement[] {
  return [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (n) => n.getClientRects().length > 0,
  );
}

export function activateDialog(
  panel: HTMLElement,
  onClose: () => void,
  initialFocus?: HTMLElement | null,
): () => void {
  const entry: DialogEntry = { panel, onClose };
  dialogStack.push(entry);
  const previouslyFocused = document.activeElement as HTMLElement | null;
  const first =
    initialFocus ??
    panel.querySelector<HTMLElement>("[data-autofocus]") ??
    focusableIn(panel)[0];
  (first ?? panel).focus();
  // Retry next microtask: a drawer may still be `inert` during the same
  // reactive flush that opened it, which would swallow the first focus().
  queueMicrotask(() => {
    if (dialogStack[dialogStack.length - 1] === entry && document.contains(panel) && !panel.contains(document.activeElement)) {
      (first ?? panel).focus();
    }
  });

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  const isTop = () => dialogStack[dialogStack.length - 1] === entry;

  function onKeyDown(e: KeyboardEvent) {
    if (!isTop()) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = focusableIn(panel);
    if (nodes.length === 0) {
      e.preventDefault();
      panel.focus();
      return;
    }
    const firstNode = nodes[0];
    const lastNode = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (!panel.contains(active)) {
      // Focus escaped (e.g. browser UI / programmatic move): pull it back.
      e.preventDefault();
      (e.shiftKey ? lastNode : firstNode).focus();
    } else if (e.shiftKey && active === firstNode) {
      e.preventDefault();
      lastNode.focus();
    } else if (!e.shiftKey && active === lastNode) {
      e.preventDefault();
      firstNode.focus();
    }
  }

  function onFocusIn(e: FocusEvent) {
    if (!isTop()) return;
    const target = e.target as Node | null;
    if (target && !panel.contains(target)) {
      (focusableIn(panel)[0] ?? panel).focus();
    }
  }

  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("focusin", onFocusIn, true);
  return () => {
    const index = dialogStack.indexOf(entry);
    if (index >= 0) dialogStack.splice(index, 1);
    document.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("focusin", onFocusIn, true);
    document.body.style.overflow = prevOverflow;
    if (previouslyFocused && document.contains(previouslyFocused)) {
      previouslyFocused.focus?.();
    } else if (dialogStack.length === 0) {
      // Trigger unmounted (e.g. drawer closed before its confirm): land on
      // the page heading instead of dropping focus to <body>.
      const heading = document.querySelector<HTMLElement>("main h1, h1");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
    } else {
      const next = dialogStack[dialogStack.length - 1];
      if (next) (focusableIn(next.panel)[0] ?? next.panel).focus();
    }
  };
}

/** Menu keyboard support: arrows move between `[role=menuitem]`, Escape/Tab close. */
export function activateMenu(menu: HTMLElement, onClose: (restoreFocus: boolean) => void): () => void {
  const items = () => [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  items()[0]?.focus();
  function onKeyDown(e: KeyboardEvent) {
    if (hasOpenDialog()) return; // topmost dialog owns Escape
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose(true);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const list = items();
      if (list.length === 0) return;
      const index = list.indexOf(document.activeElement as HTMLElement);
      const next =
        e.key === "ArrowDown" ? (index + 1) % list.length : (index - 1 + list.length) % list.length;
      list[next]?.focus();
    }
    if (e.key === "Tab") onClose(false);
  }
  document.addEventListener("keydown", onKeyDown, true);
  return () => document.removeEventListener("keydown", onKeyDown, true);
}

/** Roving-tabindex helper for tablists: returns the next index for a key, or -1. */
export function nextTabIndex(key: string, index: number, count: number): number {
  if (count <= 0) return -1;
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return -1;
}
