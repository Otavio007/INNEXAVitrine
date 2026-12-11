import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const root = process.env.TEST_URL || "http://localhost:8088";
await mkdir("qa", { recursive: true });
const browser = await chromium.launch({ headless: true, timeout: 20000 });
const findings = [];
try {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 390, height: 844 },
  ]) {
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(30000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    console.log(`Testing ${viewport.width}: landing`);
    await page.goto(root, { waitUntil: "networkidle" });
    await page
      .getByText("Seu negócio merece uma vitrine à altura.", { exact: true })
      .waitFor();
    await page.screenshot({
      path: `qa/home-${viewport.width}.png`,
      fullPage: true,
    });
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      )
    )
      throw Error(`Home overflow at ${viewport.width}`);
    console.log(`Testing ${viewport.width}: cafe`);
    await page.goto(`${root}/s/casa-do-cafe`, { waitUntil: "networkidle" });
    await page.getByTestId("food-menu").waitFor();
    const floating = page.getByTestId("floating-cart");
    const initialCart = await floating.boundingBox();
    if (
      !initialCart ||
      initialCart.y > 35 ||
      initialCart.x < viewport.width - 150
    )
      throw Error("Cart should be in the upper right corner");
    await page.evaluate(() => {
      for (const el of document.querySelectorAll("*"))
        if (
          el.scrollHeight > el.clientHeight + 200 &&
          /auto|scroll/.test(getComputedStyle(el).overflowY)
        )
          el.scrollTop = el.scrollHeight;
    });
    const scrolledCart = await floating.boundingBox();
    if (Math.abs(initialCart.y - scrolledCart.y) > 2)
      throw Error("Cart must follow scrolling");
    await page
      .getByRole("button", {
        name: "Detalhes: Cappuccino da casa",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Adicionar →", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Confira as opções" })
      .waitFor();
    await page.getByRole("checkbox", { name: /Aveia/ }).click();
    await page
      .getByRole("button", { name: "Adicionar →", exact: true })
      .click();
    await page.getByRole("button", { name: /Carrinho · 1/ }).click();
    await page.getByText("R$ 19,00", { exact: true }).first().waitFor();
    await page
      .getByRole("textbox", { name: "Seu nome", exact: true })
      .fill("Cliente de teste");
    await page
      .getByRole("textbox", { name: "CPF (obrigatório)", exact: true })
      .fill("52998224725");
    await page
      .getByRole("textbox", {
        name: "Número da mesa (obrigatório)",
        exact: true,
      })
      .fill("4");
    if (
      await page.getByRole("button", { name: "Retirada", exact: true }).count()
    )
      throw Error("Cardápio não deve oferecer retirada");
    await page
      .getByRole("button", { name: "Simular solicitação →", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Simulação concluída" })
      .waitFor();
    await page.screenshot({
      path: `qa/cart-${viewport.width}.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Fechar ×", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Buscar no cardápio", exact: true })
      .fill("croissant");
    await page
      .getByRole("button", {
        name: "Detalhes: Croissant artesanal",
        exact: true,
      })
      .waitFor();
    if (
      await page
        .getByRole("button", {
          name: "Detalhes: Cappuccino da casa",
          exact: true,
        })
        .count()
    )
      throw Error("Search filter failed");
    await page
      .getByRole("textbox", { name: "Buscar no cardápio", exact: true })
      .fill("");
    await page.screenshot({
      path: `qa/menu-${viewport.width}.png`,
      fullPage: true,
    });
    console.log(`Testing ${viewport.width}: retail`);
    await page.goto(`${root}/s/atelier-urbano`, { waitUntil: "networkidle" });
    const catalogue = page.getByTestId("catalogue-product");
    await catalogue.first().waitFor();
    const firstCard = await catalogue.nth(0).boundingBox();
    const secondCard = await catalogue.nth(1).boundingBox();
    if (Math.abs(firstCard.y - secondCard.y) > 2)
      throw Error("Catalogue must display multiple columns");
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 2,
      )
    )
      throw Error("Storefront overflow");
    await page.screenshot({
      path: `qa/catalogue-${viewport.width}.png`,
      fullPage: true,
    });
    await page
      .getByRole("button", {
        name: "Detalhes: Camiseta essencial",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Adicionar →", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Selecione uma variação" })
      .waitFor();
    await page.getByRole("button", { name: "Branca / M", exact: true }).click();
    await page
      .getByRole("button", { name: "Adicionar →", exact: true })
      .click();
    console.log("Testing consultation-only mode");
    await page.goto(root + "/s/cardapio-consulta", {
      waitUntil: "networkidle",
    });
    await page.getByTestId("food-menu").waitFor();
    if (await page.getByTestId("floating-cart").count())
      throw Error("Consultation menu must not show cart");
    await page
      .getByRole("button", {
        name: "Detalhes: Cappuccino da casa",
        exact: true,
      })
      .click();
    if (
      await page
        .getByRole("button", { name: "Adicionar →", exact: true })
        .count()
    )
      throw Error("Consultation mode must not allow adding items");
    if (
      await page
        .getByRole("textbox", { name: "Quantidade", exact: true })
        .count()
    )
      throw Error("Consultation mode must not show quantity field");
    await page.screenshot({
      path: "qa/consultation-" + viewport.width + ".png",
    });
    findings.push({
      viewport,
      errors,
      checks: [
        "landing",
        "responsive width",
        "required add-on",
        "basket price",
        "demo isolation",
        "search",
        "required variant",
      ],
    });
    if (errors.length) throw Error(errors.join("\n"));
    await page.close();
  }
  await writeFile("qa/browser-results.json", JSON.stringify(findings, null, 2));
  console.log(JSON.stringify(findings, null, 2));
} finally {
  await browser.close();
}
