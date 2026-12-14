import { readFile } from "node:fs/promises";
import { test, expect, type BrowserContext } from "@playwright/test";
import { housePageHtml } from "../../src/lib/house-page-html";
import { fixtureProduct, fixtureHouses, fixtureDay } from "./journey-fixture";

const origin = "https://domkazan116.ru";
const path = "/dom/dom-111111111111";
const products = [
  ...Array.from({ length: 9 }, (_, index) => ({ ...fixtureProduct, productUid: String(222222222220 + index), slug: `tilda-${222222222220 + index}`, name: `Тестовый дом ${index + 1}` })),
  fixtureProduct,
];

async function fixture(context: BrowserContext) {
  await context.route(`${origin}/dom**`, async route => route.fulfill({
    contentType: "text/html; charset=utf-8",
    body: housePageHtml({
      products, selected: new URL(route.request().url()).pathname === path ? fixtureProduct : undefined,
      privacyUrl: "https://example.invalid/privacy", consentUrl: "https://example.invalid/consent", indexable: true,
    }),
  }));
  await context.route(`${origin}/embed/**`, async route => {
    const file = new URL(route.request().url()).pathname.split("/").at(-1);
    return route.fulfill({ contentType: file!.endsWith(".css") ? "text/css" : "application/javascript", body: await readFile(`public/embed/${file}`, "utf8") });
  });
  await context.route(`${origin}/api/client-settings`, route => route.fulfill({ json: { testEnvironment: false, contacts: { phone: "tel:+70000000000" } } }));
  await context.route(`${origin}/api/availability?*`, route => route.fulfill({ json: { houses: fixtureHouses } }));
  await context.route(`${origin}/api/house-calendar?*`, route => route.fulfill({ json: { days: [] } }));
  await context.route("https://static.tildacdn.com/**", route => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"/>' }));
}

test("house content is available without JavaScript and has a unique canonical URL", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    await fixture(context);
    const page = await context.newPage();
    await page.goto(origin + path);
    await expect(page.getByRole("heading", { name: fixtureProduct.name, level: 1 })).toBeVisible();
    await expect(page.locator(".description")).toHaveText(fixtureProduct.description);
    await expect(page.locator(".photos img")).toHaveCount(5);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", origin + path);
    await expect(page.getByRole("link", { name: "Смотреть видео" })).toHaveAttribute("href", fixtureProduct.rutubeUrl);
  } finally { await context.close(); }
});

test("server-page links preserve filters, restore catalog position and retain the price API", async ({ page, context }) => {
  await fixture(context);
  await page.goto(origin + "/dom");
  await expect(page.locator("#house-page-widget")).toBeVisible();
  await page.getByLabel("Гостей", { exact: true }).fill("7");
  const link = page.locator(`[data-domkazan-house="${fixtureProduct.slug}"] .details-link`);
  await expect(link).toHaveAttribute("href", path + "?guests=7&sort=default");
  await link.scrollIntoViewIfNeeded();
  const catalogY = await page.evaluate(() => scrollY);
  expect(catalogY).toBeGreaterThan(100);
  await link.click();
  await expect(page).toHaveURL(origin + path + "?guests=7&sort=default");
  await expect(page.getByRole("heading", { name: fixtureProduct.name, level: 1 })).toBeVisible();
  const savedY = await page.evaluate(() => JSON.parse(sessionStorage.getItem('domkazan.catalog.return.v1')!).y as number);
  expect(savedY).toBeGreaterThan(100);
  await expect(page.getByLabel("Гостей", { exact: true })).toHaveValue("7");
  await page.getByRole("link", { name: "← К результатам поиска", exact: true }).click();
  await expect(page).toHaveURL(origin + "/dom?guests=7&sort=default");
  await expect(page.getByLabel("Гостей", { exact: true })).toHaveValue("7");
  // The card is the landmark the visitor returns to. Font metrics and late
  // image layout can shift its absolute position between document loads.
  await expect(link).toBeInViewport({ ratio: 0.5 });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  const from = fixtureDay(2), to = fixtureDay(4);
  await page.goto(`${origin}${path}?checkIn=${from}&checkOut=${to}&guests=7`);
  await expect(page.locator(".booking-quote .price")).toContainText("10");
  await expect(page.getByRole("button", { name: `Оставить заявку: ${fixtureProduct.name}`, exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("an unavailable script leaves the server-rendered house usable", async ({ page, context }) => {
  await fixture(context);
  await context.route(`${origin}/embed/domkazan-catalog.js`, route => route.abort());
  await page.goto(origin + path);
  await expect(page.locator("#house-page-content h1")).toHaveText(fixtureProduct.name);
  await expect(page.locator("#house-page-content")).toBeVisible();
  await expect(page.locator("#house-page-widget")).toBeHidden();
});
