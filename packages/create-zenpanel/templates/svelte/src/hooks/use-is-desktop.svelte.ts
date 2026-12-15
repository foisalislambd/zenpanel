export const DESKTOP_BREAKPOINT = 1024;

export function createIsDesktop(breakpoint = DESKTOP_BREAKPOINT) {
  // Synchronous initial value so first paint already uses the right layout.
  let isDesktop = $state(
    typeof window !== "undefined"
      ? window.matchMedia(`(min-width: ${breakpoint}px)`).matches
      : false,
  );

  $effect(() => {
    const mq = window.matchMedia(`(min-width: ${breakpoint}px)`);
    isDesktop = mq.matches;

    const onChange = () => {
      isDesktop = mq.matches;
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  });

  return {
    get current() {
      return isDesktop;
    },
  };
}
