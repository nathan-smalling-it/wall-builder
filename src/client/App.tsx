import { Navigate, Route, BrowserRouter, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth/AuthContext.js";
import { LoginPage } from "./pages/LoginPage.js";
import { ProjectsPage } from "./pages/ProjectsPage.js";
import { ProjectPage } from "./pages/ProjectPage.js";
import { WallEditorPage } from "./pages/WallEditorPage.js";
import { ThemeToggle } from "./components/ThemeToggle.js";
import { UnitToggle } from "./components/UnitToggle.js";
import { MeasurementsToggle } from "./components/MeasurementsToggle.js";
import { JointMarkersToggle } from "./components/JointMarkersToggle.js";
import type { ReactNode } from "react";

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="centered-page">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function Root() {
  const { user, loading } = useAuth();
  if (loading) return <p className="centered-page">Loading…</p>;
  return <Navigate to={user ? "/projects" : "/login"} replace />;
}

function SiteHeader() {
  return (
    <div className="site-header">
      <ThemeToggle />
      <UnitToggle />
      <MeasurementsToggle />
      <JointMarkersToggle />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <SiteHeader />
        <Routes>
          <Route path="/" element={<Root />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/projects"
            element={
              <RequireAuth>
                <ProjectsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/projects/:projectId"
            element={
              <RequireAuth>
                <ProjectPage />
              </RequireAuth>
            }
          />
          <Route
            path="/walls/:wallId"
            element={
              <RequireAuth>
                <WallEditorPage />
              </RequireAuth>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
