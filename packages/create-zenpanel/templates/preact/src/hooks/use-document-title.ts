import { adminConfig } from "@/config/admin.config";
import { useEffect } from "react";

/**
 * Sets `document.title` to "Page · Brand"; no title = brand name alone.
 * Pass `null` to leave the title to a child page (e.g. the 404 page).
 */
export function useDocumentTitle(title?: string | null) {
  useEffect(() => {
    if (title === null) return;
    document.title = title
      ? `${title} · ${adminConfig.brand.name}`
      : adminConfig.brand.name;
  }, [title]);
}
