/**
 * Framework-agnostic dialog behaviour: focus trap, Escape to close,
 * body scroll lock and focus restore. Call `activate` when the panel is
 * mounted and run the returned cleanup when it closes.
 *
 * Escape layers form a stack: only the topmost layer (dialog, drawer,
 * menu, palette, chat, mobile nav) reacts to Escape, so one keypress
 * never closes two overlays at once.
 */
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

type EscapeLayer = { id: number };
const escapeStack: EscapeLayer[] = [];
let layerSeq = 0;

function pushLayer(): { isTop: () => boolean; release: () => void } {
  const layer: EscapeLayer = { id: ++layerSeq };
  escapeStack.push(layer);
  return {
    isTop: () => escapeStack[escapeStack.length - 1] === layer,
    release: () => {
      const index = escapeStack.indexOf(layer);
      if (index >= 0) escapeStack.splice(index, 1);
    },
  };
}

/** Register a non-dialog overlay (chat, mobile nav) in the Escape stack. */
export function pushEscapeLayer(onEscape: () => void): () => void {
  const layer = pushLayer();
  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== "Escape" || !layer.isTop()) return;
    e.stopPropagation();
    onEscape();
  }
  document.addEventListener("keydown", onKeyDown, true);
  return () => {
    document.removeEventListener("keydown", onKeyDown, true);
    layer.release();
  };
}

export function activateDialog(
  panel: HTMLElement,
  onClose: () => void,
  initialFocus?: HTMLElement | null,
): () => void {
  const layer = pushLayer();
  const previouslyFocused = document.activeElement as HTMLElement | null;
  const first =
    initialFocus ??
    panel.querySelector<HTMLElement>("[data-autofocus]") ??
    panel.querySelector<HTMLElement>(FOCUSABLE);
  (first ?? panel).focus();

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  function onKeyDown(e: KeyboardEvent) {
    if (!layer.isTop()) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (n) => n.offsetParent !== null,
    );
    if (nodes.length === 0) {
      e.preventDefault();
      panel.focus();
      return;
    }
    const firstNode = nodes[0];
    const lastNode = nodes[nodes.length - 1];
    // Focus escaped the panel (e.g. clicked browser chrome): pull it back in.
    if (!panel.contains(document.activeElement)) {
      e.preventDefault();
      (e.shiftKey ? lastNode : firstNode).focus();
    } else if (e.shiftKey && document.activeElement === firstNode) {
      e.preventDefault();
      lastNode.focus();
    } else if (!e.shiftKey && document.activeElement === lastNode) {
      e.preventDefault();
      firstNode.focus();
    }
  }

  document.addEventListener("keydown", onKeyDown, true);
  return () => {
    document.removeEventListener("keydown", onKeyDown, true);
    layer.release();
    document.body.style.overflow = prevOverflow;
    previouslyFocused?.focus?.();
  };
}

/** Menu keyboard support: arrows move between `[role=menuitem]`, Escape/Tab close. */
export function activateMenu(menu: HTMLElement, onClose: (restoreFocus: boolean) => void): () => void {
  const layer = pushLayer();
  const items = () => [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  items()[0]?.focus();
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      if (!layer.isTop()) return;
      e.stopPropagation();
      onClose(true);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const list = items();
      const index = list.indexOf(document.activeElement as HTMLElement);
      const next =
        e.key === "ArrowDown" ? (index + 1) % list.length : (index - 1 + list.length) % list.length;
      list[next]?.focus();
    }
    if (e.key === "Tab") onClose(false);
  }
  document.addEventListener("keydown", onKeyDown);
  return () => {
    document.removeEventListener("keydown", onKeyDown);
    layer.release();
  };
}

/** Roving-tabindex helper for tablists: returns the next index for a key, or -1. */
export function nextTabIndex(key: string, index: number, count: number): number {
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return -1;
}
