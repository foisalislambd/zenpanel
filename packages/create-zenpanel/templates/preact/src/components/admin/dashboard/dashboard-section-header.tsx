import { Link } from "react-router-dom";
import type { ReactNode } from "react";

type Props = {
  title: string;
  href?: string;
  linkLabel?: string;
  trailing?: ReactNode;
};

export function DashboardSectionHeader({
  title,
  href,
  linkLabel = "View all",
  trailing,
}: Props) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-2 sm:px-5 dark:border-gray-800">
      <h2 className="text-[13px] font-semibold text-gray-900 dark:text-white">{title}</h2>
      {trailing}
      {href && !trailing && (
        <Link
          to={href}
          className="inline-flex min-h-10 items-center text-xs font-medium text-gray-500 transition hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
