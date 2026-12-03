import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { detailEntries, detailMarker, gstBreakdown, lineTotal, money, today, totals, type DocumentInput, type GstTreatment, type LineItem, type SalesDocument, type Suggestion } from "./model";
import "./editor.css";

type Props = {
  initial?: SalesDocument;
  suggestions: Suggestion[];
  onSave: (input: DocumentInput) => Promise<void>;
  onCancel: () => void;
};

type Row = Omit<LineItem, "quantity" | "rate" | "accessories" | "specifications"> & {
  key: number;
  quantity: string;
  rate: string;
  accessories: string[];
  specifications: string[];
};
const detailLimit = 4000;
const gstRatePresets = [0, 0.25, 1, 1.5, 3, 5, 12, 18, 28, 40];
function detailRows(value?: string) {
  const entries = detailEntries(value);
  return entries.length ? entries : [""];
}
const detailText = (entries: string[]) => entries.map(entry => entry.trim()).filter(Boolean).join("\n");
const emptyRow = (key: number): Row => ({
  key, description: "", section: "", quantity: "1", unit: "Nos", rate: "", accessories: [""], specifications: [""],
});
const asItem = ({ description, dimensions, accessories, specifications, section, quantity, unit, rate }: Row): LineItem => ({
  dimensions: dimensions?.trim(), accessories: detailText(accessories), specifications: detailText(specifications),
  description: description.trim(), section: section.trim(), quantity: Number(quantity), unit: unit.trim(), rate: Number(rate),
});

function LetteredRows({ heading, name, entries, onChange }: {
  heading: string;
  name: string;
  entries: string[];
  onChange: (entries: string[]) => void;
}) {
  const fields = useRef<(HTMLTextAreaElement | null)[]>([]);
  const nextFocus = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (nextFocus.current !== null) {
      fields.current[nextFocus.current]?.focus();
      nextFocus.current = null;
    }
  }, [entries]);

  function addRow(index: number) {
    if (entries[index] === "") {
      fields.current[index]?.focus();
      return;
    }
    nextFocus.current = index + 1;
    onChange([...entries.slice(0, index + 1), "", ...entries.slice(index + 1)]);
  }

  function removeRow(index: number) {
    nextFocus.current = Math.min(index, Math.max(0, entries.length - 2));
    onChange(entries.length === 1 ? [""] : entries.filter((_, entryIndex) => entryIndex !== index));
  }

  return <fieldset className="qe-lettered-list">
    <legend>{heading}</legend>
    {entries.map((entry, index) => {
      const marker = detailMarker(index);
      return <div className="qe-lettered-row" key={index}>
        <span className="qe-lettered-marker" aria-hidden="true">{marker}</span>
        <textarea
          ref={element => { fields.current[index] = element; }}
          aria-label={name + " " + marker}
          value={entry}
          rows={1}
          maxLength={detailLimit}
          placeholder={"Enter " + name.toLowerCase()}
          onChange={event => {
            const lines = event.target.value.split(/\r?\n/);
            if (lines.length > 1) nextFocus.current = index + lines.length - 1;
            onChange([...entries.slice(0, index), ...lines, ...entries.slice(index + 1)]);
          }}
          onKeyDown={event => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (fields.current[index + 1]) fields.current[index + 1]?.focus();
            else if (entry.trim()) addRow(index);
          }}
        />
        <button type="button" className="qe-remove" aria-label={"Remove " + name.toLowerCase() + " " + marker}
          disabled={entries.length === 1 && !entry} onClick={() => removeRow(index)}>Remove</button>
      </div>;
    })}
    <button type="button" className="qe-btn qe-add-detail" onClick={() => addRow(entries.length - 1)}>+ Add {name.toLowerCase()}</button>
  </fieldset>;
}

function SuggestionList({ suggestions, onSelect }: { suggestions: Suggestion[]; onSelect: (item: Suggestion) => void }) {
  if (!suggestions.length) return <p className="qe-no-results">No matching items. You can enter the description manually.</p>;
  return <ul className="qe-suggestions">
    {suggestions.map((item, index) => <li key={index}><button type="button" onClick={() => onSelect(item)}>
      <span>{item.description}<small>{item.section || "General"}</small></span>
      <span className="qe-suggestion-rate">{money(item.rate)}<small>per {item.unit}</small></span>
    </button></li>)}
  </ul>;
}

function matches(item: Suggestion, query: string) {
  const text = (item.description + " " + item.section + " " + item.unit).toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(word => text.includes(word));
}

export function Editor({ initial, suggestions, onSave, onCancel }: Props) {
  const [customer, setCustomer] = useState(initial?.customer ?? "");
  const [customerContact, setCustomerContact] = useState(initial?.customerContact ?? "");
  const [customerPhone, setCustomerPhone] = useState(initial?.customerPhone ?? "");
  const [customerGstin, setCustomerGstin] = useState(initial?.customerGstin ?? "");
  const [reference, setReference] = useState(initial?.reference ?? "");
  const [includeStamp, setIncludeStamp] = useState(initial?.includeStamp ?? false);
  const [address, setAddress] = useState(initial?.address ?? "");
  const [project, setProject] = useState(initial?.project ?? "");
  const [date, setDate] = useState(initial?.date ?? today());
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const initialTaxRate = initial?.taxRate ?? 18;
  const [taxRateOption, setTaxRateOption] = useState(gstRatePresets.includes(initialTaxRate) ? String(initialTaxRate) : "custom");
  const [customTaxRate, setCustomTaxRate] = useState(String(initialTaxRate));
  const [gstTreatment, setGstTreatment] = useState<GstTreatment | "">(initial?.gstTreatment ?? "");
  const [rows, setRows] = useState<Row[]>(() => initial?.items.map((item, key) =>
    ({ ...item, key, quantity: String(item.quantity), rate: String(item.rate),
      accessories: detailRows(item.accessories), specifications: detailRows(item.specifications) })) ?? [emptyRow(0)]);
  const nextKey = useRef(rows.length);
  const [showCatalog, setShowCatalog] = useState(false);
  const [query, setQuery] = useState("");
  const [activeRow, setActiveRow] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const catalogId = useId();
  const taxRate = Number(taxRateOption === "custom" ? customTaxRate : taxRateOption);
  const gstRequired = taxRate > 0;
  const legacyGst = !!initial && !initial.gstTreatment && initial.taxRate > 0;
  const selectedTreatment = gstRequired && gstTreatment ? gstTreatment : null;
  const summary = totals(rows.map(asItem), taxRate, selectedTreatment);

  function updateRow(key: number, patch: Partial<Row>) {
    setRows(prev => prev.map(row => row.key === key ? { ...row, ...patch } : row));
  }
  function chooseItem(item: Suggestion, key: number) {
    updateRow(key, {
      description: item.description,
      dimensions: item.dimensions ?? "",
      accessories: detailRows(item.accessories),
      specifications: detailRows(item.specifications),
      section: item.section,
      unit: item.unit,
      rate: String(item.rate),
    });
    setActiveRow(null);
  }
  function addCatalogItem(item: Suggestion) {
    const blank = rows.find(row => !row.description.trim() && !row.rate && !row.section.trim() &&
      !row.dimensions?.trim() && !detailText(row.accessories) && !detailText(row.specifications));
    if (blank) chooseItem(item, blank.key);
    else setRows([...rows, { ...item, key: nextKey.current++, rate: String(item.rate), quantity: "1",
      accessories: detailRows(item.accessories), specifications: detailRows(item.specifications) }]);
    setShowCatalog(false);
    setQuery("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");
    if (!customer.trim()) { setError("Enter a customer name."); return; }
    const items = rows.map(asItem);
    const invalid = items.findIndex(item => !item.description || !item.unit);
    if (invalid !== -1) { setError("Enter a description and unit for item " + (invalid + 1) + "."); return; }
    const longDetails = items.findIndex(item => (item.accessories?.length ?? 0) > detailLimit ||
      (item.specifications?.length ?? 0) > detailLimit);
    if (longDetails !== -1) {
      setError("Keep accessories and specifications to 4,000 characters per section for item " + (longDetails + 1) + ".");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        customer: customer.trim(), customerContact: customerContact.trim(), customerPhone: customerPhone.trim(), customerGstin: customerGstin.trim(),
        reference: reference.trim(), includeStamp, address: address.trim(), project: project.trim(),
        date, notes: notes.trim(), taxRate, gstTreatment: selectedTreatment, items,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save the quotation. Please try again.");
    } finally { setSaving(false); }
  }

  return <form className="qe" onSubmit={submit}>
    <header className="qe-heading">
      <h1>{initial ? "Edit quotation" : "New quotation"}</h1>
      {initial && <span className="qe-ref">{initial.number}</span>}
    </header>
    <fieldset disabled={saving} className="qe-fields">
      <section className="qe-card">
        <h2>Customer &amp; project</h2>
        <div className="qe-form-grid">
          <label>Customer name<input required autoComplete="organization" value={customer} maxLength={300} onChange={e => setCustomer(e.target.value)} placeholder="Company or customer name" /></label>
          <label>Quotation date<input required type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
          <label>Contact person<input autoComplete="name" value={customerContact} maxLength={300} onChange={e => setCustomerContact(e.target.value)} placeholder="Customer point of contact" /></label>
          <label>Contact phone<input type="tel" autoComplete="tel" value={customerPhone} maxLength={80} onChange={e => setCustomerPhone(e.target.value)} /></label>
          <label>Customer GSTIN<input value={customerGstin} maxLength={50} onChange={e => setCustomerGstin(e.target.value)} /></label>
          <label>Proposal reference / PI number<input value={reference} maxLength={100} onChange={e => setReference(e.target.value)} placeholder="Leave blank to use the quotation number" /></label>
          <label>Project<input value={project} maxLength={500} onChange={e => setProject(e.target.value)} placeholder="Project or site name" /></label>
          <label>Customer address<textarea rows={1} value={address} maxLength={2000} onChange={e => setAddress(e.target.value)} placeholder="Billing or site address" /></label>
        </div>
      </section>
      <section className="qe-card qe-items">
        <div className="qe-section-title"><h2>Line items</h2>
          <button type="button" className="qe-btn" aria-expanded={showCatalog} aria-controls={catalogId} disabled={rows.length >= 500} onClick={() => { setShowCatalog(!showCatalog); setActiveRow(null); }}>Browse suggestions</button>
        </div>
        {showCatalog && <div className="qe-catalog" id={catalogId} onKeyDown={e => { if (e.key === "Escape") setShowCatalog(false); }}>
          <label>Search items<input autoFocus type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by item, section or unit" /></label>
          <SuggestionList suggestions={suggestions.filter(item => matches(item, query))} onSelect={addCatalogItem} />
        </div>}
        {rows.map((row, index) => {
          const found = activeRow === row.key && row.description.trim().length > 1
            ? suggestions.filter(item => matches(item, row.description)).slice(0, 5) : [];
          return <div key={row.key} className="qe-line">
            <div className="qe-line-heading"><h3>Item {String(index + 1).padStart(2, "0")}</h3>
              <button type="button" className="qe-remove" aria-label={"Remove item " + (index + 1)} disabled={rows.length === 1} onClick={() => setRows(rows.filter(r => r.key !== row.key))}>Remove</button>
            </div>
            <div className="qe-desc-wrap" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setActiveRow(null); }} onKeyDown={event => { if (event.key === "Escape") setActiveRow(null); }}>
              <label>Description<textarea aria-label="Description" required maxLength={4000} value={row.description} rows={2} placeholder="Describe the work or type to find an item" onChange={e => { updateRow(row.key, { description: e.target.value }); setActiveRow(row.key); }} /></label>
              {found.length > 0 && <div className="qe-inline-results"><SuggestionList suggestions={found} onSelect={item => chooseItem(item, row.key)} /></div>}
            </div>
            <details className="qe-specs" open>
              <summary>Dimensions, accessories &amp; specifications</summary>
              <div className="qe-spec-fields">
                <label>Dimensions<input value={row.dimensions ?? ""} maxLength={500} onChange={e => updateRow(row.key, { dimensions: e.target.value })} placeholder="Length × height × depth, with units" /></label>
                <LetteredRows heading="Accessories" name="Accessory" entries={row.accessories}
                  onChange={accessories => updateRow(row.key, { accessories })}/>
                <LetteredRows heading="Specifications & Brands" name="Specification" entries={row.specifications}
                  onChange={specifications => updateRow(row.key, { specifications })}/>
              </div>
            </details>
            <div className="qe-measures">
              <label>Section<input value={row.section} maxLength={200} onChange={e => updateRow(row.key, { section: e.target.value })} placeholder="e.g. Civil works" /></label>
              <label>Quantity<input required type="number" step="0.001" min="0.001" max="1000000" value={row.quantity} onChange={e => updateRow(row.key, { quantity: e.target.value })} /></label>
              <label>Unit<input required value={row.unit} maxLength={50} onChange={e => updateRow(row.key, { unit: e.target.value })} /></label>
              <label>Rate (₹)<input required type="number" min="0" max="1000000000" step="0.01" value={row.rate} placeholder="0.00" onChange={e => updateRow(row.key, { rate: e.target.value })} /></label>
              <div className="qe-line-amount"><span>Amount</span><strong>{money(lineTotal(asItem(row)))}</strong></div>
            </div>
          </div>;
        })}
        <button type="button" className="qe-btn qe-add" disabled={rows.length >= 500} onClick={() => setRows([...rows, emptyRow(nextKey.current++)])}>+ Add line item</button>
      </section>
      <div className="qe-bottom">
        <section className="qe-card"><h2>Notes &amp; terms</h2><label><span className="qe-sr-only">Customer-facing notes and terms</span><textarea value={notes} rows={5} maxLength={12000} onChange={e => setNotes(e.target.value)} placeholder="Add payment terms, exclusions or delivery details for the customer" /></label></section>
        <section className="qe-card qe-totals"><h2>Quotation total</h2>
          <div className="qe-gst-options">
            <label>GST (%)<select aria-label="GST rate in percent" value={taxRateOption} onChange={event => {
              if (event.target.value === "custom") setCustomTaxRate(String(taxRate));
              setTaxRateOption(event.target.value);
            }}>
              {gstRatePresets.map(rate => <option key={rate} value={rate}>{rate}%{rate === 0 ? " (No GST charged)" : ""}</option>)}
              <option value="custom">Custom rate</option>
            </select></label>
            <label>GST type<select aria-label="GST type" value={selectedTreatment ?? ""} required={gstRequired && !legacyGst}
              disabled={!gstRequired} onChange={event => setGstTreatment(event.target.value as GstTreatment | "")}>
              <option value="" disabled={gstRequired && !legacyGst}>{legacyGst && gstRequired ? "GST total only" : gstRequired ? "Select GST type" : "No GST charged"}</option>
              <option value="CGST_SGST">CGST + SGST (intra-state)</option>
              <option value="CGST_UTGST">CGST + UTGST (applicable UTs)</option>
              <option value="IGST">IGST (inter-state / imports)</option>
            </select></label>
            {taxRateOption === "custom" && <label>Custom GST (%)<input required type="number" inputMode="decimal"
              min="0" max="100" step="0.01" value={customTaxRate} onChange={event => setCustomTaxRate(event.target.value)}/></label>}
          </div>
          <div><span>Subtotal</span><strong>{money(summary.subtotal)}</strong></div>
          {gstBreakdown(taxRate, summary.tax, selectedTreatment).map(({ name, rate, amount }) =>
            <div key={name}><span>{name} {rate}%</span><strong>{money(amount)}</strong></div>)}
          <div className="qe-grand"><span>Total</span><strong>{money(summary.total)}</strong></div>
        </section>
      </div>
      <label className="qe-stamp-option"><input type="checkbox" checked={includeStamp} onChange={e => setIncludeStamp(e.target.checked)} />Include company signature stamp</label>
      {error && <p className="qe-error" role="alert">{error}</p>}
      <footer className="qe-actions"><button type="button" className="qe-btn" onClick={onCancel}>Cancel</button><button type="submit" className="qe-btn qe-primary">{saving ? "Saving…" : "Save quotation"}</button></footer>
    </fieldset>
  </form>;
}
