import { adminNavItems, withBase } from "./config.js";

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatCurrency(amount, currency = "USD") {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "-";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatChange(percent) {
  if (typeof percent !== "number" || !Number.isFinite(percent)) return "-";
  if (percent === 0) return "0%";
  const sign = percent > 0 ? "+" : "";
  return `${sign}${percent.toFixed(1)}%`;
}

export function formatRelativeTime(iso) {
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return "-";
  const diff = Math.max(0, Date.now() - time);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(time).toLocaleDateString();
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function formatToday() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function icon(name, className = "h-[22px] w-[22px] shrink-0") {
  return `<i data-lucide="${escapeHtml(name)}" class="${escapeHtml(className)}" aria-hidden="true"></i>`;
}

let iconsRetryArmed = false;
export function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
    return;
  }
  // Lucide CDN blocked/slow: retry once on load. Icon-only controls keep
  // their aria-labels, so the UI stays usable without the icon font/script.
  if (!iconsRetryArmed) {
    iconsRetryArmed = true;
    window.addEventListener("load", () => window.lucide?.createIcons(), { once: true });
  }
}

/**
 * Focus preservation across innerHTML re-renders: capture a stable key for
 * the focused control inside `root`, then restore focus to its replacement.
 */
export function focusKeyOf(el) {
  if (!el || el === document.body) return null;
  if (el.dataset?.focusKey) return `[data-focus-key="${CSS.escape(el.dataset.focusKey)}"]`;
  if (el.id) return `#${CSS.escape(el.id)}`;
  const d = el.dataset ?? {};
  if (d.action) return `[data-action="${CSS.escape(d.action)}"]`;
  if (d.act) return `[data-act="${CSS.escape(d.act)}"]${d.id ? `[data-id="${CSS.escape(d.id)}"]` : ""}`;
  if (d.filter) return `[data-filter="${CSS.escape(d.filter)}"][data-value="${CSS.escape(d.value ?? "")}"]`;
  if (d.sort) return `[data-sort="${CSS.escape(d.sort)}"]`;
  if (d.page) return `[data-page="${CSS.escape(d.page)}"]`;
  if (d.open) return `[data-open="${CSS.escape(d.open)}"]`;
  if (d.theme) return `[data-theme="${CSS.escape(d.theme)}"]`;
  if (d.notify) return `[data-notify="${CSS.escape(d.notify)}"]`;
  if (d.tab) return `[data-tab="${CSS.escape(d.tab)}"]`;
  if (el.hasAttribute?.("data-search")) return "[data-search]";
  if (el.hasAttribute?.("data-page-size")) return "[data-page-size]";
  if (el.hasAttribute?.("data-back")) return "[data-back]";
  const href = el.getAttribute?.("href");
  if (href) return `a[href="${CSS.escape(href)}"]`;
  return null;
}

export function captureFocus(root) {
  const el = document.activeElement;
  if (!el || !root.contains(el)) return null;
  const key = focusKeyOf(el);
  if (!key) return null;
  const sel =
    typeof el.selectionStart === "number" ? [el.selectionStart, el.selectionEnd] : null;
  return { key, sel };
}

export function restoreFocus(root, captured) {
  if (!captured) return false;
  const candidates = [...root.querySelectorAll(captured.key)].filter(
    (el) => !el.disabled && el.offsetParent !== null,
  );
  const el = candidates[0] ?? root.querySelector(captured.key);
  if (!el || el.disabled) return false;
  el.focus({ preventScroll: true });
  if (captured.sel && typeof el.setSelectionRange === "function") {
    try {
      el.setSelectionRange(captured.sel[0], captured.sel[1]);
    } catch {
      // input type does not support selection
    }
  }
  return true;
}

export function emptyState({ iconName, title, description }) {
  return `
    <div class="flex flex-col items-center px-6 py-16 text-center">
      <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-white/5">
        ${icon(iconName, "h-7 w-7 text-gray-500 dark:text-gray-500")}
      </div>
      <h2 class="mt-4 text-base font-semibold text-gray-900 dark:text-white">${escapeHtml(title)}</h2>
      <p class="mt-2 max-w-sm text-sm leading-relaxed text-gray-500 dark:text-gray-400">
        ${escapeHtml(description)}
      </p>
    </div>
  `;
}


/** Page title with breadcrumbs (Dashboard › Section › Page) and optional action buttons. */
export function pageHeader(title, actions = "", section = "") {
  const sep = `<li aria-hidden="true" class="flex items-center">${icon("chevron-right", "h-3.5 w-3.5 opacity-60")}</li>`;
  const crumb = (label) => `${sep}<li>${escapeHtml(label)}</li>`;
  return `
    <div class="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div class="min-w-0 flex-1">
        <nav aria-label="Breadcrumb" class="mb-1.5">
          <ol class="flex flex-wrap items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
            <li><a href="${withBase("/admin")}" class="rounded hover:text-gray-900 dark:hover:text-white">Dashboard</a></li>
            ${section && section !== "Overview" && section !== title ? crumb(section) : ""}
            ${sep}
            <li aria-current="page" class="text-gray-700 dark:text-gray-200">${escapeHtml(title)}</li>
          </ol>
        </nav>
        <h1 class="truncate text-xl font-semibold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
          ${escapeHtml(title)}
        </h1>
      </div>
      ${actions ? `<div class="flex shrink-0 flex-wrap items-center gap-2">${actions}</div>` : ""}
    </div>
  `;
}

export function sectionHeader({ title, href, linkLabel = "View all", trailing = "" }) {
  const hasTrailing = Boolean(trailing);
  return `
    <div class="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-2 sm:px-5 dark:border-gray-800">
      <h2 class="text-[13px] font-semibold text-gray-900 dark:text-white">${escapeHtml(title)}</h2>
      ${hasTrailing ? trailing : ""}
      ${
        href && !hasTrailing
          ? `<a href="${escapeHtml(href)}" class="text-xs font-medium text-gray-500 transition hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">${escapeHtml(linkLabel)}</a>`
          : ""
      }
    </div>
  `;
}

/** Nav section ("Work", "Finance"…) for a page title, used by breadcrumbs. */
export function navSectionFor(title) {
  return adminNavItems.find((item) => item.name === title)?.section ?? "";
}
