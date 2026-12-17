import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { type Case, hosted, upload, change, reset, read } from "./flow";
const repo = "https://github.com/MarselOtska/InvoiceFlow";
const demo = "./#/app";
function Header() {
  return (
    <header>
      <a className="brand" href="./">
        <svg
          width="33"
          height="32"
          viewBox="0 0 33 32"
          fill="#174bc4"
          aria-hidden="true"
        >
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              transform={"translate(0 " + i * 9 + ")"}
              d="M1 7 11 0H32L22 7Z"
            />
          ))}
        </svg>
        InvoiceFlow
      </a>
      <nav>
        <a href="./#architecture">Architecture</a>
        <a href={repo + "#readme"}>Docs ↗</a>
        <a className="go" href={demo}>
          Live demo ↗
        </a>
      </nav>
    </header>
  );
}
function Art() {
  const [checked, set] = useState(false);
  return (
    <button
      className={"art " + (checked ? "checked" : "")}
      onClick={() => set(!checked)}
      aria-label="Compare extracted and printed total"
      aria-pressed={checked}
    >
      <span className="axis">
        +<i>FIG. 01 &nbsp; / &nbsp; SOURCE CHECK</i>+
      </span>
      <span className="paper">
        <span className="mast">
          <b>✳ Folio Press</b>
          <small>INV–042</small>
        </span>
        <span className="rule" />
        <span className="row">
          INVOICE <span>14 MAY 2026</span>
        </span>
        <span className="ghost" />
        <span className="ghost short" />
        <span className="row cost">
          Print services <span>€100.00</span>
        </span>
        <span className="row cost">
          VAT (19%) <span>€19.00</span>
        </span>
        <span className="row final">
          Total due <mark>€119.00</mark>
        </span>
        <span className="barcode" />
      </span>
      <span className="loupe">
        <small>{checked ? "SOURCE VERIFIED" : "OCR · 61%"}</small>
        <strong>{checked ? "€119" : "€179"}</strong>
      </span>
      <span className="axis bottom">
        +<i>{checked ? "↺  Show extraction" : "↗  Check the total"}</i>+
      </span>
    </button>
  );
}
function Landing() {
  return (
    <>
      <section className="hero">
        <div>
          <div className="label">
            <em /> Invoice review &nbsp; / &nbsp; Case 042
          </div>
          <h1>
            Catch the <br />
            <i>€60 mistake.</i>
          </h1>
          <p>
            A scanner read €119 as €179. See why InvoiceFlow stopped the payment
            and what it takes to clear it.
          </p>
          <a className="primary" href={demo}>
            Try the demo <span>→</span>
          </a>
          <small className="hint">Fictional invoice · No sign-in</small>
        </div>
        <Art />
      </section>
      <section className="chapter">
        <div className="label">01 &nbsp; / &nbsp; The review</div>
        <h2>One invoice, three decisions.</h2>
        <div className="steps">
          {[
            [
              "€179",
              "Flag the mismatch",
              "The scan is 61% confident. The printed figures add up to €119.",
            ],
            [
              "€119",
              "Verify the source",
              "Compare the highlighted amount with the original. Save a correction and a reason.",
            ],
            [
              "1 receipt",
              "Approve once",
              "Send the same PDF again. The existing receipt comes back.",
            ],
          ].map(([value, title, copy]) => (
            <article key={title}>
              <strong>{value}</strong>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="chapter" id="architecture">
        <div className="label">02 &nbsp; / &nbsp; Architecture</div>
        <h2>What happens after approval?</h2>
        <p>
          I built InvoiceFlow around a question every reviewer should be able to
          answer. If I send this twice, will it post twice?
        </p>
        {["Intake • SHA-256", "Review • .NET 10", "Delivery • EF Core"].map(
          (x, i) => (
            <details key={x} open={i === 2}>
              <summary>{x}</summary>
              <p>
                {
                  [
                    "The API accepts one known sample. A unique workspace and document hash pair identifies repeat submissions.",
                    "A version check stops stale decisions. Corrections sit alongside the original extraction so a reviewer can trace the change.",
                    "Approval and a pending delivery commit together. A background worker records the mock receipt and marks the invoice posted in one transaction. A unique business key guards against duplicate delivery.",
                  ][i]
                }
              </p>
            </details>
          ),
        )}
        <p className="note">
          GitHub Pages simulates this flow in your tab. The repository includes
          the runnable API and database.
        </p>
      </section>
      <footer>
        <div>
          <div className="label">Designed & built by</div>
          <h2>Marsel Otska</h2>
        </div>
        <a className="primary" href="https://github.com/MarselOtska">
          Explore my work ↗
        </a>
      </footer>
    </>
  );
}
function Workspace() {
  const [a, set] = useState<Case>(),
    [total, amount] = useState("179"),
    [reason, explain] = useState("Verified against source PDF"),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [again, replayed] = useState(false),
    [doc, toggle] = useState(false);
  async function run(fn: () => Promise<Case>, repeat = false) {
    wait(true);
    fail("");
    try {
      const result = await fn();
      set(result);
      amount(String(result.corrected ?? result.source.raw));
      replayed(repeat && !!result.receipt);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Could not connect. Retry.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void run(() => upload());
  }, []);
  useEffect(() => {
    if (a?.state !== "Queued") return;
    let stop = false,
      t: number;
    async function poll(delay: number) {
      try {
        const next = await read(a!.id);
        if (stop) return;
        if (next.state === "Queued")
          t = window.setTimeout(() => poll(Math.min(5000, delay * 2)), delay);
        else set(next);
      } catch {
        if (!stop) fail("Receipt unavailable. Reload to check again.");
      }
    }
    t = window.setTimeout(() => poll(500), 350);
    return () => {
      stop = true;
      clearTimeout(t);
    };
  }, [a]);
  const edit = a?.state === "Review",
    approve = a?.state === "Corrected",
    posted = a?.state === "Posted";
  return (
    <section className="workspace">
      <div className="bar">
        <a href="./">← Overview</a>
        <small>
          {hosted ? "Tab simulation" : "Local API"} · Fictional data
        </small>
        <button
          disabled={busy}
          onClick={() => {
            explain("Verified against source PDF");
            void run(reset);
          }}
        >
          Reset demo
        </button>
      </div>
      <h2>Review INV-042</h2>
      <button className="switch" onClick={() => toggle(!doc)}>
        {doc ? "Back to fields" : "View document"}
      </button>
      <div className={"desk " + (doc ? "show" : "")}>
        <div className="sheet">
          <div>
            <img
              src="./invoice.png"
              alt="Folio Press invoice. Print services €100, VAT €19, total €119."
            />
            <span />
          </div>
          <a href="./INV-042.pdf" download>
            Download sample PDF ↓
          </a>
        </div>
        <div className="form" aria-live="polite">
          {error && (
            <p role="alert">
              {error}{" "}
              <button onClick={() => run(() => upload())}>Reload case</button>
            </p>
          )}
          {!a && !error
            ? "Loading invoice…"
            : a && (
                <>
                  <div className="label">INV-042 / {a.state}</div>
                  <h3>
                    {edit
                      ? "The totals disagree."
                      : approve
                        ? "Ready for a decision."
                        : posted
                          ? "Posted to mock ERP."
                          : a.state === "Queued"
                            ? "Waiting for receipt…"
                            : "Invoice rejected."}
                  </h3>
                  <p>
                    Net €{a.source.net} + VAT €{a.source.vat} ={" "}
                    <b>€{a.source.due}</b>
                    <br />
                    Extracted €{a.source.raw} at{" "}
                    {Math.round(a.source.confidence * 100)}% confidence
                  </p>
                  {(edit || approve) && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void run(() =>
                          change(
                            a,
                            edit ? "edit" : "approve",
                            Number(total),
                            reason,
                          ),
                        );
                      }}
                    >
                      {edit ? (
                        <label>
                          Total due (€)
                          <input
                            required
                            type="number"
                            step=".01"
                            value={total}
                            onChange={(e) => amount(e.target.value)}
                          />
                        </label>
                      ) : (
                        <>
                          <p>
                            Corrected total <b>€{a.corrected}</b>
                          </p>
                          <label>
                            Decision reason
                            <input
                              required
                              maxLength={160}
                              value={reason}
                              onChange={(e) => explain(e.target.value)}
                            />
                          </label>
                        </>
                      )}
                      <button disabled={busy} className="primary">
                        {edit ? "Save correction" : "Approve invoice"} →
                      </button>
                      {approve && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            run(() => change(a, "reject", 0, reason))
                          }
                        >
                          Reject
                        </button>
                      )}
                    </form>
                  )}
                  {posted && (
                    <>
                      <b>
                        {a.postings} posting · Receipt {a.receipt?.slice(0, 8)}
                      </b>
                      <p>
                        {again
                          ? "Duplicate detected. The original receipt was reused."
                          : "Try sending the same document again."}
                      </p>
                      <button
                        disabled={busy}
                        className="primary"
                        onClick={() => run(() => upload(), true)}
                      >
                        Resubmit PDF ↻
                      </button>
                    </>
                  )}
                  <hr />
                  <small>Review history · v{a.version}</small>
                  {a.history.map((entry, i) => (
                    <p className="note" key={i}>
                      {entry.Before} → {entry.After} · {entry.Reason}
                    </p>
                  ))}
                  <label className="upload">
                    Upload sample PDF
                    <input
                      disabled={busy}
                      type="file"
                      accept=".pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void run(() => upload(file), true);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </>
              )}
        </div>
      </div>
    </section>
  );
}
function App() {
  const [hash, set] = useState(location.hash);
  useEffect(() => {
    window.onhashchange = () => set(location.hash);
  }, []);
  useEffect(() => {
    if (hash === "#architecture")
      document.getElementById("architecture")?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash]);
  return (
    <main>
      <Header />
      {hash === "#/app" || location.pathname === "/app" ? (
        <Workspace />
      ) : (
        <Landing />
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
