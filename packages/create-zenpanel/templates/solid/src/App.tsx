import { ThemeProvider } from "@/components/theme/theme-provider";
import { hasOpenDialog } from "@/lib/dialog";
import { matchAdminNavItem, normalizePathname } from "@/lib/admin-nav";
import { setDocumentTitle } from "@/lib/preferences";
import HomePage from "@/pages/HomePage";
import NotFoundPage from "@/pages/admin/NotFoundPage";
import { ZenPanelAdminRoutes } from "@/routes/admin-routes";
import { Route, Router, useLocation, type RouteSectionProps } from "@solidjs/router";
import { createEffect } from "solid-js";

/** Keeps `document.title` in sync: "Users · ZenPanel", "Sign in", "Page not found". */
function AppRoot(props: RouteSectionProps) {
  const location = useLocation();
  let previousPath: string | undefined;

  createEffect(() => {
    const path = normalizePathname(location.pathname);
    if (path === "/") setDocumentTitle();
    else if (path === "/admin/login") setDocumentTitle("Sign in");
    else setDocumentTitle(matchAdminNavItem(path)?.name ?? "Page not found");

    // Scroll to top and move focus to the page heading on route change
    // (not on first load, and not for same-page query changes like ?new=1).
    if (previousPath !== undefined && previousPath !== path) {
      requestAnimationFrame(() => {
        document.getElementById("admin-main")?.scrollTo({ top: 0 });
        window.scrollTo({ top: 0 });
        if (hasOpenDialog()) return; // e.g. landed on ?new=1: editor keeps focus
        const heading = document.querySelector<HTMLElement>("main h1, h1");
        if (heading) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        } else {
          document.getElementById("admin-main")?.focus({ preventScroll: true });
        }
      });
    }
    previousPath = path;
  });
  return <>{props.children}</>;
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="system">
      <Router root={AppRoot}>
        <Route path="/" component={HomePage} />
        <ZenPanelAdminRoutes />
        <Route path="*404" component={() => <NotFoundPage />} />
      </Router>
    </ThemeProvider>
  );
}
