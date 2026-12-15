import { onMounted, onUnmounted, ref } from "vue";

export const DESKTOP_BREAKPOINT = 1024;

export function useIsDesktop() {
  const mq =
    typeof window === "undefined"
      ? null
      : window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`);
  // Initialise synchronously so the first render already matches the viewport.
  const isDesktop = ref(mq?.matches ?? false);

  if (mq) {
    const onChange = () => {
      isDesktop.value = mq.matches;
    };
    onMounted(() => mq.addEventListener("change", onChange));
    onUnmounted(() => mq.removeEventListener("change", onChange));
  }

  return isDesktop;
}
