# InvoiceFlow

**A €60 error, a human decision, and one mock ERP receipt.** Built by [Marsel Otska](https://github.com/MarselOtska).

[Try the interactive demo](https://marselotska.github.io/InvoiceFlow/) · [Open the case](https://marselotska.github.io/InvoiceFlow/#/app) · [Architecture](docs/architecture.md)

[![InvoiceFlow review walkthrough](docs/cover.png)](https://marselotska.github.io/InvoiceFlow/)

A fictional printer bills €100 plus €19 VAT. The extraction says €179 with 61% confidence. Compare the highlighted PDF, enter **119**, save, approve, then resubmit. Check that the receipt stays the same.

I designed the review interface and built the API around the evidence a reviewer needs. The original amount survives a correction. A stale browser cannot overwrite a decision. A repeated upload returns the existing case.

![Reviewing the highlighted source and extracted total](docs/review.png)

## Run the server-backed version

Use .NET 10 SDK, Node 24, pnpm 12.9.1, Python 3 and Chrome. From the repository root run

```sh
make run
```

Open http://127.0.0.1:5086/ and choose **Try the demo**. Opening the case submits the bundled PDF. Reset removes the current visitor's case and seeds a fresh one. In another terminal run `make check` against the running server.

SQLite is the default. To use an empty SQL Server Developer database, set `ConnectionStrings__Sql` before launch. The API creates the schema on first run. Use a disposable database. This sample has no production migration or authentication system.

## Delivery boundaries

GitHub Pages runs a browser-only simulation with per-tab storage. The local API uses ASP.NET Core, EF Core, a transactional outbox and a hosted dispatcher. Both paths use synthetic extraction data and a mock ERP. No real files, payment systems or cloud credentials are needed. Azure ingestion is a proposed extension. Only the SQLite path has been exercised locally.

The [HTTP scenario](tests/story.py) and [browser test](apps/web/check.mjs) cover the receipt replay. The project is a portfolio demonstration and accepts only the bundled PDF.

## Explore the implementation

- [Download the preview](https://github.com/MarselOtska/InvoiceFlow/releases/latest) and follow the [three-minute walkthrough](docs/quickstart.md).
- [Design system](DESIGN.md) covers typography, responsive behavior and optional GPU rendering.
- [Decision rules](core/Review.cs) and [transaction boundary](apps/api/Program.cs) show how approval reaches the mock dispatcher.
- [Workflow checks](https://github.com/MarselOtska/InvoiceFlow/actions/workflows/check.yml) exercise competing approvals, receipt replay and the scroll story.
- Run `scripts/package.sh` from a source checkout to build the framework-dependent preview and SHA-256 checksum. The package requires the ASP.NET Core 10 runtime.
