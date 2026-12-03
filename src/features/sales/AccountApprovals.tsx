import { useEffect, useState, type FormEvent } from "react";
import { authApi, type AccessRequests, type AuthUser } from "../auth/api/authApi";
import { dateLabel } from "./model";

type IssuedCode = { code: string; expiresAt: string; name: string; purpose: "setup" | "reset" };

export function AccountApprovals({ user }: { user: AuthUser }) {
  const [requests, setRequests] = useState<AccessRequests | null>(null);
  const [issued, setIssued] = useState<IssuedCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let current = true;
    authApi.accessRequests().then(value => { if (current) setRequests(value); })
      .catch(cause => { if (current) setError(cause.message); });
    return () => { current = false; };
  }, [refresh]);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setError("");
    try { await action(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not complete the request."); }
    finally { setBusy(false); }
  }

  function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const fullName = String(fields.get("fullName") ?? "").trim();
    const email = String(fields.get("email") ?? "").trim();
    const mobileNumber = String(fields.get("mobileNumber") ?? "").trim();
    const role = fields.get("role") === "ADMIN" ? "ADMIN" : "MEMBER";
    void run(async () => {
      const result = await authApi.createWorkspaceAccount({ fullName, email, mobileNumber, role });
      setIssued({ ...result, name: fullName, purpose: "setup" });
      setNotice(role === "ADMIN" ? "Administrator account created." : "Member account created.");
      setCreating(false);
      setRefresh(n => n + 1);
    });
  }

  function deleteAccount(account: { id: string; fullName: string }) {
    if (!window.confirm("Delete the account for " + account.fullName + "? They will lose access to the workspace.")) return;
    void run(async () => {
      await authApi.deleteAccount(account.id);
      setIssued(null);
      setRequests(current => current && {
        signups: current.signups.filter(item => item.id !== account.id),
        approved: current.approved.filter(item => item.id !== account.id),
        resets: current.resets.filter(item => item.userId !== account.id),
      });
      setRefresh(n => n + 1);
      setNotice(account.fullName + " was removed.");
    });
  }

  return <section className="sales-panel account-approvals">
    <div className="panel-heading">
      <h2>Access requests</h2>
      <div className="account-edit-actions">
        <button type="button" className="qe-btn" disabled={busy} onClick={() => { setError(""); setRefresh(n => n + 1); }}>Refresh</button>
        <button type="button" className="sales-cta" aria-expanded={creating} disabled={busy} onClick={() => {
          setCreating(!creating);
          setIssued(null);
          setError("");
          setNotice("");
        }}>Create account</button>
      </div>
    </div>
    <div className="account-approvals-body">
      {error && <p className="qe-error" role="alert">{error}</p>}
      {notice && <p className="account-notice" role="status">{notice}</p>}
      {creating && <form className="account-edit account-create" aria-label="Create workspace account" onSubmit={createAccount}>
        <h3>Create workspace account</h3>
        <label>Full name<input name="fullName" required maxLength={100} disabled={busy}/></label>
        <label>Email address<input name="email" type="email" required maxLength={254} disabled={busy}/></label>
        <label>Mobile number<input name="mobileNumber" type="tel" inputMode="tel" required maxLength={20} disabled={busy}/></label>
        <label>Role<select name="role" aria-label="Account role" defaultValue="MEMBER" disabled={busy}>
          <option value="MEMBER">Member</option>
          <option value="ADMIN">Administrator</option>
        </select></label>
        <div className="account-edit-actions">
          <button type="button" className="qe-btn" onClick={() => { setCreating(false); setError(""); }} disabled={busy}>Cancel</button>
          <button type="submit" className="sales-cta" disabled={busy}>{busy ? "Creating…" : "Create and generate setup code"}</button>
        </div>
      </form>}
      {issued && <div className="account-reset-code">
        <label>{issued.purpose === "setup" ? "Setup" : "Reset"} code for {issued.name}<input readOnly value={issued.code} onFocus={event => event.target.select()}/></label>
        {issued.purpose === "setup" && <p>Share the setup code privately. The user can choose <strong>I already have a reset code</strong> on Forgot Password to set their first password.</p>}
        <p>Verify the user's identity before sharing the code. It expires at {new Date(issued.expiresAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.</p>
        <button type="button" className="qe-btn" onClick={() => setIssued(null)}>Hide code</button>
      </div>}
      {!requests ? (!error && <p role="status">Loading requests…</p>) : <>
        <div className="account-requests-column">
          <h3>New accounts</h3>
          {requests.signups.length === 0 && <p>No accounts awaiting approval.</p>}
          {requests.signups.map(account => <div className="account-request" key={account.id}>
            <div><strong>{account.fullName}</strong><span>{account.email}</span><span>{account.mobileNumber}</span></div>
            <div className="account-edit-actions">
              <button type="button" className="qe-btn" disabled={busy} onClick={() => void run(async () => {
                await authApi.approveSignup(account.id);
                setRequests(current => current && { ...current, signups: current.signups.filter(item => item.id !== account.id) });
                setRefresh(n => n + 1);
                setNotice(account.fullName + " can now log in.");
              })}>Approve</button>
              <button type="button" className="qe-btn account-delete" disabled={busy} onClick={() => deleteAccount(account)}>Delete</button>
            </div>
          </div>)}
        </div>
        <div className="account-requests-column">
          <h3>Password resets</h3>
          {requests.resets.length === 0 && <p>No open password reset requests.</p>}
          {requests.resets.map(request => {
            const codeActive = !!request.expiresAt && new Date(request.expiresAt).getTime() > Date.now();
            return <div className="account-request" key={request.userId}>
              <div><strong>{request.user.fullName}</strong><span>{request.user.email}</span>
                <span>{codeActive ? "Code issued" : "Requested " + dateLabel(request.requestedAt.slice(0, 10))}</span></div>
              <button type="button" className="qe-btn" disabled={busy} onClick={() => void run(async () => {
                setIssued(null);
                const result = await authApi.issueResetCode(request.userId);
                setIssued({ ...result, name: request.user.fullName, purpose: "reset" });
                setRequests(current => current && { ...current, resets: current.resets.map(item =>
                  item.userId === request.userId ? { ...item, expiresAt: result.expiresAt } : item) });
              })}>{codeActive ? "Replace reset code" : "Approve reset"}</button>
            </div>;
          })}
        </div>
        <div className="account-requests-column account-approved">
          <h3>Approved accounts</h3>
          {requests.approved.length === 0 && <p>No approved accounts.</p>}
          {requests.approved.map(account => <div className="account-request" key={account.id}>
            <div><strong>{account.fullName}</strong><span>{account.email}</span><span>{account.mobileNumber}</span>
              <span>{account.isOwner ? "Workspace owner" : account.role === "ADMIN" ? "Administrator" : "Member"}</span></div>
            {!account.isOwner && account.id !== user.id && (user.isOwner || account.role === "MEMBER") &&
              <button type="button" className="qe-btn account-delete" disabled={busy} onClick={() => deleteAccount(account)}>Delete</button>}
          </div>)}
        </div>
      </>}
    </div>
  </section>;
}
