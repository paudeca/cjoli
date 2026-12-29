import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
  useParams,
} from "react-router-dom";
import { CJoliProvider } from "./contexts/CJoliContext";
import { ModalProvider } from "./contexts/ModalContext";
import { UserProvider } from "./contexts/UserContext";
import MainPage from "./pages/MainPage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getUidDomain, usePath } from "./hooks/useUid";
import { Suspense, lazy } from "react";
import { MyProgressBar } from "./components/Loading";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
    },
  },
});

const HomePage = lazy(() => import("./pages/HomePage"));
const SelectPage = lazy(() => import("./pages/SelectPage"));
const MatchPage = lazy(() => import("./pages/MatchPage"));
const ForecastPage = lazy(() => import("./pages/ForecastPage"));
const ChatPage = lazy(() => import("./pages/ChatPage"));
const MyTeamPage = lazy(() => import("./pages/MyTeamPage"));
const TeamPage = lazy(() => import("./pages/TeamPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const AppPage = lazy(() => import("./pages/AppPage"));
const GalleryPage = lazy(() => import("./pages/GalleryPage"));
const CastPage = lazy(() => import("./pages/CastPage"));
const SettingPage = lazy(() => import("./pages/SettingPage"));

const isUseDomain = !!getUidDomain();

// the old links: the final ranking is now on the page of the tourney
const OldRanking = () => {
  const path = usePath();
  const { mode } = useParams();
  return <Navigate to={mode == "users" ? `${path}forecast` : path} replace />;
};

// created once: a new router on each render would render the whole tree again
const router = createBrowserRouter([
  {
    path: "/",
    element: <MainPage />,
    children: [
      { path: "", element: isUseDomain ? <HomePage /> : <SelectPage /> },
      {
        path: "admin",
        element: <AdminPage />,
      },
      {
        path: "app",
        element: <AppPage />,
      },
      {
        path: ":uid",
        element: <HomePage />,
      },
      {
        path: isUseDomain ? "ranking/:mode?" : ":uid/ranking/:mode?",
        element: <OldRanking />,
      },
      {
        path: isUseDomain ? "forecast" : ":uid/forecast",
        element: <ForecastPage />,
      },
      {
        path: isUseDomain ? "match/:matchId" : ":uid/match/:matchId",
        element: <MatchPage />,
      },
      {
        path: isUseDomain ? "phase/:phaseId" : ":uid/phase/:phaseId",
        element: <HomePage />,
      },
      {
        path: isUseDomain
          ? "phase/:phaseId/squad/:squadId"
          : ":uid/phase/:phaseId/squad/:squadId",
        element: <HomePage />,
      },
      {
        path: isUseDomain ? "team" : ":uid/team",
        element: <MyTeamPage />,
      },
      {
        path: isUseDomain ? "team/:teamId" : ":uid/team/:teamId",
        element: <TeamPage />,
      },
      {
        path: "team/:teamId",
        element: <TeamPage />,
      },
      {
        path: isUseDomain
          ? "team/:teamId/phase/:phaseId"
          : ":uid/team/:teamId/phase/:phaseId",
        element: <TeamPage />,
      },
      { path: isUseDomain ? "chat" : ":uid/chat", element: <ChatPage /> },
      {
        path: isUseDomain ? "setting" : ":uid/setting",
        element: <SettingPage />,
      },
      {
        path: isUseDomain ? "cast" : ":uid/cast",
        element: <CastPage />,
      },
      {
        path: isUseDomain ? "fullcast" : ":uid/fullcast",
        element: <CastPage xl />,
      },
      {
        path: isUseDomain ? "gallery/:mode?" : ":uid/gallery/:mode?",
        element: <GalleryPage />,
      },
    ],
  },
]);

const App = () => (
  <CJoliProvider>
    <ModalProvider>
      <UserProvider>
        <QueryClientProvider client={queryClient}>
          <Suspense fallback={<MyProgressBar />}>
            <RouterProvider router={router} />
          </Suspense>
        </QueryClientProvider>
      </UserProvider>
    </ModalProvider>
  </CJoliProvider>
);

export default App;
