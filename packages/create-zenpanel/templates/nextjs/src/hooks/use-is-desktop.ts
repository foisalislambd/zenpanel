"use client";

import { useCallback, useSyncExternalStore } from "react";

export const DESKTOP_BREAKPOINT = 1024;
/** Chat pushes content only at xl+; below that it overlays instead of crushing. */
export const CHAT_DESKTOP_BREAKPOINT = 1280;

function getMediaQuery(breakpoint: number) {
  return window.matchMedia(`(min-width: ${breakpoint}px)`);
}

function getServerDesktopSnapshot() {
  return false;
}

export function useIsDesktop(breakpoint: number = DESKTOP_BREAKPOINT) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const mq = getMediaQuery(breakpoint);
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    [breakpoint],
  );
  const getSnapshot = useCallback(
    () => getMediaQuery(breakpoint).matches,
    [breakpoint],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getServerDesktopSnapshot);
}
