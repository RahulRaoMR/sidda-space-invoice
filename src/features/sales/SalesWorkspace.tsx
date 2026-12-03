import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/context/AuthContext";
import { catalog } from "./catalog";
import { Editor } from "./Editor";
import { DocumentDetail } from "./DocumentDetail";
import { AccountPage } from "./AccountPage";
import { Icon } from "./Icon";
import { Overview, Records, NewQuote, docUrl, root } from "./Overview";
import { documentRequest, money, type DocumentInput, type SalesDocument, type Suggestion } from "./model";
import "./sales.css";

const navigation = [
  {label:"Dashboard", path:"", icon:"dashboard"},
  {label:"Quotations", path:"quotations", icon:"quotation"},
  {label:"Invoices", path:"invoices", icon:"invoice"},
  {label:"Item library", path:"library", icon:"library"},
];
const quoteStatuses = ["draft","sent","accepted","invoiced"], invoiceStatuses = ["unpaid","paid"];

function DocumentList({view, docs}: {view: string; docs: SalesDocument[]}) {
  const [search, setSearch] = useState("");
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const options = view === "quotations" ? quoteStatuses : view === "invoices" ? invoiceStatuses : [...quoteStatuses,...invoiceStatuses];
  const scoped = docs.filter(d => view === "documents" || view === (d.kind === "invoice" ? "invoices" : "quotations"));
  const matches = scoped.filter(d => (!status || status === d.status) && [d.customer,d.number,d.project].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const heading = view === "documents" ? "All documents" : view === "invoices" ? "Invoices" : "Quotations";
  return <><div className="workspace-heading"><div><h1>{heading}</h1><p>{scoped.length} {scoped.length === 1 ? "document" : "documents"}</p></div><NewQuote/></div>
    <section className="sales-panel"><div className="sales-filters"><label className="sales-search"><Icon name="search"/><input aria-label="Search documents" placeholder="Search customer, project or number" value={search} onChange={e => setSearch(e.target.value)}/></label>
    <select aria-label="Filter by status" value={status} onChange={e => setParams(e.target.value ? {status:e.target.value} : {})}><option value="">All statuses</option>{options.map(s => <option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></div>
    <Records docs={matches} empty={scoped.length ? "No matching documents." : view === "invoices" ? "Convert a saved quotation to create your first invoice." : "Create a quotation to get started."}/></section></>;
}

function Library({items}: {items: Suggestion[]}) {
  const [search, setSearch] = useState("");
  const matches = items.filter(i => (i.description + " " + i.section).toLowerCase().includes(search.trim().toLowerCase()));
  return <><div className="workspace-heading"><div><h1>Item library</h1><p>Reference rates and items from your saved quotations.</p></div><NewQuote/></div>
    <section className="sales-panel"><div className="sales-filters"><label className="sales-search"><Icon name="search"/><input aria-label="Search item library" placeholder="Search items or sections" value={search} onChange={e => setSearch(e.target.value)}/></label><span>{matches.length} items</span></div>
    {matches.length ? <div className="sales-table-wrap"><table className="sales-table library-table"><thead><tr><th>Item description</th><th>Section</th><th>Unit</th><th>Unit rate</th></tr></thead><tbody>{matches.map((i,n) => <tr key={n}><td>{i.description}</td><td>{i.section || "—"}</td><td>{i.unit}</td><td className="sales-money">{money(i.rate)}</td></tr>)}</tbody></table></div> : <div className="records-empty">No matching items.</div>}</section></>;
}

export function SalesWorkspace() {
  const {user, logout, updateProfile} = useAuth();
  const navigate = useNavigate();
  const [view = "", id, action] = (useParams()["*"] || "").split("/");
  const [docs, setDocs] = useState<SalesDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState("");
  const [reload, setReload] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  useEffect(() => {
    let current = true;
    setLoading(true); setFailure("");
    documentRequest<{documents: SalesDocument[]}>().then(r => {if (current) setDocs(r.documents);})
      .catch(e => {if (current) setFailure(e.message);})
      .finally(() => {if (current) setLoading(false);});
    return () => {current = false;};
  }, [user?.id,reload]);

  const suggestions = useMemo(() => {
    const unique = new Map<string,Suggestion>();
    for (const item of [...docs.filter(d => d.kind === "quotation").flatMap(d => d.items), ...catalog]) {
      const key = [item.description,item.section,item.unit].map(v => v.toLowerCase().trim()).join("|");
      if (!unique.has(key)) unique.set(key,item);
    }
    return Array.from(unique.values());
  },[docs]);
  const selected = docs.find(d => d.id === id && view === (d.kind === "invoice" ? "invoices" : "quotations"));
  const related = selected && docs.find(d => d.id === selected.sourceId || d.sourceId === selected.id);
  const merge = useCallback((doc: SalesDocument) => {
    setDocs(previous => [doc,...previous.filter(d => d.id !== doc.id)]);
  },[]);
  async function save(input: DocumentInput) {
    const {document} = await documentRequest<{document:SalesDocument}>(selected ? "/" + selected.id : "", selected ? "PUT" : "POST",input);
    merge(document); navigate(docUrl(document), {replace:true});
  }
  async function convert() {
    if (!selected) return;
    const {document} = await documentRequest<{document:SalesDocument}>("/" + selected.id + "/convert","POST");
    setDocs(prev => [document,...prev.filter(d => d.id !== document.id).map(d => d.id === selected.id ? {...d,status:"invoiced" as const} : d)]);
    navigate(docUrl(document));
  }
  async function status(next: SalesDocument["status"]) {
    if (!selected) return;
    const {document} = await documentRequest<{document:SalesDocument}>("/" + selected.id + "/status","PATCH",{status:next});
    merge(document);
  }
  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Could not log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }
  const isAccount = view === "account" && !id;
  const activeLabel = view === "account" ? "Account" : navigation.find(n => n.path === view)?.label || "Documents";
  const account = user?.fullName || "Account";
  const initials = account.split(/\s+/).slice(0,2).map(s => s.charAt(0)).join("").toUpperCase();
  let content;
  if (isAccount && user) content = <AccountPage user={user} documents={docs} loadingHistory={loading}
    historyError={failure} onRetryHistory={() => setReload(n => n + 1)} onUpdate={updateProfile}
    onLogout={handleLogout} loggingOut={loggingOut} logoutError={logoutError}/>;
  else if (loading) content = <p role="status">Loading your workspace…</p>;
  else if (failure) content = <div role="alert" className="sales-panel workspace-error">{failure} <button type="button" onClick={() => setReload(n => n+1)}>Retry</button></div>;
  else if (!view) content = <Overview docs={docs}/>;
  else if (view === "library") content = <Library items={suggestions}/>;
  else if (view === "quotations" && id === "new") content = <Editor key="new" suggestions={suggestions} onSave={save} onCancel={() => navigate(root+"/quotations")}/>;
  else if (selected && action === "edit" && selected.kind === "quotation" && selected.status !== "invoiced") content = <Editor key={id} initial={selected} suggestions={suggestions} onSave={save} onCancel={() => navigate(docUrl(selected))}/>;
  else if (selected) content = <DocumentDetail key={id} doc={selected} related={related && {number:related.number, onOpen:() => navigate(docUrl(related))}} onBack={() => navigate(root + "/" + view)} onEdit={() => navigate(docUrl(selected) + "/edit")} onConvert={convert} onStatus={status}/>;
  else if (!id && ["invoices","quotations","documents"].includes(view)) content = <DocumentList key={view} view={view} docs={docs}/>;
  else content = <section className="sales-panel workspace-error">Document not found. <Link to={root}>Return to dashboard</Link></section>;

  return <div className="sales-shell"><aside className="sales-sidebar">
    <Link className="studio-brand" to={root} aria-label="Sidda Space sales dashboard">
      <img className="studio-mark" src="/assets/siddaspace-mark.png" alt=""/>
      <img className="studio-wordmark" src="/assets/sidda-space-wordmark.png" alt="Sidda Space, Beyond Ideas"/>
    </Link>
    <nav aria-label="Sales workspace navigation">{navigation.map(n => <Link key={n.path} aria-current={n.path===view ? "page" : undefined} className={n.path === view ? "current" : ""} to={root + (n.path ? "/" + n.path : "")}><Icon name={n.icon}/>{n.label}</Link>)}</nav>
    <div className="account-block">
    <Link className="account-link" to={root + "/account"} aria-label={user?.isInternal ? "Open account" : "Open account for " + account} aria-current={view === "account" ? "page" : undefined}>
      <span className="user-avatar" aria-hidden="true">{initials}</span>
      <span className="account-name"><strong>{account}</strong><small>{user?.isOwner && !user.isInternal ? "Workspace owner" : user?.role === "ADMIN" ? "Workspace admin" : "Workspace member"}</small></span>
    </Link>
    <button type="button" className="logout-action" aria-label="Log out from sidebar" title="Log out" onClick={handleLogout} disabled={loggingOut}><Icon name="logout" size={16}/></button></div>
    {logoutError && !isAccount && <p role="alert">{logoutError}</p>}</aside>
    <div className="sales-main"><header className="sales-topbar"><div><Icon name="brief" size={16}/><span>Workspace</span><span className="crumb-separator">/</span><strong>{activeLabel}</strong></div><span className="workspace-date"><Icon name="date" size={15}/>{new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"})}</span></header>
    <main className="sales-content">{content}</main></div></div>;
}
