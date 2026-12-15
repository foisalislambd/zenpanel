import { adminConfig, adminNavItems, withBase } from "./config.js";
import { requireAuth, logout, getAdmin } from "./auth.js";
import { initTheme, toggleTheme, getTheme } from "./theme.js";
import { captureFocus, escapeHtml, icon, refreshIcons, restoreFocus } from "./utils.js";
import { activateMenu } from "./lib/dialog.js";
import { isMacPlatform } from "./lib/command-palette.js";
import { setDocumentTitle } from "./lib/preferences.js";
import { toggleCommandPalette } from "./palette.js";

const SIDEBAR_KEY = "zenpanel-sidebar";
const CHAT_KEY = "zenpanel-chat-open";
const CHAT_HISTORY_KEY = "zenpanel-chat-history";

function isDesktop() {
  return window.matchMedia("(min-width: 1024px)").matches;
}

function normalizePath(pathname) {
  return pathname.replace(/\/+$/, "") || "/";
}

function isActive(href) {
  const path = normalizePath(window.location.pathname);
  if (href === withBase("/admin")) {
    return path === href || path === `${href}/index.html`;
  }
  return path === href || path === `${href}.html` || path.startsWith(`${href}/`);
}

function groupNavItems(items) {
  const groups = [];
  for (const item of items) {
    const section = item.section || "Menu";
    const last = groups[groups.length - 1];
    if (last?.section === section) last.items.push(item);
    else groups.push({ section, items: [item] });
  }
  return groups;
}

/**
 * @param {{ title?: string, fullBleed?: boolean }} options
 */
export function mountAdminLayout(options = {}) {
  const { title = "Admin", fullBleed = false } = options;
  initTheme();
  setDocumentTitle(title);
  const admin = requireAuth();
  if (!admin) return null;

  const layoutRoot = document.getElementById("layout-root");
  const pageContent = document.getElementById("page-content");
  if (!layoutRoot || !pageContent) return null;

  let expanded = true;
  try {
    expanded = localStorage.getItem(SIDEBAR_KEY) !== "0";
  } catch {
    // ignore
  }
  let mobileOpen = false;
  let chatOpen = false;
  try {
    chatOpen = localStorage.getItem(CHAT_KEY) === "1";
  } catch {
    // ignore
  }
  let userMenuOpen = false;
  let mounted = false;
  let pendingFocus = null;
  let chatDraft = "";
  let chatTimer = null;
  let chatMessages = loadChatHistory();

  function loadChatHistory() {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(CHAT_HISTORY_KEY) ?? "null");
      if (
        Array.isArray(parsed) &&
        parsed.every((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
      ) {
        return parsed.slice(-50);
      }
    } catch {
      // fall through to the greeting
    }
    return [
      {
        role: "assistant",
        text: `Hi — I'm the ${title} preview assistant. Ask me anything about this page; replies are simulated until you connect a chat API.`,
      },
    ];
  }

  function saveChatHistory() {
    try {
      sessionStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(chatMessages.slice(-50)));
    } catch {
      // ignore
    }
  }

  function sidebarWidth() {
    if (!isDesktop()) return 0;
    return expanded ? 260 : 80;
  }

  let releaseMenu = null;

  function closeUserMenu(restoreFocus = false) {
    releaseMenu?.();
    releaseMenu = null;
    userMenuOpen = false;
    const menu = layoutRoot.querySelector("[data-user-menu]");
    if (menu) menu.hidden = true;
    const trigger = layoutRoot.querySelector("[data-action='toggle-user-menu']");
    if (trigger) trigger.setAttribute("aria-expanded", "false");
    const chevron = layoutRoot.querySelector("[data-user-chevron]");
    if (chevron) chevron.classList.remove("rotate-180");
    if (restoreFocus) trigger?.focus();
  }

  function onAction(action) {
    if (action === "toggle-theme") {
      toggleTheme();
      paintChrome();
      return;
    }
    if (action === "toggle-sidebar") {
      expanded = !expanded;
      try {
        localStorage.setItem(SIDEBAR_KEY, expanded ? "1" : "0");
      } catch {
        // ignore
      }
      paintChrome();
      return;
    }
    if (action === "open-mobile") {
      mobileOpen = true;
      pendingFocus = "[data-focus-key='drawer-close']";
      paintChrome();
      return;
    }
    if (action === "close-mobile") {
      mobileOpen = false;
      pendingFocus = "[data-focus-key='menu-toggle']";
      paintChrome();
      return;
    }
    if (action === "toggle-chat") {
      chatOpen = !chatOpen;
      try {
        localStorage.setItem(CHAT_KEY, chatOpen ? "1" : "0");
      } catch {
        // ignore
      }
      pendingFocus = chatOpen ? "[data-chat-input]" : "[data-focus-key='chat-toggle']";
      paintChrome();
      return;
    }
    if (action === "open-palette") {
      toggleCommandPalette({ onThemeChange: paintChrome });
      return;
    }
    if (action === "skip-to-main") {
      layoutRoot.querySelector("#admin-main")?.focus();
      return;
    }
    if (action === "toggle-user-menu") {
      if (userMenuOpen) {
        closeUserMenu(true);
        return;
      }
      userMenuOpen = true;
      const menu = layoutRoot.querySelector("[data-user-menu]");
      if (menu) menu.hidden = !userMenuOpen;
      const trigger = layoutRoot.querySelector("[data-action='toggle-user-menu']");
      if (trigger) trigger.setAttribute("aria-expanded", String(userMenuOpen));
      const chevron = layoutRoot.querySelector("[data-user-chevron]");
      if (chevron) chevron.classList.toggle("rotate-180", userMenuOpen);
      if (menu) releaseMenu = activateMenu(menu, (restore) => closeUserMenu(restore));
      return;
    }
    if (action === "logout") {
      logout();
      window.location.replace(withBase("/admin/login"));
    }
  }

  function bindActions(scope) {
    scope.querySelectorAll("[data-close-mobile]").forEach((el) => {
      el.addEventListener("click", () => {
        if (mobileOpen) onAction("close-mobile");
      });
    });
    scope.querySelectorAll("[data-action]").forEach((el) => {
      if (el.dataset.bound === "1") return;
      el.dataset.bound = "1";
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (el.tagName === "A") e.preventDefault();
        onAction(el.getAttribute("data-action"));
      });
    });
  }

  function paintSidebar() {
    const showLabels = !isDesktop() || expanded || mobileOpen;
    const { brand } = adminConfig;
    const sidebar = layoutRoot.querySelector("[data-sidebar]");
    if (!sidebar) return;

    sidebar.style.width = isDesktop()
      ? `${expanded ? 260 : 80}px`
      : `${Math.min(320, 260)}px`;
    sidebar.classList.toggle("translate-x-0", mobileOpen || isDesktop());
    sidebar.classList.toggle("-translate-x-full", !(mobileOpen || isDesktop()));
    sidebar.setAttribute("aria-hidden", mobileOpen || isDesktop() ? "false" : "true");
    if (!(mobileOpen || isDesktop())) {
      sidebar.setAttribute("inert", "");
    } else {
      sidebar.removeAttribute("inert");
    }

    sidebar.innerHTML = `
      <div class="admin-topbar flex items-center gap-2 px-3">
        <a
          href="${withBase("/admin")}"
          aria-label="${escapeHtml(brand.name)} dashboard"
          class="flex min-w-0 flex-1 items-center gap-2 ${!showLabels ? "justify-center" : ""}"
        >
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
            ${escapeHtml(brand.letter)}
          </span>
          ${
            showLabels
              ? `<div class="min-w-0">
                  <p class="truncate text-sm font-semibold text-gray-900 dark:text-white">${escapeHtml(brand.name)}</p>
                </div>`
              : ""
          }
        </a>
        ${
          !isDesktop()
            ? `<button type="button" data-action="close-mobile" data-focus-key="drawer-close" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Close menu">${icon("x", "h-5 w-5")}</button>`
            : ""
        }
      </div>

      <nav class="no-scrollbar flex flex-1 flex-col gap-3 overflow-y-auto px-2.5 py-3">
        ${groupNavItems(adminNavItems)
          .map((group, index) => {
            const heading = showLabels
              ? `<p class="px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">${escapeHtml(group.section)}</p>`
              : index > 0
                ? `<div class="mx-2 my-1 h-px bg-gray-200 dark:bg-gray-800" aria-hidden="true"></div>`
                : "";
            const links = group.items
              .map((item) => {
                const active = isActive(item.href);
                return `
              <a
                href="${escapeHtml(item.href)}"
                ${!showLabels ? `aria-label="${escapeHtml(item.name)}"` : ""}
                title="${!showLabels ? escapeHtml(item.name) : ""}"
                aria-current="${active ? "page" : "false"}"
                class="group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
                  active
                    ? "bg-brand-500 text-white"
                    : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/8"
                } ${!showLabels ? "justify-center px-0" : ""}"
              >
                ${icon(
                  item.icon,
                  `h-[18px] w-[18px] shrink-0 ${
                    active
                      ? "text-white"
                      : "text-gray-500 group-hover:text-gray-700 dark:text-gray-400"
                  }`,
                )}
                ${showLabels ? `<span class="truncate">${escapeHtml(item.name)}</span>` : ""}
              </a>
            `;
              })
              .join("");
            return `<div class="flex flex-col gap-1">${heading}${links}</div>`;
          })
          .join("")}
      </nav>

      <div class="shrink-0 space-y-1 border-t border-gray-200 p-3 dark:border-gray-800">
        <a
          href="${escapeHtml(withBase(brand.siteUrl))}"
          target="_blank"
          rel="noreferrer"
          data-close-mobile
          class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/8 ${!showLabels ? "justify-center" : ""}"
          title="${!showLabels ? "View site" : ""}"
          ${!showLabels ? 'aria-label="View site (opens in a new tab)"' : ""}
        >
          ${icon("external-link", "h-5 w-5 shrink-0")}
          ${showLabels ? "<span>View site</span>" : ""}
        </a>
        ${
          isDesktop()
            ? `<button
                type="button"
                data-action="toggle-sidebar"
                class="mt-2 flex w-full items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 ${!showLabels ? "justify-center" : ""}"
                aria-label="${expanded ? "Collapse sidebar" : "Expand sidebar"}"
                aria-expanded="${expanded}"
                title="${expanded ? "" : "Expand sidebar"}"
              >
                ${
                  expanded
                    ? `${icon("chevron-left", "h-5 w-5 shrink-0")}<span>Collapse</span>`
                    : icon("chevron-right", "h-5 w-5 shrink-0")
                }
              </button>`
            : ""
        }
      </div>
    `;
  }

  function paintHeader() {
    const { brand } = adminConfig;
    const header = layoutRoot.querySelector("[data-header]");
    if (!header) return;

    const dark = getTheme() === "dark";
    const current = getAdmin() ?? admin;
    const initial = (current.username || "A").charAt(0).toUpperCase();

    header.innerHTML = `
      <div class="flex h-full items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <button
          type="button"
          data-action="${mobileOpen && !isDesktop() ? "close-mobile" : "open-mobile"}"
          data-focus-key="menu-toggle"
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5 lg:hidden"
          aria-label="${!isDesktop() && mobileOpen ? "Close menu" : "Open menu"}"
          aria-expanded="${!isDesktop() ? String(mobileOpen) : "false"}"
        >
          ${icon(!isDesktop() && mobileOpen ? "x" : "menu", "h-5 w-5")}
        </button>

        <a href="${withBase("/admin")}" class="flex min-w-0 items-center gap-2 lg:hidden" aria-label="${escapeHtml(brand.name)} dashboard">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
            ${escapeHtml(brand.letter)}
          </span>
          <span class="hidden truncate text-base font-semibold text-gray-900 min-[400px]:block dark:text-white">
            ${escapeHtml(brand.name)}
          </span>
        </a>

        <div class="hidden flex-1 lg:block lg:max-w-lg">
          <button
            type="button"
            data-action="open-palette"
            data-focus-key="palette-desktop"
            class="flex h-10 w-full items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 pr-2 pl-3 text-left text-sm text-gray-500 transition hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 dark:border-gray-800 dark:bg-white/5 dark:text-gray-400 dark:hover:bg-white/10"
            aria-label="Search pages and actions"
            aria-keyshortcuts="${isMacPlatform ? "Meta+K" : "Control+K"}"
          >
            ${icon("search", "h-4 w-4 shrink-0 text-gray-500")}
            <span class="flex-1 truncate">Search pages and actions…</span>
            <kbd class="rounded-md border border-gray-200 bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">${isMacPlatform ? "⌘" : "Ctrl"} K</kbd>
          </button>
        </div>

        <div class="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            data-action="open-palette"
            data-focus-key="palette-mobile"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5 lg:hidden"
            aria-label="Search pages and actions"
          >
            ${icon("search", "h-5 w-5")}
          </button>
          <button
            type="button"
            data-action="toggle-chat"
            data-focus-key="chat-toggle"
            class="flex h-10 shrink-0 items-center gap-2 rounded-lg border px-2.5 sm:px-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 ${
              chatOpen
                ? "border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300"
                : "border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5"
            }"
            aria-label="Toggle AI assistant"
            aria-expanded="${chatOpen}"
          >
            ${icon("sparkles", "h-4 w-4")}
            <span class="hidden sm:inline">AI</span>
          </button>

          <button
            type="button"
            data-action="toggle-theme"
            data-focus-key="theme-toggle"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5"
            aria-label="${dark ? "Switch to light mode" : "Switch to dark mode"}"
          >
            ${icon(dark ? "sun" : "moon", "h-5 w-5")}
          </button>

          <div class="relative" data-user-menu-root>
            <button
              type="button"
              data-action="toggle-user-menu"
              data-focus-key="user-menu"
              class="flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-white pr-2 pl-1.5 text-sm font-medium transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-white/5"
              aria-expanded="${userMenuOpen}"
              aria-haspopup="menu"
              aria-controls="zp-account-menu"
              aria-label="Account menu for ${escapeHtml(current.username ?? "admin")}"
            >
              <span class="flex h-7 w-7 items-center justify-center rounded-md bg-brand-500 text-xs font-semibold text-white">
                ${escapeHtml(initial)}
              </span>
              <span class="hidden min-w-0 text-left md:block">
                <span class="block truncate text-sm font-medium text-gray-900 dark:text-white">
                  ${escapeHtml(current.username ?? "admin")}
                </span>
              </span>
              ${icon("chevron-down", `hidden h-4 w-4 shrink-0 text-gray-500 transition md:block ${userMenuOpen ? "rotate-180" : ""}`)}
            </button>

            <div
              id="zp-account-menu"
              aria-label="Account"
              data-user-menu
              role="menu"
              class="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-800 dark:bg-gray-900"
              ${userMenuOpen ? "" : "hidden"}
            >
              <div class="border-b border-gray-100 px-4 py-3 md:hidden dark:border-gray-800">
                <p class="truncate text-sm font-medium text-gray-900 dark:text-white">${escapeHtml(current.username ?? "")}</p>
              </div>
              <a
                href="${withBase("/admin/settings")}"
                role="menuitem"
                tabindex="-1"
                class="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none dark:text-gray-300 dark:hover:bg-white/5"
              >
                ${icon("settings", "h-4 w-4")}
                Account settings
              </a>
              <a
                href="${withBase("/admin/settings?tab=preferences")}"
                role="menuitem"
                tabindex="-1"
                class="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none dark:text-gray-300 dark:hover:bg-white/5"
              >
                ${icon("sliders-horizontal", "h-4 w-4")}
                Preferences
              </a>
              <div class="my-1 h-px bg-gray-100 dark:bg-gray-800" role="separator"></div>
              <button
                type="button"
                role="menuitem"
                tabindex="-1"
                data-action="logout"
                class="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-error-500 hover:bg-error-50 focus-visible:bg-error-50 focus-visible:outline-none dark:hover:bg-error-500/10"
              >
                ${icon("log-out", "h-4 w-4")}
                Sign out
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Fix chevron data attribute for rotate tracking
    const chevronEl = header.querySelector('[data-lucide="chevron-down"]');
    if (chevronEl) chevronEl.setAttribute("data-user-chevron", "");
  }

  function chatPanelHtml() {
    const suggestions = ["Summarize this page", "What needs attention?", "Draft a follow-up"];
    return `
      <div class="admin-chat-panel flex h-full w-full max-w-md flex-col border-l border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900" role="complementary" aria-label="AI assistant">
        <div class="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-gray-200 px-4 dark:border-gray-800">
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-gray-900 dark:text-white">AI assistant</p>
            <p class="truncate text-xs text-gray-500 dark:text-gray-400">Preview · ${escapeHtml(title)} page · simulated replies</p>
          </div>
          <button type="button" data-chat-close class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Close AI assistant">
            ${icon("x", "h-5 w-5")}
          </button>
        </div>
        <div class="admin-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" role="log" aria-live="polite" aria-label="Chat messages" data-chat-log>
          ${chatMessages
            .map(
              (m) => `
            <div class="flex ${m.role === "user" ? "justify-end" : "justify-start"}">
              <div class="max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === "user"
                  ? "rounded-br-md bg-brand-500 text-white"
                  : "rounded-bl-md bg-gray-100 text-gray-900 dark:bg-white/10 dark:text-white"
              }" ${m.streaming ? "data-chat-stream" : ""}>${escapeHtml(m.text)}</div>
            </div>`,
            )
            .join("")}
        </div>
        <div class="shrink-0 border-t border-gray-200 p-3 dark:border-gray-800">
          <div class="mb-2 flex flex-wrap gap-1.5">
            ${suggestions
              .map(
                (q) =>
                  `<button type="button" data-chat-suggest="${escapeHtml(q)}" class="min-h-9 rounded-full border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5">${escapeHtml(q)}</button>`,
              )
              .join("")}
          </div>
          <form data-chat-form>
            <div class="flex items-end gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1.5 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-500/15 dark:border-gray-700 dark:bg-gray-900">
              <label for="zp-chat-input" class="sr-only">Message the AI assistant about ${escapeHtml(title)}</label>
              <textarea id="zp-chat-input" data-chat-input rows="1" placeholder="Ask about ${escapeHtml(title)}…"
                class="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-base text-gray-900 placeholder:text-gray-500 focus:outline-none sm:text-sm dark:text-white"></textarea>
              <button type="submit" data-chat-send disabled aria-label="Send message"
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40">
                ${icon("send-horizontal", "h-4 w-4")}
              </button>
            </div>
            <p class="mt-1.5 px-1 text-[11px] text-gray-500 dark:text-gray-400">Enter to send · Shift + Enter for a new line · Preview only, connect your API for live answers</p>
          </form>
        </div>
      </div>
    `;
  }

  function bindChat(scope) {
    if (!scope) return;
    const log = scope.querySelector("[data-chat-log]");
    if (log) log.scrollTop = log.scrollHeight;
    const input = scope.querySelector("[data-chat-input]");
    const send = scope.querySelector("[data-chat-send]");
    const grow = () => {
      if (!input) return;
      input.style.height = "auto";
      input.style.height = `${Math.min(input.scrollHeight, 128)}px`;
    };
    if (input) {
      input.value = chatDraft;
      if (send) send.disabled = !chatDraft.trim();
      grow();
      input.addEventListener("input", () => {
        chatDraft = input.value;
        if (send) send.disabled = !input.value.trim();
        grow();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          scope.querySelector("[data-chat-form]")?.requestSubmit();
        }
      });
    }
    scope.querySelector("[data-chat-close]")?.addEventListener("click", () => onAction("toggle-chat"));
    scope.querySelectorAll("[data-chat-suggest]").forEach((btn) =>
      btn.addEventListener("click", () => sendChat(btn.dataset.chatSuggest)),
    );
    scope.querySelector("[data-chat-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input?.value.trim();
      if (text) sendChat(text);
    });
  }

  function sendChat(text) {
    const question = text.trim();
    if (!question) return;
    chatDraft = "";
    chatMessages.push({ role: "user", text: question });
    const reply =
      `Preview reply for the ${title} page — I can't reach a live model yet, so this answer is simulated.\n\n` +
      `You asked: “${question}”\n\n` +
      `Connect your chat API (see the template README) and this panel will answer with real ${title.toLowerCase()} data. ` +
      `Meanwhile, everything you type here stays in this browser tab.`;
    const assistant = { role: "assistant", text: "", streaming: true };
    chatMessages.push(assistant);
    saveChatHistory();
    paintChat();
    refreshIcons();
    layoutRoot.querySelector("[data-chat-input]")?.focus({ preventScroll: true });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => {
      assistant.text = reply;
      delete assistant.streaming;
      saveChatHistory();
      paintChat();
      refreshIcons();
      layoutRoot.querySelector("[data-chat-input]")?.focus({ preventScroll: true });
    };
    if (reduced) {
      finish();
      return;
    }
    clearInterval(chatTimer);
    let shown = 0;
    chatTimer = setInterval(() => {
      shown = Math.min(reply.length, shown + 14);
      assistant.text = reply.slice(0, shown);
      const node = layoutRoot.querySelector("[data-chat-stream]");
      if (node) {
        node.textContent = assistant.text;
        const log = layoutRoot.querySelector("[data-chat-log]");
        if (log) log.scrollTop = log.scrollHeight;
      }
      if (shown >= reply.length) {
        clearInterval(chatTimer);
        finish();
      }
    }, 24);
  }

  function paintChat() {
    const chat = layoutRoot.querySelector("[data-chat-panel]");
    const chatOverlay = layoutRoot.querySelector("[data-chat-overlay]");
    if (!chat) return;

    const pushLayout = chatOpen && isDesktop() && !fullBleed;
    const overlay = fullBleed || !isDesktop();
    const html = chatOpen ? chatPanelHtml() : "";

    if (pushLayout) {
      chat.classList.remove("hidden");
      chat.classList.add("flex", "w-full", "max-w-md", "shrink-0");
      chat.innerHTML = html;
      if (chatOverlay) chatOverlay.classList.add("hidden");
      bindChat(chat);
    } else if (chatOpen && overlay && chatOverlay) {
      chat.classList.add("hidden");
      chat.innerHTML = "";
      chatOverlay.classList.remove("hidden");
      const inner = chatOverlay.querySelector("[data-chat-inner]");
      if (inner) {
        inner.innerHTML = html;
        bindChat(inner);
      }
    } else {
      chat.classList.add("hidden");
      chat.classList.remove("flex");
      chat.innerHTML = "";
      if (chatOverlay) chatOverlay.classList.add("hidden");
    }
  }

  function paintChrome() {
    const spacer = layoutRoot.querySelector("[data-spacer]");
    const backdrop = layoutRoot.querySelector("[data-backdrop]");
    const captured = pendingFocus ? null : captureFocus(layoutRoot);

    if (spacer) spacer.style.width = `${sidebarWidth()}px`;

    paintSidebar();
    paintHeader();
    paintChat();

    if (backdrop) {
      const show = mobileOpen && !isDesktop();
      backdrop.classList.toggle("hidden", !show);
    }

    bindActions(layoutRoot);
    refreshIcons();

    if (pendingFocus) {
      layoutRoot.querySelector(pendingFocus)?.focus({ preventScroll: true });
      pendingFocus = null;
    } else {
      restoreFocus(layoutRoot, captured);
    }
  }

  if (!mounted) {
    layoutRoot.innerHTML = `
      <a href="#admin-main" data-action="skip-to-main" class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-lg focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white">Skip to main content</a>
      <div class="admin-shell admin-main flex h-dvh w-full overflow-hidden">
        <div class="hidden shrink-0 transition-[width] duration-300 ease-in-out lg:block" data-spacer aria-hidden="true"></div>

        <aside
          data-sidebar
          class="fixed top-0 left-0 z-50 flex h-dvh flex-col border-r border-gray-200 bg-white transition-[width,transform] duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 -translate-x-full lg:translate-x-0"
          aria-label="Admin navigation"
        ></aside>

        <button
          type="button"
          data-backdrop
          data-action="close-mobile"
          tabindex="-1"
          class="fixed inset-0 z-40 bg-gray-900/60 backdrop-blur-[2px] lg:hidden hidden"
          aria-label="Close navigation"
        ></button>

        <div class="flex min-h-0 min-w-0 flex-1 overflow-hidden">
          <div class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <header
              data-header
              class="admin-topbar sticky top-0 z-30 w-full bg-white dark:bg-gray-900"
            ></header>
            <main
              id="admin-main"
              tabindex="-1"
              data-main
              class="admin-scrollbar min-h-0 flex-1 focus:outline-none ${fullBleed ? "overflow-hidden" : "overflow-y-auto overflow-x-hidden"}"
            >
              <div class="${fullBleed ? "flex h-full min-h-0 flex-col px-0" : "mx-auto w-full max-w-[1600px] px-3 py-4 sm:px-4 sm:py-5"}">
                <div class="${fullBleed ? "min-h-0 flex-1 w-full" : "w-full"}" data-main-slot></div>
              </div>
            </main>
          </div>
          <div data-chat-panel class="hidden"></div>
        </div>

        <div data-chat-overlay class="fixed inset-0 z-[60] hidden">
          <button type="button" data-action="toggle-chat" class="absolute inset-0 bg-gray-900/40" aria-label="Close AI assistant"></button>
          <div data-chat-inner class="absolute inset-y-0 right-0 flex w-full max-w-md"></div>
        </div>
      </div>
    `;

    const slot = layoutRoot.querySelector("[data-main-slot]");
    pageContent.hidden = false;
    pageContent.classList.remove("hidden");
    if (fullBleed) {
      pageContent.classList.add("flex", "h-full", "min-h-0", "flex-col");
    }
    slot.appendChild(pageContent);
    mounted = true;

    document.addEventListener("mousedown", (e) => {
      const root = layoutRoot.querySelector("[data-user-menu-root]");
      if (userMenuOpen && root && !root.contains(e.target)) {
        closeUserMenu();
      }
    });

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleCommandPalette({ onThemeChange: paintChrome });
        return;
      }
      if (e.key === "Escape") {
        if (mobileOpen && !isDesktop()) {
          onAction("close-mobile");
        } else if (
          chatOpen &&
          (layoutRoot.querySelector("[data-chat-panel]")?.contains(document.activeElement) ||
            layoutRoot.querySelector("[data-chat-overlay]")?.contains(document.activeElement))
        ) {
          onAction("toggle-chat");
        }
        return;
      }
      if (e.key === "Tab" && mobileOpen && !isDesktop()) {
        const sidebar = layoutRoot.querySelector("[data-sidebar]");
        const nodes = [...(sidebar?.querySelectorAll("a[href], button:not([disabled])") ?? [])].filter(
          (n) => n.offsetParent !== null,
        );
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        } else if (!sidebar.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  paintChrome();

  window.matchMedia("(min-width: 1024px)").addEventListener("change", () => {
    mobileOpen = false;
    paintChrome();
  });

  // Restore chat/sidebar state cleanly after bfcache navigation.
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) paintChrome();
  });

  return { admin: getAdmin(), refresh: paintChrome };
}
