import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { authApi, type AuthUser, type OrganizationDetails } from "../auth/api/authApi";
import { Icon } from "./Icon";
import { AccountApprovals } from "./AccountApprovals";
import { LoginHistory } from "./LoginHistory";
import { ResetRegisteredUsers } from "./ResetRegisteredUsers";
import { dateLabel, money, type SalesDocument } from "./model";
import { organization } from "./organization";
import { docUrl } from "./Overview";
import "./account.css";

const organizationFields = [
  ["name", "Company name", 120],
  ["address", "Address", 1000],
  ["email", "Business email", 254],
  ["phone", "Office phone", 40],
  ["gstin", "GSTIN", 40],
  ["msme", "MSME registration", 64],
  ["website", "Website", 300],
] as const;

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
  const [organizationDetails, setOrganizationDetails] = useState<OrganizationDetails | null>(null);
  const [organizationDraft, setOrganizationDraft] = useState<OrganizationDetails | null>(null);
  const [organizationLoadError, setOrganizationLoadError] = useState("");
  const [organizationSaveError, setOrganizationSaveError] = useState("");
  const [organizationNotice, setOrganizationNotice] = useState("");
  const [organizationAttempt, setOrganizationAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    authApi.organization()
      .then(result => { if (current) setOrganizationDetails(result.organization); })
      .catch(cause => { if (current) setOrganizationLoadError(cause.message); });
    return () => { current = false; };
  }, [organizationAttempt]);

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

  async function saveOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!organizationDraft || busy) return;
    setBusy(true);
    setOrganizationSaveError("");
    try {
      const result = await authApi.updateOrganization(organizationDraft);
      setOrganizationDetails(result.organization);
      setOrganizationDraft(null);
      setOrganizationNotice("Organization details saved.");
    } catch (cause) {
      setOrganizationSaveError(cause instanceof Error ? cause.message : "Unable to save organization details.");
    } finally {
      setBusy(false);
    }
  }

  let organizationContent: ReactNode;
  if (organizationDraft) {
    organizationContent = <form className="account-edit" aria-label="Edit organization details" onSubmit={saveOrganization}>
      {organizationFields.map(([key, label, maxLength]) => {
        const field = {
          id: "organization-" + key,
          value: organizationDraft[key], disabled: busy, maxLength,
          onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setOrganizationDraft({ ...organizationDraft, [key]: event.target.value }),
        };
        return <div className="account-edit-field" key={key}>
          <label htmlFor={field.id}>{label}</label>
          {key === "address" ? <textarea {...field} rows={3} autoComplete="street-address" /> :
            <input {...field} required={key === "name"}
              type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
              inputMode={key === "website" ? "url" : undefined} />}
        </div>;
      })}
      {organizationSaveError && <p className="qe-error" role="alert">{organizationSaveError}</p>}
      <div className="account-edit-actions">
        <button type="button" className="qe-btn" onClick={() => setOrganizationDraft(null)} disabled={busy}>Cancel</button>
        <button type="submit" className="sales-cta" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      </div>
    </form>;
  } else if (organizationDetails) {
    organizationContent = <>
      <Details entries={organizationFields.map(([key, label]) => [label, organizationDetails[key]])}/>
      {organizationNotice && <p className="account-notice" role="status">{organizationNotice}</p>}
    </>;
  } else if (organizationLoadError) {
    organizationContent = <div className="workspace-error" role="alert">{organizationLoadError} <button type="button" className="qe-btn" onClick={() => {
      setOrganizationLoadError("");
      setOrganizationAttempt(attempt => attempt + 1);
    }}>Retry</button></div>;
  } else {
    organizationContent = <p role="status">Loading organization details…</p>;
  }

  return <div className="account-page">
    <header className="account-cover">
      <img src="/assets/siddaspace-mark.png" alt="" width="58" height="58"/>
      <div><h1>{organizationDetails?.name ?? organization.name}</h1><p>{organizationDetails?.address ?? organization.address.join(", ")}</p></div>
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
        {section === "user" && !user.isInternal && !draft && <button type="button" className="qe-btn" onClick={() => {
          setNotice("");
          setDraft({ fullName: user.fullName, mobileNumber: user.mobileNumber });
        }}>Edit profile</button>}
        {section === "organization" && user.role === "ADMIN" && organizationDetails && !organizationDraft &&
          <button type="button" className="qe-btn" onClick={() => {
            setOrganizationNotice("");
            setOrganizationSaveError("");
            setOrganizationDraft(organizationDetails);
          }}>Edit organization</button>}
      </div>
      <div className="account-profile-body">
        {section === "organization" ? organizationContent : draft ? <form className="account-edit" onSubmit={save}>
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
          <Details entries={user.isInternal ? [["Role", "Workspace admin"]] : [
            ["Full name", user.fullName], ["Email", user.email],
            ["Mobile number", /^\d{10}$/.test(user.mobileNumber) ? "+91 " + user.mobileNumber : user.mobileNumber],
            ["Role", user.isOwner ? "Workspace owner" : user.role === "ADMIN" ? "Workspace admin" : "Workspace member"],
          ]}/>
          {notice && <p className="account-notice" role="status">{notice}</p>}
        </>}
      </div>
    </section>
    {user.role === "ADMIN" && <>
      <AccountApprovals user={user}/>
      <LoginHistory/>
    </>}
    <InvoiceHistory {...history}/>
    {user.isOwner && !user.isInternal && <ResetRegisteredUsers/>}
  </div>;
}
