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
