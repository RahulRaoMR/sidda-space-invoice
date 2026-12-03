import { useEffect, useState } from "react";
import { authApi, type LoginHistoryPage } from "../auth/api/authApi";

const signInTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "medium",
  timeZone: "Asia/Kolkata",
  hour12: true,
});

export function LoginHistory() {
  const [history, setHistory] = useState<LoginHistoryPage>({ events: [], nextCursor: null });
  const [query, setQuery] = useState<{ before?: number } | null>({});
  const [error, setError] = useState("");
  const loading = query !== null;

  useEffect(() => {
    if (!query) return;
    let current = true;
    const { before } = query;
    authApi.loginHistory(before)
      .then(result => {
        if (current) setHistory(previous => ({
          events: before === undefined ? result.events : [...previous.events, ...result.events],
          nextCursor: result.nextCursor,
        }));
      })
      .catch(cause => {
        if (current) setError(cause instanceof Error ? cause.message : "Unable to load login history.");
      })
      .finally(() => { if (current) setQuery(null); });
    return () => { current = false; };
  }, [query]);

  function load(before?: number) {
    setError("");
    setQuery({ before });
  }

  return <section className="sales-panel account-history" aria-label="Login history">
    <div className="panel-heading">
      <h2>Login history</h2>
      <button type="button" className="qe-btn" disabled={loading} onClick={() => load()}>Refresh</button>
    </div>
    {error && <div className="workspace-error" role="alert">{error}</div>}
    {history.events.length > 0 ? <div className="sales-table-wrap">
      <table className="sales-table">
        <thead><tr><th scope="col">Account</th><th scope="col">Sign-in time (IST)</th></tr></thead>
        <tbody>{history.events.map(event => <tr key={event.id}>
          <td><strong>{event.user?.fullName ?? "Deleted account"}</strong>{event.user && <small>{event.user.email}</small>}</td>
          <td><time dateTime={event.signedInAt}>{signInTime.format(new Date(event.signedInAt))}</time></td>
        </tr>)}</tbody>
      </table>
    </div> : !error && <p className="records-empty" role="status">
      {loading ? "Loading login history…" : "No sign-ins recorded yet."}
    </p>}
    {history.nextCursor !== null && <div className="account-history-more">
      <button type="button" className="qe-btn" disabled={loading} onClick={() => {
        if (history.nextCursor !== null) load(history.nextCursor);
      }}>{loading ? "Loading…" : "Load more"}</button>
    </div>}
  </section>;
}
