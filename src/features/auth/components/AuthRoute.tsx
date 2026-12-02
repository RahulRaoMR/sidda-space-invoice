import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="route-loading">Checking your session...</div>;
  return user ? children : <Navigate to="/login" replace />;
}

export function GuestRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="route-loading">Checking your session...</div>;
  return user ? <Navigate to="/dashboard" replace /> : children;
}
