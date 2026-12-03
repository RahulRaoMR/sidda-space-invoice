import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { authApi } from "../api/authApi";
import { AuthLayout } from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { readWorkspaceHistory, rememberWorkspaceVisit } from "../workspaceHistory";
import { SignUpPage } from "./SignUpPage";

type EntryState = "loading" | "owner" | "ready" | "error";

export function WorkspaceEntry({ page = "home" }: { page?: "home" | "owner" | "signup" }) {
  const { user, isLoading } = useAuth();
  const [history, setHistory] = useState(readWorkspaceHistory);
  const [state, setState] = useState<EntryState>("loading");
  const [attempt, setAttempt] = useState(0);
  const showWelcome = page === "home" && !history;

  useEffect(() => {
    if (user || isLoading || showWelcome) return;
    let cancelled = false;
    authApi.ownerSetupStatus()
      .then(({ required }) => {
        if (!cancelled) setState(required ? "owner" : "ready");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });
    return () => { cancelled = true; };
  }, [user, isLoading, showWelcome, attempt]);

  if (user) return <Navigate to="/dashboard" replace />;
  if (!isLoading) {
    if (showWelcome) {
      return <AuthLayout>
        <div className="auth-title-block"><h1>Welcome to Sidda Space</h1></div>
        <button type="button" className="primary-button" onClick={() => {
          rememberWorkspaceVisit("welcome");
          setHistory("welcome");
        }}>Continue</button>
      </AuthLayout>;
    }
    if (state === "owner") {
      return page === "owner" ? <SignUpPage ownerSetup /> : <Navigate to="/owner-setup" replace />;
    }
    if (state === "ready") {
      if (page === "signup") return <SignUpPage />;
      return <Navigate to={page === "owner" || history === "account" ? "/login" : "/signup"} replace />;
    }
  }

  return <AuthLayout>
    {state === "error" ? <>
      <p className="form-message form-error" role="alert">Unable to check the workspace. Please try again.</p>
      <button type="button" className="primary-button" onClick={() => {
        setState("loading");
        setAttempt(value => value + 1);
      }}>Retry</button>
    </> : <p role="status">{isLoading ? "Checking your session…" : "Checking workspace setup…"}</p>}
  </AuthLayout>;
}
