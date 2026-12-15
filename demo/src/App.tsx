import { ThemeProvider } from "@/components/theme/theme-provider";
import HomePage from "@/pages/HomePage";
import { zenPanelAdminRoute } from "@/routes/admin-routes";
import { zenPanelDocsRoute } from "@/routes/docs-routes";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";

const NotFoundPage = lazy(() => import("@/pages/admin/NotFoundPage"));
import { getBase } from "vite-basepath/runtime";

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter basename={getBase()}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          {zenPanelDocsRoute}
          {zenPanelAdminRoute}
          <Route path="*" element={<Suspense fallback={null}><NotFoundPage /></Suspense>} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
