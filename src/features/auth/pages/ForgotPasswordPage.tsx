import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../api/authApi";
import { AuthLayout } from "../components/AuthLayout";

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [hasCode, setHasCode] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setMessage("");
    setError("");
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") ?? "");
    if (hasCode && password !== fields.get("confirmation")) {
      setError("The passwords must match.");
      return;
    }
    setBusy(true);
    try {
      if (!hasCode) {
        const result = await authApi.requestReset(email);
        setMessage(result.message);
        setHasCode(true);
      } else {
        const code = String(fields.get("code") ?? "").trim();
        const result = await authApi.resetPassword({ email, code, password });
        navigate("/login", { replace: true, state: { successMessage: result.message } });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to complete the request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <AuthLayout>
    <div className="auth-title-block"><h1>{hasCode ? "Reset password" : "Forgot password"}</h1>
      <p>{hasCode ? "Enter the one-time code your administrator gave you." : "Request a reset code from your administrator."}</p>
    </div>
    <form className="auth-form" onSubmit={submit}>
      {message && <p role="status" className="form-message form-success">{message}</p>}
      {error && <p role="alert" className="form-message form-error">{error}</p>}
      <label className="field-group">Email address<input type="email" autoComplete="email" required
        value={email} onChange={event => setEmail(event.target.value)} disabled={busy}/></label>
      {hasCode && <>
        <label className="field-group">Reset code<input name="code" autoComplete="off" autoCapitalize="none"
          spellCheck={false} maxLength={32} minLength={32} required disabled={busy}/></label>
        <label className="field-group">New password<input name="password" type="password" autoComplete="new-password"
          minLength={8} maxLength={72} required disabled={busy}/></label>
        <label className="field-group">Confirm password<input name="confirmation" type="password" autoComplete="new-password"
          minLength={8} maxLength={72} required disabled={busy}/></label>
      </>}
      <button type="submit" className="primary-button" disabled={busy}>
        {busy ? "Please wait…" : hasCode ? "Update password" : "Request password reset"}
      </button>
      <button type="button" className="auth-link-button" disabled={busy} onClick={() => {
        setHasCode(!hasCode);
        setMessage("");
        setError("");
      }}>{hasCode ? "Request a reset code" : "I already have a reset code"}</button>
    </form>
    <p className="auth-switch"><Link to="/login">Back to login</Link></p>
  </AuthLayout>;
}
