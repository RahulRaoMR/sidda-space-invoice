import { useState } from "react";
import { Link } from "react-router-dom";
import { dateLabel, money, type SalesDocument } from "./model";
import { Icon } from "./Icon";

export const root = "/dashboard";
export const docUrl = (doc: SalesDocument) => root + "/" + (doc.kind === "quotation" ? "quotations" : "invoices") + "/" + doc.id;
const sum = (documents: SalesDocument[]) => documents.reduce((n, d) => n + Math.round(d.total * 100), 0) / 100;

export function NewQuote() {
  return <Link className="sales-cta" to={root + "/quotations/new"}><Icon name="plus" size={16}/>New quotation</Link>;
}

export function Records({docs, empty}: {docs: SalesDocument[]; empty: string}) {
  return docs.length ? <div className="sales-table-wrap"><table className="sales-table">
    <thead><tr><th>Document</th><th>Customer / project</th><th>Date</th><th>Status</th><th>Amount</th><th aria-label="View document"/></tr></thead>
    <tbody>{docs.map(d => <tr key={d.id}>
      <td><Link className="record-id" to={docUrl(d)}><Icon name={d.kind}/>{d.number}</Link></td>
      <td><strong>{d.customer}</strong>{d.project && <small>{d.project}</small>}</td><td>{dateLabel(d.date)}</td>
      <td><span className={"sales-status status-" + d.status}>{d.status}</span></td><td className="sales-money">{money(d.total)}</td>
      <td><Link to={docUrl(d)} aria-label={"View " + d.number}><Icon name="chevron" size={14}/></Link></td>
    </tr>)}</tbody></table></div> : <div className="records-empty"><Icon name="quotation" size={26}/><span>{empty}</span></div>;
}

function SalesActivity({docs}: {docs: SalesDocument[]}) {
  const [months, setMonths] = useState(6);
  const now = new Date();
  const points = Array.from({length: months}, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1);
    const month = date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
    const matches = docs.filter(d => d.date.startsWith(month));
    return {month: date.toLocaleDateString("en-IN", {month:"short"}), label: date.toLocaleDateString("en-IN", {month:"long", year:"numeric"}),
      quotation: sum(matches.filter(d => d.kind === "quotation")), invoice: sum(matches.filter(d => d.kind === "invoice"))};
  });
  const largest = Math.max(...points.map(p => Math.max(p.quotation,p.invoice)));
  const scale = largest > 0 ? 10 ** Math.floor(Math.log10(largest)) : 1;
  const ceiling = largest ? Math.ceil(largest / scale) * scale : 0;
  const compact = new Intl.NumberFormat("en-IN", {notation: "compact", maximumFractionDigits: 1});
  return <section className="sales-panel activity-panel"><div className="panel-heading"><h2>Sales activity</h2>
    <select aria-label="Sales activity period" value={months} onChange={e => setMonths(Number(e.target.value))}><option value={6}>Last 6 months</option><option value={3}>Last 3 months</option><option value={12}>Last 12 months</option></select></div>
    <div className="sales-legend"><span>Quotation value</span><span>Invoice value</span></div>
    <div className="sales-plot"><div className="axis-labels">{[1,.75,.5,.25,0].map(f => <span key={f}>{ceiling ? "₹" + compact.format(ceiling*f) : f === 0 ? "₹0" : ""}</span>)}</div>
      <div className="bars-area">{!largest && <div className="plot-empty">No activity in this period</div>}
        {points.map(p => <div className="bars-group" key={p.label} aria-label={p.label + ": quotations " + money(p.quotation) + ", invoices " + money(p.invoice)} title={p.label + " · Quotations " + money(p.quotation) + " · Invoices " + money(p.invoice)}>
          <i style={{height: (ceiling ? p.quotation/ceiling*100 : 0) + "%"}}/><i style={{height: (ceiling ? p.invoice/ceiling*100 : 0) + "%"}}/>
          <small>{p.month}</small></div>)}</div></div>
  </section>;
}

export function Overview({docs}: {docs: SalesDocument[]}) {
  const quotes = docs.filter(d => d.kind === "quotation"), invoices = docs.filter(d => d.kind === "invoice");
  const unpaid = invoices.filter(d => d.status === "unpaid"), paid = invoices.filter(d => d.status === "paid");
  const metrics = [
    {label:"Total sales", value:money(sum(invoices)), note:invoices.length + (invoices.length === 1 ? " invoice issued" : " invoices issued"), icon:"trend", path:"invoices", tone:"copper"},
    {label:"Outstanding", value:money(sum(unpaid)), note:unpaid.length + (unpaid.length === 1 ? " unpaid invoice" : " unpaid invoices"), icon:"balance", path:"invoices?status=unpaid", tone:"amber"},
    {label:"Collected", value:money(sum(paid)), note:paid.length + (paid.length === 1 ? " paid invoice" : " paid invoices"), icon:"invoice", path:"invoices?status=paid", tone:"sage"},
    {label:"Quotations", value:String(quotes.length), note:money(sum(quotes)) + " quoted", icon:"quotation", path:"quotations", tone:"slate"},
  ];
  return <>
    <div className="workspace-heading"><div><h1>Sales dashboard</h1><p>Track your quotations, invoices and collections.</p></div><NewQuote/></div>
    <div className="sales-metrics">{metrics.map(m => <Link to={root + "/" + m.path} className={"metric metric-" + m.tone} key={m.label}>
      <span className="metric-title"><span className="metric-icon"><Icon name={m.icon} size={17}/></span>{m.label}</span><strong>{m.value}</strong><small>{m.note}</small></Link>)}</div>
    <div className="dashboard-charts"><SalesActivity docs={docs}/>
      <section className="sales-panel pipeline-panel"><div className="panel-heading"><h2>Quotation pipeline</h2><Icon name="quotation"/></div>
        {(["draft","sent","accepted","invoiced"] as const).map(status => {
          const matches = quotes.filter(q => q.status === status);
          return <Link className="pipeline-row" key={status} to={root + "/quotations?status=" + status}>
            <span className={"pipeline-dot status-" + status}/><span className="stage-name">{status}</span><b>{matches.length}</b><span>{money(sum(matches))}</span></Link>;
        })}<Link className="text-action" to={root + "/quotations"}>View quotations <Icon name="arrow" size={14}/></Link></section></div>
    <section className="sales-panel"><div className="panel-heading"><h2>Recent documents</h2><Link className="text-action" to={root + "/documents"}>View all <Icon name="arrow" size={14}/></Link></div>
      <Records docs={docs.slice(0,5)} empty="Your saved quotations and invoices will appear here."/></section>
  </>;
}
