import type { Case } from "./flow";

export function Receipt({
  invoice,
  previous,
}: {
  invoice: Case;
  previous: string | null;
}) {
  const { receipt, postings, source, corrected, history } = invoice;
  if (!receipt)
    return (
      <p role="alert">Receipt missing. Reload the case to check the posting.</p>
    );
  const match = previous === receipt && postings === 1;
  const record = {
    environment: "InvoiceFlow fictional demo",
    invoice: "INV-042",
    currency: "EUR",
    extracted: source.raw,
    corrected,
    history,
    postings,
    receipt,
    ...(previous ? { previousReceipt: previous, sameReceipt: match } : {}),
  };
  const download =
    "data:application/json;charset=utf-8," +
    encodeURIComponent(JSON.stringify(record, null, 2));
  return (
    <section className="receipt" aria-label="Mock ERP receipt">
      <div className="slip">
        <small>Mock ERP · INV-042</small>
        <strong>€{corrected?.toFixed(2)}</strong>
        <b>
          {postings} posting{postings === 1 ? "" : "s"} · Receipt{" "}
          {receipt.slice(0, 8)}
        </b>
        {previous && (
          <div className="comparison">
            {[previous, receipt].map((id, i) => (
              <div key={i}>
                <small>{i ? "Resubmission" : "First submission"}</small>
                <code>{id.slice(0, 8)}</code>
              </div>
            ))}
          </div>
        )}
        <details>
          <summary>Full receipt details</summary>
          {previous && (
            <p>
              First submission
              <br />
              <code>{previous}</code>
            </p>
          )}
          <p>
            Current receipt
            <br />
            <code>{receipt}</code>
          </p>
        </details>
      </div>
      {previous ? (
        <p role={match ? "status" : "alert"}>
          {match
            ? "Duplicate detected. Both submissions returned the same receipt."
            : "The receipt or posting count changed. Check both records before retrying."}
        </p>
      ) : (
        <p>Send the same PDF again to check whether the receipt changes.</p>
      )}
      <a download="INV-042-review.json" href={download}>
        Download review record (JSON) ↓
      </a>
    </section>
  );
}
