import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const root = process.env.TEST_URL || "http://127.0.0.1:8088";
const browser = await chromium.launch({ headless: true });
await mkdir("qa", { recursive: true });
const results = [];
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "no-preference",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(root + "/s/casa-do-cafe", {
      waitUntil: "networkidle",
      timeout: 30000,
    });
    const first = page.getByRole("button", {
      name: "Exibir banner 1",
      exact: true,
    });
    const second = page.getByRole("button", {
      name: "Exibir banner 2",
      exact: true,
    });
    await first.waitFor();
    assert.equal(
      await page.getByRole("button", { name: /Pausar|Reproduzir/ }).count(),
      0,
    );
    await second.click();
    await page.waitForFunction(() =>
      Boolean(document.querySelector('[aria-label="Casa do Café — banner 2"]')),
    );
    const fade = page.locator('[aria-label="Casa do Café — banner 2"]');
    await page.waitForFunction(() => {
      const e = document.querySelector(
        '[aria-label="Casa do Café — banner 2"]',
      );
      return e && Number(getComputedStyle(e).opacity) === 1;
    });
    assert.ok(await fade.count());
    const dot = await second.locator("div").last().boundingBox();
    assert.ok(dot.width <= 8 && dot.height <= 8);
    await page.screenshot({ path: `qa/banner-dots-${width}.png` });
    await page.waitForFunction(
      () =>
        Boolean(
          document.querySelector('[aria-label="Casa do Café — banner 1"]'),
        ),
      {},
      { timeout: 8000 },
    );
    await first.focus();
    await page.keyboard.press("Enter");
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
    assert.deepEqual(errors, []);
    results.push({
      width,
      passed: true,
      checks: [
        "clickable small dots",
        "crossfade completes",
        "automatic rotation",
        "no pause control",
        "responsive width",
        "no JavaScript errors",
      ],
    });
    await page.close();
  }
  await writeFile("qa/banner-results.json", JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
