import { createBrowserRouter, RouterProvider } from "react-router";
import { useMe } from "./api/hooks";
import { LoginPage } from "./auth/LoginPage";
import { SessionExpiredGuard } from "./auth/SessionExpired";
import { AppLayout } from "./layout/AppLayout";
import { AccountPage } from "./pages/AccountPage";
import { CollectionPage } from "./pages/CollectionPage";
import { PageError, PageLoader } from "./pages/common";
import { DashboardPage } from "./pages/DashboardPage";
import { EntryPage } from "./pages/EntryPage";
import { InboxPage } from "./pages/InboxPage";
import { IndustriesPage } from "./pages/IndustriesPage";
import { MediaPage } from "./pages/MediaPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { SingletonPage } from "./pages/SingletonPage";
import { UsersPage } from "./pages/UsersPage";

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    errorElement: <PageError error={new Error("This page crashed. Reload to try again.")} onRetry={() => location.reload()} />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "content/:type", element: <SingletonPage /> },
      { path: "industries", element: <IndustriesPage /> },
      { path: "collections/:type", element: <CollectionPage /> },
      { path: "entries/:id", element: <EntryPage /> },
      { path: "media", element: <MediaPage /> },
      { path: "inbox", element: <InboxPage /> },
      { path: "users", element: <UsersPage /> },
      { path: "account", element: <AccountPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  const { data: me, isLoading, error, refetch } = useMe();
  if (isLoading) return <PageLoader />;
  if (error) return <PageError error={error} onRetry={refetch} />;
  if (!me) return <LoginPage />;
  return (
    <>
      <SessionExpiredGuard user={me} />
      <RouterProvider router={router} />
    </>
  );
}
