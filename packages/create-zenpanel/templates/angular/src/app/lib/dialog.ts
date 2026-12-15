/**
 * Framework-agnostic dialog behaviour: focus trap, Escape to close,
 * body scroll lock and focus restore. Call `activate` when the panel is
 * mounted and run the returned cleanup when it closes.
 *
 * Dialogs form a stack: only the topmost dialog answers Escape/Tab, so a
 * confirmation opened over a drawer closes first and the drawer stays.
 */
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const dialogStack: symbol[] = [];

/** True while any modal dialog/drawer is open (for lower layers' Escape). */
export function hasOpenDialog(): boolean {
  return dialogStack.length > 0;
}

export function activateDialog(
  panel: HTMLElement,
  onClose: () => void,
  initialFocus?: HTMLElement | null,
): () => void {
  const token = Symbol("dialog");
  dialogStack.push(token);
  const isTop = () => dialogStack[dialogStack.length - 1] === token;

  const previouslyFocused = document.activeElement as HTMLElement | null;
  const first =
    initialFocus ??
    panel.querySelector<HTMLElement>("[data-autofocus]") ??
    panel.querySelector<HTMLElement>(FOCUSABLE);
  (first ?? panel).focus();

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  function focusables(): HTMLElement[] {
    return [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (n) => n.offsetParent !== null || n === document.activeElement,
    );
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!isTop()) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = focusables();
    if (nodes.length === 0) {
      e.preventDefault();
      panel.focus();
      return;
    }
    const firstNode = nodes[0];
    const lastNode = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (!panel.contains(active)) {
      // Focus escaped the trap (e.g. browser chrome / programmatic move):
      // pull it back instead of letting Tab wander the page behind.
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
    if (target && panel.contains(target)) return;
    // Something outside the modal took focus: pull it back in.
    (focusables()[0] ?? panel).focus();
  }

  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("focusin", onFocusIn, true);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const index = dialogStack.indexOf(token);
    if (index >= 0) dialogStack.splice(index, 1);
    document.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("focusin", onFocusIn, true);
    document.body.style.overflow = prevOverflow;
    previouslyFocused?.focus?.();
  };
}

/** Menu keyboard support: arrows move between `[role=menuitem]`, Escape/Tab close. */
export function activateMenu(menu: HTMLElement, onClose: (restoreFocus: boolean) => void): () => void {
  const items = () => [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  items()[0]?.focus();
  function onKeyDown(e: KeyboardEvent) {
    if (hasOpenDialog()) return;
    if (e.key === "Escape") {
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
  document.addEventListener("keydown", onKeyDown);
  return () => document.removeEventListener("keydown", onKeyDown);
}

/** Roving-tabindex helper for tablists: returns the next index for a key, or -1. */
export function nextTabIndex(key: string, index: number, count: number): number {
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return -1;
}
