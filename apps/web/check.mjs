import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(5000);
    page.on("pageerror", console.error);
    await page.goto(process.argv[2] || "http://127.0.0.1:5086/");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() =>
      Promise.allSettled(
        document
          .getAnimations()
          .filter((a) => a.timeline === document.timeline)
          .map((a) => a.finished),
      ),
    );
    await page.screenshot({ path: "/tmp/invoice" + width + ".png" });
    await page.getByText("Try the demo", { exact: false }).click();
    await page.getByLabel("Total due (€)").fill("119");
    await page.getByText("Save correction").click();
    await page.getByText("Approve invoice").click();
    await page.getByText("Resubmit PDF").click();
    await page.getByText(/Duplicate detected/).waitFor();
    await page.reload();
    await page.getByText(/1 posting/).waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.getByText("Reset demo").click();
    await page.getByText("Save correction").waitFor();
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
