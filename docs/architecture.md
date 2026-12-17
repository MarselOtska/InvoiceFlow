# Keeping a reviewer decision and its delivery together

```mermaid
flowchart LR
 PDF[Sample PDF] --> H{Workspace + SHA-256}
 H -->|Existing| R[Current case and receipt]
 H -->|New| F[Fixture OCR]
 F --> V[Human review]
 V -->|Reject| X[Rejected]
 V -->|Correct| C[Corrected]
 C -->|Approve| T[(Decision + outbox)]
 T --> W[Hosted dispatcher]
 W --> P[(Posted + mock receipt)]
 P --> R
```

## Decision record

The API saves the decision, version and delivery in one EF Core transaction. Calling a remote ERP inside the HTTP handler would leave an ambiguous outcome if the connection failed after acceptance. The local mock keeps its receipt in the delivery row. Its unique key combines workspace, supplier, number and currency. The dispatcher can recover pending rows after restart. A real external ERP would also need to honor an idempotency key and support receipt reconciliation.

The SHA-256 allowlist admits one immutable, one-page PDF. The OCR JSON holds the original amount, confidence and normalized source polygon. The sample always needs review. The domain model uses decimal arithmetic and rounds to cents. The API checks the submitted version and EF checks it again at commit.

## HTTP walkthrough

Keep the same visitor cookie for each request. The demo gives every visitor reviewer access to their own workspace for 30 minutes. Use synthetic reasons only. The demo stores the reason as entered.

| Method and path under /api/v1/invoices | Input | Result |
| --- | --- | --- |
| POST / | multipart file, request up to 64 KiB | 202 with id, version and statusUrl |
| GET /{id} | — | case, extraction, history and posting count |
| PATCH /{id}/fields | {"version":1,"total":119} | Corrected |
| POST /{id}/decisions | {"version":2,"decision":"approve","reason":"Checked PDF"} | Queued |
| GET /{id}/receipt | — | receipt when Posted |
| DELETE / | — | 204, clear this workspace |

A stale version returns 409. Reload before deciding again. A missing or foreign case returns 404. Reject is terminal. If a receipt is missing, inspect Queued and the dispatcher logs before retrying. The UI polls only while queued. The background service retries pending work every 750 ms.

## Cloud extension under consideration

Private Blob Storage would emit Event Grid notifications to Service Bus. An isolated Function would deduplicate message IDs and run Document Intelligence prebuilt-invoice against synthetic PDFs. Store fields and polygons in Azure SQL. Carry a correlation ID into Application Insights without forwarding document contents. This deployment and its operational controls remain unimplemented.

## Competing approvals

EF can schedule a delivery insert before the invoice update when both are submitted in one SaveChanges call. In a simultaneous approval test the loser then hit the unique delivery constraint before the version check. The handler now starts an explicit transaction, saves the versioned decision first, then inserts the delivery and commits. If the second write fails, disposal rolls back the first write. A stale writer receives HTTP 409.

Run `python3 tests/story.py` against the local server. A barrier starts two requests with one visitor cookie and the same version. The test requires one 200, one 409, a posted receipt and the same receipt on replay. This checks the SQLite adapter. Validate SQL Server independently before relying on its isolation and failure behavior.

## Operating the preview

| Symptom | Evidence | Recovery |
| --- | --- | --- |
| Queued persists | Inspect dispatcher warnings and database availability | Restore access and restart the API with the same database. Look up the receipt before resubmitting. |
| Stale decision | HTTP 409 and request ID | Reload the case and inspect its history. |
| Missing invoice | HTTP 404, different visitor or expired session | Start again with the sample. |
| No decorative movement | Reduced motion, compact viewport or missing WebGL 2 | All instructions remain available as text. |

Before a production pilot, add authenticated workspace membership, migrations, retention rules, bounded retry and dead-letter handling, provider reconciliation and trace propagation. Exercise those changes against the intended SQL Server and cloud environment.
