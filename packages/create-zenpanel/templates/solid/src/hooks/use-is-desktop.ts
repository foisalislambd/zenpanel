import { createSignal, onCleanup, onMount } from "solid-js";

export const DESKTOP_BREAKPOINT = 1024;

/**
 * True at/above `breakpoint` px. Initialised synchronously from
 * `matchMedia` so first paint already has the right layout (no flash of
 * the mobile drawer / overlay on desktop).
 */
export function useIsDesktop(breakpoint: number = DESKTOP_BREAKPOINT) {
  const query = `(min-width: ${breakpoint}px)`;
  const [isDesktop, setIsDesktop] = createSignal(
    typeof window !== "undefined" && window.matchMedia(query).matches,
  );

  onMount(() => {
    const mq = window.matchMedia(query);
    setIsDesktop(mq.matches);

    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    onCleanup(() => mq.removeEventListener("change", onChange));
  });

  return isDesktop;
}
