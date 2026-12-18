# A three-minute review

[Open the public simulation](https://marselotska.github.io/InvoiceFlow/#/app) or try the server-backed release below. Both accept only the included fictional document. Use fictional decision reasons.

## Run the release

Install the ASP.NET Core 10 runtime and extract InvoiceFlow-preview.zip. From the extracted directory run

```sh
cd api
dotnet Api.dll --urls http://127.0.0.1:5086
```

Open http://127.0.0.1:5086/ in a modern browser. Keep the two sibling directories together. The server writes a disposable SQLite database in the api directory. Stop it with Ctrl+C. To verify the download, put SHA256SUMS beside the zip and run `shasum -a 256 -c SHA256SUMS`.

## Show the decision

1. Ask the viewer to compare the scanner with the printed amount. Select the blue illustration to reveal €119.
2. Choose **Try the demo**. Net €100 plus VAT €19 disagrees with €179. On a phone choose **View document**.
3. Enter 119 and save. Review the decision reason, then approve. Wait for the receipt.
4. Resubmit the PDF. Compare the receipt identifiers and the posting count.
5. On the local server, open two tabs in the same browser session before approving. Approve in one tab and try the stale decision in the other. Reload the case to see the winning decision.
6. Select **Reset demo** to start over. The public simulation keeps a separate case in each tab.

## Boundaries

Keep the sample bound to localhost. The visitor cookie provides demo isolation only. Real reviewer identities, production retention, external ERP delivery, live OCR and Azure hosting are outside this preview. A receipt records an internal mock posting, never a payment.

## Verify the replay

After resubmitting, compare the two short receipt IDs. Open **Full receipt details** to inspect both complete IDs. The demo reports a duplicate only if the full IDs match and the returned posting count is one. The comparison lasts until the page reloads. Download the JSON before refreshing to keep both IDs, the correction and decision history. The file includes the entered reason, so use fictional data only.
