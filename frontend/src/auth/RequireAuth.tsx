import { Navigate, Outlet } from 'react-router';
import type { ReactNode } from 'react';
import { useAuth } from './auth-context';
import { homePathFor } from './routing';

export function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-700">
      <p role="status" aria-live="polite" className="text-sm">
        Cargando…
      </p>
    </main>
  );
}

/** Requires an authenticated session; otherwise redirects to the sign-in screen (HU-02). */
export function RequireAuth() {
  const { status } = useAuth();

  if (status === 'loading') {
    return <LoadingScreen />;
  }

  if (status === 'anonymous') {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

/** Allows the screen only for one role; another role goes to its own home (HU-03). */
export function RequireRole({
  role,
  children,
}: {
  role: 'student' | 'coordinator' | 'admin';
  children: ReactNode;
}) {
  const { user } = useAuth();

  if (user === null) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== role) {
    return <Navigate to={homePathFor(user.role)} replace />;
  }

  return <>{children}</>;
}
