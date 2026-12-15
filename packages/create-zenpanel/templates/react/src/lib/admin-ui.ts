/** Shared class strings and helpers for admin form controls. */
export const adminInputClass =
  "h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-base text-gray-900 transition placeholder:text-gray-500 focus:border-brand-400 focus:ring-2 focus:ring-brand-500/20 focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 sm:h-10 sm:text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:disabled:bg-white/5";

export const adminInputErrorClass =
  "border-error-500 focus:border-error-500 focus:ring-error-500/20 dark:border-error-500";

export function fieldDescribedBy(id: string, error?: string, hint?: string) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}
