import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { PageSpinner } from "@/components/ui/Spinner";
import type { Role } from "@/types/database";

export function ProtectedRoute({ children, allow }: { children: ReactNode; allow?: Role[] }) {
  const { session, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageSpinner />;

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allow && profile && !allow.includes(profile.role)) {
    return <Navigate to={profile.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  return <>{children}</>;
}
