import { AdminAuthLayout } from "@/layouts/AdminAuthLayout";
import { AdminDashboardLayout } from "@/layouts/AdminDashboardLayout";
import { AdminRootLayout } from "@/layouts/AdminRootLayout";
import { Route } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AdminLoading } from "@/components/admin/ui/admin-loading";

// Route-level code splitting: each admin page loads on demand.
const BlogPage = lazy(() => import("@/pages/admin/BlogPage"));
const CategoriesPage = lazy(() => import("@/pages/admin/CategoriesPage"));
const DashboardPage = lazy(() => import("@/pages/admin/DashboardPage"));
const LoginPage = lazy(() => import("@/pages/admin/LoginPage"));
const MessagesPage = lazy(() => import("@/pages/admin/MessagesPage"));
const NewsletterPage = lazy(() => import("@/pages/admin/NewsletterPage"));
const PaymentsPage = lazy(() => import("@/pages/admin/PaymentsPage"));
const ProductsPage = lazy(() => import("@/pages/admin/ProductsPage"));
const ProjectsPage = lazy(() => import("@/pages/admin/ProjectsPage"));
const ServiceOrdersPage = lazy(() => import("@/pages/admin/ServiceOrdersPage"));
const ServicesPage = lazy(() => import("@/pages/admin/ServicesPage"));
const SettingsPage = lazy(() => import("@/pages/admin/SettingsPage"));
const TransactionsPage = lazy(() => import("@/pages/admin/TransactionsPage"));
const UsersPage = lazy(() => import("@/pages/admin/UsersPage"));
const NotFoundPage = lazy(() => import("@/pages/admin/NotFoundPage"));

function Page({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<AdminLoading message="Loading…" />}>{children}</Suspense>;
}

/** Shared admin route tree - used by App and install-mode example. */
export const zenPanelAdminRoute = (
  <Route path="/admin" element={<AdminRootLayout />}>
    <Route element={<AdminAuthLayout />}>
      <Route path="login" element={<Page><LoginPage /></Page>} />
    </Route>

    <Route element={<AdminDashboardLayout />}>
      <Route index element={<Page><DashboardPage /></Page>} />
      <Route path="projects" element={<Page><ProjectsPage /></Page>} />
      <Route path="services" element={<Page><ServicesPage /></Page>} />
      <Route path="service-orders" element={<Page><ServiceOrdersPage /></Page>} />
      <Route path="transactions" element={<Page><TransactionsPage /></Page>} />
      <Route path="payments" element={<Page><PaymentsPage /></Page>} />
      <Route path="blog" element={<Page><BlogPage /></Page>} />
      <Route path="products" element={<Page><ProductsPage /></Page>} />
      <Route path="categories" element={<Page><CategoriesPage /></Page>} />
      <Route
        path="messages"
        element={
          <div className="flex h-full min-h-0 flex-1 flex-col">
            <Page><MessagesPage /></Page>
          </div>
        }
      />
      <Route path="newsletter" element={<Page><NewsletterPage /></Page>} />
      <Route path="users" element={<Page><UsersPage /></Page>} />
      <Route path="settings" element={<Page><SettingsPage /></Page>} />
      <Route path="*" element={<Page><NotFoundPage variant="admin" /></Page>} />
    </Route>
  </Route>
);
