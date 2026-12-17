import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 820, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: width === 390 ? "reduce" : "no-preference",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.argv[2] || "http://127.0.0.1:5086/");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled(
        document
          .getAnimations()
          .filter((a) => a.timeline === document.timeline)
          .map((a) => a.finished),
      );
    });
    await page.screenshot({ path: "/tmp/cover" + width + ".png" });
    await page
      .getByRole("button", { name: "Compare extracted and printed total" })
      .click();
    await page.getByText("SOURCE VERIFIED").waitFor();
    for (let i = 0; i < 3; i++) {
      const card = page.locator(".sequence article").nth(i);
      await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
      if (width > 768) {
        await page
          .locator('.scene[data-page="' + i + '"]')
          .waitFor({ timeout: 3000 });
        await page.evaluate(() =>
          Promise.allSettled(
            document
              .getAnimations()
              .filter((a) => a.timeline === document.timeline)
              .map((a) => a.finished),
          ),
        );
        await page.screenshot({ path: "/tmp/scene" + width + i + ".png" });
      }
    }
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    await page.getByText("Review the invoice →").click();
    await page.getByLabel("Total due (€)").waitFor();
    console.log(width, "story passed");
    await page.close();
  }
} finally {
  await browser.close();
}
