/** ZenPanel HTML config - branding + navigation (matches Next.js admin.config) */

/**
 * Deployment base path. The HTML template uses root-absolute asset and
 * route paths, so it must be served from the domain root (see README);
 * BASE_PATH therefore stays "". The Astro template supports subpaths.
 */
export const BASE_PATH = "";

/** Prefix an app-absolute path ("/admin/users") with the deployment base. */
export function withBase(path) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  return `${BASE_PATH}${path}`;
}
export const adminConfig = {
  brand: {
    name: "ZenPanel",
    tagline: "Control panel",
    letter: "Z",
    siteUrl: "/",
    loginDescription:
      "Professional control panel for your platform - monitor users, review activity, and manage everything securely.",
    loginFeatures: [
      "Portal analytics overview",
      "Secure admin-only access",
      "Works on desktop and mobile",
    ],
  },
};

/** Admin routes - extensionless for `serve` cleanUrls (/admin/login → admin/login.html). */
const navItems = [
  { name: "Dashboard", section: "Overview", href: "/admin", icon: "layout-dashboard" },
  {
    name: "Projects", section: "Work",
    href: "/admin/projects",
    icon: "folder-kanban",
    description: "Portfolio projects and case studies",
  },
  {
    name: "Services", section: "Work",
    href: "/admin/services",
    icon: "briefcase",
    description: "Service offerings and pricing",
  },
  {
    name: "Service orders", section: "Work",
    href: "/admin/service-orders",
    icon: "shopping-cart",
    description: "Customer service purchases",
  },
  {
    name: "Transactions", section: "Finance",
    href: "/admin/transactions",
    icon: "receipt",
    description: "Wallet and ledger activity",
  },
  {
    name: "Payments", section: "Finance",
    href: "/admin/payments",
    icon: "credit-card",
    description: "Deposits and payment providers",
  },
  { name: "Blog", section: "Content", href: "/admin/blog", icon: "newspaper" },
  { name: "Products", section: "Content", href: "/admin/products", icon: "package" },
  { name: "Categories", section: "Content", href: "/admin/categories", icon: "folder-tree" },
  { name: "Messages", section: "Inbox", href: "/admin/messages", icon: "message-circle" },
  { name: "Newsletter", section: "Inbox", href: "/admin/newsletter", icon: "mail" },
  { name: "Users", section: "Account", href: "/admin/users", icon: "users" },
  { name: "Settings", section: "Account", href: "/admin/settings", icon: "settings" },
];

/** Sidebar / palette navigation, base-prefixed for subpath deployments. */
export const adminNavItems = navItems.map((item) => ({ ...item, href: withBase(item.href) }));

export const DEMO_USERNAME = "admin";
export const DEMO_PASSWORD = "admin";

/** Shown on Settings → Branding. */
export const CONFIG_FILE = "src/js/config.js";
export const STYLES_FILE = "src/css/input.css";
