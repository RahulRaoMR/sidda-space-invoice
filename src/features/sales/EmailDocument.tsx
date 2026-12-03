import { useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { SalesDocument } from "./model";

const providers = [
  { id: "gmail", label: "Gmail", url: "https://mail.google.com/mail/", subjectKey: "su" },
  { id: "outlook", label: "Outlook (work or school)", url: "https://outlook.office.com/mail/deeplink/compose", subjectKey: "subject" },
  { id: "outlook-personal", label: "Outlook.com (personal)", url: "https://outlook.live.com/mail/deeplink/compose", subjectKey: "subject" },
];

export function EmailDocument({ doc, onPrint }: { doc: SalesDocument; onPrint: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pdf, setPdf] = useState<File | null>(null);
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState("");
  const titleId = useId();
  const helpId = useId();
  const kind = doc.kind === "invoice" ? "Invoice" : "Quotation";
  const reference = doc.kind === "quotation" ? doc.reference || doc.number : doc.number;
  const subject = `Sidda Space ${kind} ${reference.replace(/\s+/g, " ")}`;
  const project = doc.project.trim() ? ` for ${doc.project.trim()}` : "";
  const body = [
    "Hello,", "",
    `Please find attached our ${kind.toLowerCase()} ${reference}${project}.`, "",
    "Please let us know if you have any questions.", "",
    "Best regards,", "Sidda Space",
  ].join("\r\n");
  const supportsShare = typeof navigator.share === "function" && typeof navigator.canShare === "function";
  const canSharePdf = !!pdf && supportsShare && navigator.canShare({ files: [pdf] });

  function selectPdf(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    setShareError("");
    if (!file) { setPdf(null); return; }
    if (!/\.pdf$/i.test(file.name) || file.size === 0) {
      event.currentTarget.value = "";
      setPdf(null);
      setShareError("Choose a non-empty PDF file.");
      return;
    }
    setPdf(file.type === "application/pdf" ? file : new File([file], file.name, {
      type: "application/pdf", lastModified: file.lastModified,
    }));
  }

  async function sharePdf() {
    if (!canSharePdf || !pdf || sharing) return;
    setShareError("");
    setSharing(true);
    try {
      await navigator.share({ files: [pdf], title: subject, text: body });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setShareError("The share menu could not open. Open an email draft and attach the PDF there.");
      }
    } finally {
      setSharing(false);
    }
  }

  function openDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const to = String(fields.get("recipient") ?? "").trim();
    const providerId = fields.get("provider");
    const provider = providers.find(option => option.id === providerId);

    if (provider) {
      const query = new URLSearchParams({ to, [provider.subjectKey]: subject, body });
      if (provider.id === "gmail") {
        query.set("view", "cm");
        query.set("fs", "1");
      }
      window.open(provider.url + "?" + query.toString().replace(/\+/g, "%20"), "_blank", "noopener,noreferrer");
    } else if (providerId === "default") {
      const query = new URLSearchParams({ subject, body }).toString().replace(/\+/g, "%20");
      window.location.href = `mailto:${encodeURIComponent(to).replace(/%40/g, "@")}?${query}`;
    } else {
      return;
    }
    dialog.current?.close();
  }

  return <>
    <button type="button" className="qe-btn" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>Email</button>
    <dialog className="qd-email-dialog" ref={dialog} aria-labelledby={titleId} aria-describedby={helpId}>
      <form onSubmit={openDraft}>
        <h2 id={titleId}>Email {kind.toLowerCase()}</h2>
        <section className="qd-pdf-share" aria-label="Share a downloaded PDF">
          <label>
            Downloaded PDF
            <input type="file" accept=".pdf,application/pdf" onChange={selectPdf} disabled={sharing}/>
          </label>
          {supportsShare && <button type="button" className="qe-btn" disabled={!canSharePdf || sharing} onClick={sharePdf}>
            {sharing ? "Opening share menu…" : "Share PDF with a mail app"}
          </button>}
          {canSharePdf && <p>Choose a mail app in the share menu to include the PDF.</p>}
          {pdf && !canSharePdf && <p role="status">File sharing is unavailable here. Attach <strong>{pdf.name}</strong> in your email draft.</p>}
          {shareError && <p className="qd-share-error" role="alert">{shareError}</p>}
        </section>
        <label>
          Email app
          <select name="provider" required defaultValue="">
            <option value="" disabled>Choose an email app</option>
            {providers.map(provider => <option key={provider.id} value={provider.id}>{provider.label}</option>)}
            <option value="default">Other / default mail app</option>
          </select>
        </label>
        <label>
          Recipient email (optional)
          <input name="recipient" type="email" maxLength={254} placeholder="customer@example.com" />
        </label>
        <p id={helpId}>For Gmail or Outlook on the web, use the paperclip in the draft to attach the downloaded PDF.</p>
        <div className="qd-email-actions">
          <button type="button" className="qe-btn" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className="qe-btn" onClick={() => { dialog.current?.close(); onPrint(); }}>Save PDF</button>
          <button type="submit" className="qe-btn qe-primary">Open email draft</button>
        </div>
      </form>
    </dialog>
  </>;
}
