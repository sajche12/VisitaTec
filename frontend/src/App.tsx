import { Navigate, Route, Routes } from 'react-router';
import { RequireAuth, RequireRole } from './auth/RequireAuth';
import { useAuth } from './auth/auth-context';
import { homePathFor } from './auth/routing';
import { AppLayout } from './components/AppLayout';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

function RootRedirect() {
  const { user } = useAuth();

  if (user === null) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={homePathFor(user.role)} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<RootRedirect />} />
          <Route
            path="/estudiante"
            element={
              <RequireRole role="student">
                <HomePage
                  title="Panel de estudiante"
                  description="Consulta las visitas publicadas y revisa tus inscripciones."
                />
              </RequireRole>
            }
          />
          <Route
            path="/coordinador"
            element={
              <RequireRole role="coordinator">
                <HomePage
                  title="Panel de coordinador"
                  description="Gestiona empresas, visitas e inscritos."
                />
              </RequireRole>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireRole role="admin">
                <HomePage
                  title="Panel de administrador"
                  description="Gestiona coordinadores y consulta los reportes generales."
                />
              </RequireRole>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
