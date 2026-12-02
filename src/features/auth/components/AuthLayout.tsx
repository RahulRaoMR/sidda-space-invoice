import type { ReactNode } from "react";
import { BrandMark } from "./BrandMark";

type AuthLayoutProps = {
  children: ReactNode;
};

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="auth-shell">
      <section className="auth-ambient" aria-hidden="true">
        <div className="material-panel stone-panel" />
        <div className="material-panel timber-panel" />
        <div className="material-panel line-panel" />
      </section>
      <section className="auth-card" aria-label="Sidda Space authentication">
        <BrandMark />
        {children}
      </section>
    </main>
  );
}
