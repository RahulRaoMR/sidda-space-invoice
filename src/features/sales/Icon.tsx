import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  quotation: <><path d="M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6"/></>,
  invoice: <path d="M5 3l2 1.5L9 3l3 1.5L15 3l2 1.5L19 3v18l-2-1.5-2 1.5-3-1.5L9 21l-2-1.5L5 21z M8 9h8 M8 13h8"/>,
  library: <><path d="m3 7 9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4"/></>,
  arrow: <path d="M4 12h15m-5-5 5 5-5 5"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  logout: <path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  date: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  balance: <><rect x="3" y="6" width="18" height="14" rx="2"/><path d="M4 6l12-3v3m5 5h-6v4h6"/></>,
  trend: <path d="m3 17 6-7 4 3 8-9m-6 0h6v6"/>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  brief: <><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3 M3 12q9 5 18 0"/></>,
};
export function Icon({name, size = 18}: {name: string; size?: number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
