import { useState, type FormEvent } from "react";
import { authApi } from "../auth/api/authApi";

export function ResetRegisteredUsers() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !password || confirmation !== "RESET") return;
    setBusy(true);
    setError("");
    try {
      await authApi.resetRegisteredUsers({ password, confirmation });
      window.location.replace("/owner-setup");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to reset registered users.");
      setBusy(false);
    }
  }

  return <section className="sales-panel account-reset-users" aria-label="Reset registered users">
    <div className="panel-heading">
      <h2>Reset registered users</h2>
      {!open && <button type="button" className="qe-btn account-delete" onClick={() => setOpen(true)}>
        Reset users
      </button>}
    </div>
    {open && <div className="account-profile-body">
      <p>This deletes every registered account, including your owner account, and signs everyone out.
        Quotations, invoices and organization settings are kept. Complete Owner Login again in this browser within 30 minutes.</p>
      <form className="account-edit" onSubmit={reset}>
        <label>Current password<input type="password" autoComplete="current-password" required maxLength={128}
          value={password} onChange={event => setPassword(event.target.value)} disabled={busy}/></label>
        <label>Type RESET to confirm<input autoComplete="off" required maxLength={5} value={confirmation}
          onChange={event => setConfirmation(event.target.value)} disabled={busy}/></label>
        {error && <p className="qe-error" role="alert">{error}</p>}
        <div className="account-edit-actions">
          <button type="button" className="qe-btn" disabled={busy} onClick={() => {
            setOpen(false);
            setPassword("");
            setConfirmation("");
            setError("");
          }}>Cancel</button>
          <button type="submit" className="qe-btn account-delete" disabled={busy || !password || confirmation !== "RESET"}>
            {busy ? "Resetting…" : "Delete all registered accounts"}
          </button>
        </div>
      </form>
    </div>}
  </section>;
}
