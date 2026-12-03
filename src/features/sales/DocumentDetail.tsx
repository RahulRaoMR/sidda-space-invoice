import { useState } from "react";
import { type SalesDocument } from "./model";
import "./editor.css";
import { ProposalPages } from "./ProposalPages";
import { EmailDocument } from "./EmailDocument";

type Props = {
  doc: SalesDocument;
  related?: { number: string; onOpen: () => void };
  onBack: () => void;
  onEdit: () => void;
  onConvert: () => Promise<void>;
  onStatus: (status: SalesDocument["status"]) => Promise<void>;
};

export function DocumentDetail({ doc, related, onBack, onEdit, onConvert, onStatus }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const invoice = doc.kind === "invoice";
  const editable = !invoice && doc.status !== "invoiced";

  const statuses: SalesDocument["status"][] = invoice ? ["unpaid", "paid"] : ["draft", "sent", "accepted"];
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await action(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update this document. Please try again."); }
    finally { setBusy(false); }
  }

  function printDocument() {
    const oldTitle = document.title;
    document.title = doc.number + " - " + doc.customer;
    try { window.print(); } finally { document.title = oldTitle; }
  }

  return <section className="qd">
    <div className="qd-controls">
      <button type="button" className="qe-btn" onClick={onBack}>← Back</button>
      <div className="qd-buttons">
        {related && <button type="button" className="qe-btn" onClick={related.onOpen}>View {invoice ? "quotation" : "invoice"} {related.number}</button>}
        {(editable || invoice) && <label className="qd-state">Status<select aria-label="Status" value={doc.status} disabled={busy} onChange={event => {
          const status = event.target.value as SalesDocument["status"];
          void run(() => onStatus(status));
        }}>{statuses.map(status => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></label>}
        {editable && <button type="button" className="qe-btn" disabled={busy} onClick={onEdit}>Edit quotation</button>}
        {editable && <button type="button" className="qe-btn" disabled={busy} onClick={() => void run(onConvert)}>Convert to invoice</button>}
        <EmailDocument key={doc.id} doc={doc} onPrint={printDocument}/>
        <button type="button" className="qe-btn qe-primary" onClick={printDocument}>Print / Save PDF</button>
      </div>
    </div>
    {error && <p className="qe-error" role="alert">{error}</p>}
    <ProposalPages doc={doc}/>
  </section>;
}
