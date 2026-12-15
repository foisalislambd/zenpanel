import { useEffect, useState } from "react";

export const DESKTOP_BREAKPOINT = 1024;
export const XL_BREAKPOINT = 1280;

/** Synchronous initial value from matchMedia (no first-paint layout flip). */
export function useIsDesktop(breakpoint: number = DESKTOP_BREAKPOINT) {
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia(`(min-width: ${breakpoint}px)`).matches,
  );

  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [breakpoint]);

  return isDesktop;
}
