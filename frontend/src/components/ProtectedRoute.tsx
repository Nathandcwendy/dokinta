/**
 * Role-based React Router guard protecting Patient, Doctor, and Admin portals (ADR-017).
 * Redirects unauthenticated visitors to `/login` with return path and routes wrong roles to their own home.
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingSkeleton } from '../components/ui/Primitives';
import { useAuth } from '../context/useAuth';
import { type UserRole } from '../types/api';
import { getRoleHomePath } from '../utils/format';

export function ProtectedRoute({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const { user, isHydrating } = useAuth();
  const location = useLocation();

  if (isHydrating) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <Outlet />;
}
