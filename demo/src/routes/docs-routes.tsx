import { DocsLayout } from "@/layouts/DocsLayout";
import { lazy, Suspense } from "react";

const NotFoundPage = lazy(() => import("@/pages/admin/NotFoundPage"));
const DocsCliPage = lazy(() => import("@/pages/docs/CliPage"));
const DocsConnectingApiPage = lazy(() => import("@/pages/docs/ConnectingApiPage"));
const DocsCustomizationPage = lazy(() => import("@/pages/docs/CustomizationPage"));
const DocsFrameworksPage = lazy(() => import("@/pages/docs/FrameworksPage"));
const DocsGettingStartedPage = lazy(() => import("@/pages/docs/GettingStartedPage"));
const DocsIntroductionPage = lazy(() => import("@/pages/docs/IntroductionPage"));
const DocsPublishingPage = lazy(() => import("@/pages/docs/PublishingPage"));
const DocsThemingPage = lazy(() => import("@/pages/docs/ThemingPage"));

function Page({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<p className="text-sm text-gray-500">Loading…</p>}>{children}</Suspense>;
}
import { Route } from "react-router-dom";

export const zenPanelDocsRoute = (
  <Route path="/docs" element={<DocsLayout />}>
    <Route index element={<Page><DocsIntroductionPage /></Page>} />
    <Route path="getting-started" element={<Page><DocsGettingStartedPage /></Page>} />
    <Route path="cli" element={<Page><DocsCliPage /></Page>} />
    <Route path="frameworks" element={<Page><DocsFrameworksPage /></Page>} />
    <Route path="customization" element={<Page><DocsCustomizationPage /></Page>} />
    <Route path="theming" element={<Page><DocsThemingPage /></Page>} />
    <Route path="connecting-api" element={<Page><DocsConnectingApiPage /></Page>} />
    <Route path="publishing" element={<Page><DocsPublishingPage /></Page>} />
    <Route path="*" element={<Page><NotFoundPage variant="inline" /></Page>} />
  </Route>
);
