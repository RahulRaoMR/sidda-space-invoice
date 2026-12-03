import { useLayoutEffect, useRef, useState } from "react";
import { detailEntries, detailMarker, gstBreakdown, lineTotal, type LineItem, type SalesDocument } from "./model";
import { organization } from "./organization";
import "./proposal.css";

const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const sheetWidth = 210 * 96 / 25.4;
const sheetHeight = 297 * 96 / 25.4;
const printNumber = (value: number) => numberFormat.format(value);
type Page = {
  start: number; end: number; closing: boolean;
  longDescription?: string; continued?: boolean;
  notes?: string; showTotals?: boolean; showSign?: boolean;
};

function PageNumber({number}: {number:number}) {
  return <span className="pp-page-number" aria-label={"Page " + number}>{number}</span>;
}

function Cover({ doc }: { doc: SalesDocument }) {
  return <section className="pp-sheet pp-cover" aria-label="Proposal cover">
    <img alt="Sidda Space, Beyond Ideas. Interior design proposal cover." src="/assets/proposal/cover-template.svg"/>
    <div className="pp-cover-title">Proposal for Interiors</div>
    <div className="pp-cover-customer" style={{fontSize: doc.customer.length > 75 ? "9.5pt" : undefined}}>{doc.customer}</div>
    <div className="pp-cover-address">{doc.address}</div>
    <div className="pp-cover-project" style={{fontSize: doc.project.length > 65 ? "14pt" : undefined}}>{doc.project}</div>
    <PageNumber number={1}/>
  </section>;
}

function Letterhead({doc}: { doc: SalesDocument }) {
  const invoice = doc.kind === "invoice";
  const [year,month,day] = doc.date.split("-");
  return <header className="pp-letterhead">
    <div className="pp-business">
      <div><strong>{organization.name.toUpperCase()}</strong><br/>{organization.address[0]}<br/>
        {organization.address[1]}<br/>
        <strong>GST IN&nbsp; - &nbsp; {organization.gstin}</strong><br/>{organization.website}<br/>MSME # : {organization.msme}
      </div>
      <img alt="Sidda Space, Beyond Ideas" src="/assets/proposal/brand-logo.png"/>
    </div>
    <div className="pp-project-title">{invoice && "Invoice · "}{doc.customer}{doc.project && " - " + doc.project}</div>
    <div className="pp-meta">
      <div><b>Customer : {doc.customer}</b>
        {doc.address && <div className="pp-address">Address&nbsp; : {doc.address}</div>}
        {doc.customerGstin && <div>GST IN: &nbsp;{doc.customerGstin}</div>}
        {doc.customerContact && <div>POC : {doc.customerContact}</div>}
      </div>
      <div><div>{invoice ? "Invoice No" : "PI No"} : {invoice ? doc.number : doc.reference || doc.number}</div>
        {invoice && doc.reference && <div>PI No : {doc.reference}</div>}
        {invoice && <div>Payment : {doc.status === "paid" ? "Paid" : "Unpaid"}</div>}
        <div>Date&nbsp; : {day}/{month}/{year}</div>
        <div>Email : {organization.email}</div><div>Off # : {organization.phone}</div>{doc.customerPhone && <div>POC # : {doc.customerPhone}</div>}
      </div>
    </div>
  </header>;
}

function DetailList({ heading, value }: {heading:string; value?:string}) {
  const entries = detailEntries(value);
  if (!entries.length) return null;
  return <><h3>{heading}</h3><ol>{entries.map((entry,index) => <li key={index}>{entry}</li>)}</ol></>;
}

function ItemTable({ doc, page }: { doc: SalesDocument; page: Page }) {
  const {start, end, longDescription, continued} = page;
  return <table className="pp-boq" aria-label="Bill of quantities">
    <colgroup>{[4.3,62.8,6.8,6.3,7.7,12.1].map((width,index) => <col key={index} style={{width:width+"%"}}/>)}</colgroup>
    <thead><tr>{["#", "PRODUCT / SERVICE", "UOM", "QTY", "COST", "TOTAL"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
    <tbody>{doc.items.slice(start,end).map((item:LineItem,index) => {
      const [heading, ...details] = item.description.split(/\r?\n/);
      return <tr key={start+index}><td>{start+index+1}</td><td className="pp-description">{longDescription !== undefined ? <p>{longDescription}</p> : <><b>{heading}</b>
        {details.length > 0 && <p>{details.join("\n")}</p>}
        {item.dimensions && <p>Dimensions - &nbsp; {item.dimensions}</p>}
        <DetailList heading="Accessories" value={item.accessories}/>
        <DetailList heading="Specifications & Brands" value={item.specifications}/>
      </>}</td><td>{!continued && item.unit}</td><td>{!continued && item.quantity.toLocaleString("en-US",{maximumFractionDigits:3})}</td><td>{!continued && printNumber(item.rate)}</td><td>{!continued && printNumber(lineTotal(item))}</td></tr>;
    })}</tbody>
  </table>;
}

function Closing({doc,page}: {doc:SalesDocument;page:Page}) {
  const notes = page.notes ?? doc.notes;
  return <div className="pp-closing">
    {page.showTotals !== false && <dl className="pp-totals">
      <div><dt>Total Cost (EX GST)</dt><dd>{printNumber(doc.subtotal)}</dd></div>
      {gstBreakdown(doc.taxRate, doc.tax, doc.gstTreatment).map(({ name, rate, amount }) =>
        <div key={name}><dt>{name} {rate}%</dt><dd>{printNumber(amount)}</dd></div>)}
      <div><dt>Total Cost (INC GST)</dt><dd>{printNumber(doc.total)}</dd></div>
    </dl>}
    {notes && <section className="pp-notes"><h3>Notes &amp; terms</h3><p>{notes}</p></section>}
    {page.showSign !== false && <div className="pp-signoff">
      <p>We truly value your continued support and look forward to executing the project successfully.</p>
      <div className="pp-signatories">
        <div className="pp-contact">Best Regards<br/>Yashas S<br/>Executive Curator<br/>Team Sidda<br/>+91 6364309878<br/>Yashas@siddaspace.com<br/>www.siddaspace.com</div>
        <div className="pp-signature"><span>Customer signature<br/>with date</span></div>
        <div className="pp-signature">{doc.includeStamp && <img src="/assets/proposal/company-stamp.png" alt="Sidda Space company stamp"/>}<span>Authorised Signature<br/>Siddaspace</span></div>
      </div>
    </div>}
  </div>;
}

function BodySheet({ doc, page, number }: {doc:SalesDocument; page:Page; number?:number}) {
  return <section className="pp-sheet pp-body">
    <Letterhead doc={doc}/>
    <ItemTable doc={doc} page={page}/>
    {page.closing && <Closing doc={doc} page={page}/>}
    {number && <PageNumber number={number}/>}
  </section>;
}

// Keep individual items intact whenever they fit on an A4 body page.
function fitText(text: string, fits: (part: string) => boolean) {
  if (fits(text)) return text.length;
  let low = 0, high = text.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(text.slice(0,middle))) low = middle;
    else high = middle - 1;
  }
  if (low < 2) return Math.max(1,low);
  const lastSpace = text.slice(0,low).search(/\s+\S*$/);
  return lastSpace > low * 0.75 ? lastSpace + 1 : low;
}

function paginate(probe: HTMLDivElement, room: number, doc: SalesDocument): Page[] {
  const result: Page[] = [];
  const rows = Array.from(probe.querySelectorAll<HTMLTableRowElement>("tbody tr"));
  let start = 0, used = 0;
  for (const [index,row] of rows.entries()) {
    const height = row.getBoundingClientRect().height;
    if (index > start && used + height > room) {
      result.push({start,end:index,closing:false});
      start=index; used=0;
    }
    if (height <= room) { used += height; continue; }

    // For an exceptionally long item, measure plain-text continuations at
    // the same width as the printed description. Charge the item only once.
    const item = doc.items[index];
    const listText = (heading: string, value?: string) => {
      const entries = detailEntries(value);
      return entries.length ? [heading, ...entries.map((entry, i) => detailMarker(i) + " " + entry)].join("\n") : "";
    };
    let text = [item.description,item.dimensions && "Dimensions\n" + item.dimensions,listText("Accessories",item.accessories),
      listText("Specifications & Brands",item.specifications)].filter(Boolean).join("\n\n");
    const sample = row.cloneNode(true) as HTMLTableRowElement;
    const paragraph = document.createElement("p");
    sample.cells[1].replaceChildren(paragraph);
    row.parentElement!.append(sample);
    let continued = false;
    while (text.length) {
      const count = fitText(text, part => {paragraph.textContent = part; return sample.offsetHeight + 8 <= room;});
      result.push({start:index,end:index+1,closing:false,longDescription:text.slice(0,count),continued});
      text = text.slice(count);
      continued=true;
    }
    sample.remove();
    start=index+1; used=0;
  }

  const footer = probe.querySelector<HTMLElement>(".pp-closing")!;
  const footerHeight = footer.getBoundingClientRect().height;
  if (start < rows.length && used + footerHeight <= room) {
    result.push({start,end:rows.length,closing:true});
    return result;
  }
  if (start < rows.length) result.push({start,end:rows.length,closing:false});
  const closing:Page = {start:rows.length,end:rows.length,closing:true};
  if (footerHeight <= room || !doc.notes) return [...result,closing];

  // Long terms continue across as many letterheaded pages as required.
  const sample = footer.cloneNode(true) as HTMLElement;
  footer.parentElement!.append(sample);
  const value = sample.querySelector<HTMLElement>(".pp-notes p")!;
  const sum = sample.querySelector<HTMLElement>(".pp-totals")!;
  const sign = sample.querySelector<HTMLElement>(".pp-signoff")!;
  sign.hidden = true;
  let remaining = doc.notes, first = true;
  while (remaining) {
    sum.hidden = !first;
    const count = fitText(remaining, part => {value.textContent=part;return sample.offsetHeight <= room;});
    const notes = remaining.slice(0,count);
    result.push({...closing,notes,showTotals:first,showSign:false});
    remaining=remaining.slice(count);
    first=false;
  }
  value.textContent = result[result.length-1].notes ?? "";
  sign.hidden = false;
  if (sample.offsetHeight <= room) result[result.length-1].showSign = true;
  else result.push({...closing,notes:"",showTotals:false});
  sample.remove();
  return result;
}

export function ProposalPages({doc}: {doc:SalesDocument}) {
  const holder = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const [zoom,setZoom] = useState(1);
  const [pages,setPages] = useState<Page[]>([{start:0,end:doc.items.length,closing:true}]);

  useLayoutEffect(() => {
    const preview = holder.current;
    const probe = measure.current;
    if (!preview || !probe) return;
    const sizePreview = () => setZoom(Math.min(1, preview.clientWidth / sheetWidth));
    // Measure at physical A4 width. Screen zoom never affects pagination.
    const sizePages = () => {
      if (!probe.getClientRects().length || !probe.offsetWidth) return;
      const page = probe.querySelector<HTMLElement>(".pp-body")!;

      const tableHead = probe.querySelector("thead")!.getBoundingClientRect();

      const room = sheetHeight - (tableHead.bottom - page.getBoundingClientRect().top) - 28;

      const next = paginate(probe,Math.max(100,room - 8),doc);
      setPages(prev => JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
    };
    sizePreview();
    sizePages();
    const widthObserver = new ResizeObserver(sizePreview);
    const contentObserver = new ResizeObserver(sizePages);
    widthObserver.observe(preview);
    contentObserver.observe(probe);
    return () => {widthObserver.disconnect(); contentObserver.disconnect();};
  },[doc]);

  return <article ref={holder} className="pp-preview" aria-label={(doc.kind === "invoice" ? "Invoice " : "Quotation ")+doc.number}>
    <div className="pp-probe" aria-hidden="true" ref={measure}><BodySheet doc={doc} page={{start:0,end:doc.items.length,closing:true}}/></div>
    <div className="pp-pages" style={{zoom}}>
      {doc.kind === "quotation" && <Cover doc={doc}/>}
      {pages.map((page,index) => <BodySheet key={index} doc={doc} page={page} number={index + (doc.kind === "quotation" ? 2 : 1)}/>)}
    </div>
  </article>;
}
