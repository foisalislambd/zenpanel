import { useAdminAuth } from "@/components/admin/auth/admin-auth-provider";
import { adminConfig } from "@/config/admin.config";
import { CalendarDays, FolderKanban, Settings } from "lucide-react";
import { Link } from "react-router-dom";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatToday() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function DashboardWelcome() {
  const { admin } = useAdminAuth();
  const name = admin?.username ?? adminConfig.brand.name;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-brand-600 bg-brand-600 p-5 sm:p-6 lg:p-8">

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-brand-100">
            {getGreeting()}, {name}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Dashboard overview
          </h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-brand-100/90">
            <CalendarDays className="h-4 w-4 shrink-0" />
            {formatToday()}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            to="/admin/projects"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
          >
            <FolderKanban className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />
            <span className="text-brand-600">Manage projects</span>
          </Link>
          <Link
            to="/admin/settings"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
          >
            <Settings className="h-4 w-4" />
            Settings
          </Link>
        </div>
      </div>
    </div>
  );
}
