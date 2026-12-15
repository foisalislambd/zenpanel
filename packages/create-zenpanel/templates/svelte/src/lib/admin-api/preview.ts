import { delay } from "@/lib/delay";
import { adminBlogPosts, adminCategories, adminNewsletter, adminProducts, adminProjects, adminServiceOrders, adminServices } from "@/lib/admin-data/resources";
import { adminConversations } from "@/lib/admin-data/messages";
import type {
  ActivityItem,
  ChartDataPoint,
  DashboardStats,
  PortalUserRow,
  PublicAdmin,
  RecentOrder,
} from "./types";

const ADMIN_ACCOUNT_CREATED_AT = "2024-01-15T10:00:00.000Z";

function daysAgo(days: number, hour = 12) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

/**
 * Dashboard preview sample data.
 * Headline totals are sample business metrics (provider counts sum to
 * totalUsers); revenue/orders are derived from the chart series below.
 */
/**
 * Revenue/orders totals derived from the same dated sample series the
 * chart renders (known last 7 days + deterministic seed before that), so
 * the stat cards always match the 7D/30D chart summaries.
 */
function samplePoint(ago: number) {
  const knownRevenue = [4200, 5800, 3900, 7200, 6100, 8400, 7650];
  const knownOrders = [4, 6, 3, 8, 5, 9, 7];
  if (ago < knownRevenue.length) {
    const i = knownRevenue.length - 1 - ago;
    return { revenue: knownRevenue[i], orders: knownOrders[i] };
  }
  const date = new Date();
  date.setDate(date.getDate() - ago);
  const seed = (date.getDate() * 17 + date.getMonth() * 13) % 97;
  return { revenue: 3200 + ((seed * 61) % 5400), orders: 2 + (seed % 8) };
}
function sampleSum(fromAgo: number, toAgo: number, key: "revenue" | "orders") {
  let total = 0;
  for (let ago = fromAgo; ago < toAgo; ago++) total += samplePoint(ago)[key];
  return total;
}
function sampleChange(current: number, previous: number) {
  if (previous <= 0) return 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

const demoStats: DashboardStats = {
  totalUsers: 2847,
  usersByProvider: { email: 1420, google: 890, apple: 312, discord: 225 },
  newUsersLast7Days: 186,
  totalAdmins: 4,
  totalRevenue: sampleSum(0, 30, "revenue"),
  revenueChangePercent: sampleChange(sampleSum(0, 30, "revenue"), sampleSum(30, 60, "revenue")),
  newOrdersLast7Days: sampleSum(0, 7, "orders"),
  ordersChangePercent: sampleChange(sampleSum(0, 7, "orders"), sampleSum(7, 14, "orders")),
  unreadMessages: adminConversations.filter((c) => c.unread > 0).length,
  totalProjects: adminProjects.length,
  newsletterSubscribers: adminNewsletter.filter((s) => s.status === "published").length,
  publishedPosts: adminBlogPosts.filter((p) => p.status === "published").length,
  totalServices: adminServices.length,
  totalProducts: adminProducts.length,
  totalCategories: adminCategories.length,
  totalServiceOrders: adminServiceOrders.length,
};

const demoUsers: PortalUserRow[] = [
  {
    id: "u-1",
    name: "Sarah Mitchell",
    email: "sarah.m@example.com",
    authProvider: "google",
    createdAt: daysAgo(0, 9),
    country: "United States",
    phone: "+1 415 555 0182",
    status: "active",
    emailVerified: true,
    lastIp: "192.0.2.14",
  },
  {
    id: "u-2",
    name: "James Chen",
    email: "james.chen@example.com",
    authProvider: "email",
    createdAt: daysAgo(1, 14),
    country: "Singapore",
    phone: "+1 415 555 0143",
    status: "active",
    emailVerified: false,
    lastIp: "198.51.100.23",
  },
  {
    id: "u-3",
    name: "Emma Rodriguez",
    email: "emma.r@example.com",
    authProvider: "discord",
    createdAt: daysAgo(2, 11),
    country: "Spain",
    phone: null,
    status: "active",
    emailVerified: true,
    lastIp: "203.0.113.8",
  },
  {
    id: "u-4",
    name: "Michael O'Brien",
    email: "michael.ob@example.com",
    authProvider: "apple",
    createdAt: daysAgo(3, 16),
    country: "Ireland",
    phone: "+1 415 555 0176",
    status: "banned",
    emailVerified: true,
    lastIp: "192.0.2.77",
  },
  {
    id: "u-5",
    name: "Priya Sharma",
    email: "priya.s@example.com",
    authProvider: "email",
    createdAt: daysAgo(4, 10),
    country: "India",
    phone: "+1 415 555 0129",
    status: "active",
    emailVerified: true,
    lastIp: "198.51.100.91",
  },
  {
    id: "u-6",
    name: "Alex Morgan",
    email: "alex.morgan@example.com",
    authProvider: "email",
    createdAt: daysAgo(5, 10),
    country: null,
    phone: null,
    status: "active",
    emailVerified: false,
    lastIp: "203.0.113.42",
  },
];

const demoChartValues = [
  { revenue: 4200, orders: 4 },
  { revenue: 5800, orders: 6 },
  { revenue: 3900, orders: 3 },
  { revenue: 7200, orders: 8 },
  { revenue: 6100, orders: 5 },
  { revenue: 8400, orders: 9 },
  { revenue: 7650, orders: 7 },
];

// Dated sample: the last point is always today.
const demoChart: ChartDataPoint[] = demoChartValues.map((point, index) => {
  const date = new Date();
  date.setDate(date.getDate() - (demoChartValues.length - 1 - index));
  return {
    label: date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    ...point,
  };
});

const demoActivity: ActivityItem[] = [
  {
    id: "a-1",
    type: "order",
    title: "New service order",
    description: "Website redesign package ordered by Acme Corp",
    timestamp: daysAgo(0, 8),
    meta: "$2,400",
  },
  {
    id: "a-2",
    type: "user",
    title: "New user registered",
    description: "Sarah Mitchell signed up via Google",
    timestamp: daysAgo(0, 9),
  },
  {
    id: "a-3",
    type: "payment",
    title: "Payment received",
    description: "Stripe deposit confirmed for order #1042",
    timestamp: daysAgo(0, 11),
    meta: "$850",
  },
  {
    id: "a-4",
    type: "order",
    title: "Order completed",
    description: "SEO Audit for TechFlow Ltd marked complete",
    timestamp: daysAgo(1, 14),
    meta: "$450",
  },
  {
    id: "a-5",
    type: "user",
    title: "New user registered",
    description: "James Chen signed up via email",
    timestamp: daysAgo(1, 14),
  },
  {
    id: "a-6",
    type: "payment",
    title: "Payment received",
    description: "Invoice settled for Brand Identity package",
    timestamp: daysAgo(2, 10),
    meta: "$1,800",
  },
];

const demoOrders: RecentOrder[] = [
  {
    id: "ORD-1048",
    customer: "Acme Corp",
    service: "Website Redesign",
    amount: 2400,
    status: "processing",
    createdAt: daysAgo(0, 8),
  },
  {
    id: "ORD-1047",
    customer: "TechFlow Ltd",
    service: "SEO Audit",
    amount: 450,
    status: "completed",
    createdAt: daysAgo(1, 14),
  },
  {
    id: "ORD-1046",
    customer: "GreenLeaf Studio",
    service: "Brand Identity",
    amount: 1800,
    status: "pending",
    createdAt: daysAgo(1, 9),
  },
  {
    id: "ORD-1045",
    customer: "Nova Digital",
    service: "Mobile App Dev",
    amount: 5200,
    status: "processing",
    createdAt: daysAgo(2, 16),
  },
  {
    id: "ORD-1044",
    customer: "Pixel Works",
    service: "Logo Design",
    amount: 350,
    status: "completed",
    createdAt: daysAgo(3, 11),
  },
];

export async function previewLogin(username = "admin") {
  await delay();

  const name = username.trim() || "admin";
  const admin: PublicAdmin = {
    id: "admin-1",
    username: name,
    email: `${name}@example.com`,
    role: "admin",
    lastLoginAt: new Date().toISOString(),
    createdAt: ADMIN_ACCOUNT_CREATED_AT,
  };

  return { success: true as const, admin };
}

export async function previewFetchStats() {
  await delay();
  return { success: true as const, stats: demoStats };
}

export async function previewFetchUsers() {
  await delay();
  return { success: true as const, users: demoUsers };
}

export async function previewFetchChartData() {
  await delay();
  return { success: true as const, chart: demoChart };
}

export async function previewFetchActivity() {
  await delay();
  return { success: true as const, activity: demoActivity };
}

export async function previewFetchRecentOrders() {
  await delay();
  return { success: true as const, orders: demoOrders };
}
