import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { AuthUser } from "../auth/api/authApi";
import { Icon } from "./Icon";
import { dateLabel, money, type SalesDocument } from "./model";
import { organization } from "./organization";
import { docUrl } from "./Overview";
import "./account.css";

type HistoryProps = {
  documents: SalesDocument[];
  loadingHistory: boolean;
  historyError: string;
  onRetryHistory: () => void;
};

type Props = HistoryProps & {
  user: AuthUser;
  onUpdate: (details: Pick<AuthUser, "fullName" | "mobileNumber">) => Promise<void>;
  onLogout: () => Promise<void>;
  loggingOut: boolean;
  logoutError: string;
};

function Details({ entries }: { entries: [string, ReactNode][] }) {
  return <dl className="account-details">
    {entries.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}
  </dl>;
}

function InvoiceHistory({ documents, loadingHistory, historyError, onRetryHistory }: HistoryProps) {
  const invoices = documents.filter(document => document.kind === "invoice");
  return <section className="sales-panel account-history">
    <div className="panel-heading"><h2>Invoice history</h2></div>
    {loadingHistory ? <p className="records-empty" role="status">Loading invoices…</p> :
      historyError ? <div className="workspace-error" role="alert">{historyError} <button className="qe-btn" onClick={onRetryHistory}>Retry</button></div> :
      !invoices.length ? <div className="records-empty"><Icon name="invoice" size={24}/><span>No invoices yet.</span></div> :
      <div className="sales-table-wrap">
        <table className="sales-table">
          <thead><tr><th>Invoice</th><th>Customer / project</th><th>Invoice date</th><th>Amount</th><th>Payment status</th><th>Action</th></tr></thead>
          <tbody>{invoices.map(invoice => <tr key={invoice.id}>
            <td><Link className="record-id" to={docUrl(invoice)}>{invoice.number}</Link></td>
            <td><strong>{invoice.customer}</strong>{invoice.project && <small>{invoice.project}</small>}</td>
            <td>{dateLabel(invoice.date)}</td><td className="sales-money">{money(invoice.total)}</td>
            <td><span className={"sales-status status-" + invoice.status}>{invoice.status}</span></td>
            <td><Link className="qe-btn account-history-action" to={docUrl(invoice)} aria-label={"View or save PDF for " + invoice.number}>View / Save PDF</Link></td>
          </tr>)}</tbody>
        </table>
      </div>
    }
  </section>;
}

export function AccountPage({ user, onUpdate, onLogout, loggingOut, logoutError, ...history }: Props) {
  const [section, setSection] = useState<"user" | "organization">("user");
  const [draft, setDraft] = useState<Pick<AuthUser, "fullName" | "mobileNumber"> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busy) return;
    setBusy(true);
    setError("");
    try {
      await onUpdate(draft);
      setDraft(null);
      setNotice("User details saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save user details.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="account-page">
    <header className="account-cover">
      <img src="/assets/siddaspace-mark.png" alt="" width="58" height="58"/>
      <div><h1>{organization.name}</h1><p>{organization.address.join(", ")}</p></div>
      <button type="button" className="qe-btn account-logout" onClick={onLogout} disabled={loggingOut || busy}>
        <Icon name="logout" size={16}/>{loggingOut ? "Logging out…" : "Log out"}
      </button>
    </header>
    {logoutError && <p role="alert" className="qe-error account-logout-error">{logoutError}</p>}
    <section className="sales-panel account-profile" aria-label="Account details">
      <div className="account-profile-bar">
        <div className="account-switch" role="group" aria-label="Account information">
          <button type="button" aria-pressed={section === "user"} disabled={busy} onClick={() => setSection("user")}>User Details</button>
          <button type="button" aria-pressed={section === "organization"} disabled={busy} onClick={() => setSection("organization")}>Organization Details</button>
        </div>
        {section === "user" && !draft && <button type="button" className="qe-btn" onClick={() => {
          setNotice("");
          setDraft({ fullName: user.fullName, mobileNumber: user.mobileNumber });
        }}>Edit profile</button>}
      </div>
      <div className="account-profile-body">
        {section === "organization" ? <Details entries={[
          ["Company name", organization.name], ["Address", organization.address.join(", ")],
          ["Business email", organization.email], ["Office phone", organization.phone],
          ["GSTIN", organization.gstin], ["MSME registration", organization.msme], ["Website", organization.website],
        ]}/> : draft ? <form className="account-edit" onSubmit={save}>
          <label>Full name<input autoComplete="name" required maxLength={100} value={draft.fullName}
            onChange={event => setDraft({ ...draft, fullName: event.target.value })} disabled={busy}/></label>
          <label>Mobile number<input type="tel" autoComplete="tel-national" required maxLength={20} value={draft.mobileNumber}
            onChange={event => setDraft({ ...draft, mobileNumber: event.target.value })} disabled={busy}/></label>
          {error && <p className="qe-error" role="alert">{error}</p>}
          <div className="account-edit-actions">
            <button type="button" className="qe-btn" onClick={() => { setDraft(null); setError(""); }} disabled={busy}>Cancel</button>
            <button type="submit" className="sales-cta" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
          </div>
        </form> : <>
          <Details entries={[
            ["Full name", user.fullName], ["Email", user.email],
            ["Mobile number", /^\d{10}$/.test(user.mobileNumber) ? "+91 " + user.mobileNumber : user.mobileNumber],
            ["Role", "Workspace admin"],
          ]}/>
          {notice && <p className="account-notice" role="status">{notice}</p>}
        </>}
      </div>
    </section>
    <InvoiceHistory {...history}/>
  </div>;
}
