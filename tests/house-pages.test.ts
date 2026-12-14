import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { housePageHtml } from "../src/lib/house-page-html";
import { housePagePath, preservedSearch, type CatalogProduct } from "../src/lib/house-pages";
import { housePageResponse } from "../src/lib/house-page-response";
import { legacyHouseResponse } from "../src/lib/legacy-house-response";

const product: CatalogProduct = {
  productUid: "555240345232", slug: "tilda-555240345232", name: "Синтетический дом",
  description: "Полное описание для проверки. Будни — 5000 ₽.", facts: "До 10 гостей",
  images: ["https://static.tildacdn.com/synthetic.webp"], amenities: [], rutubeUrl: null,
  maxGuests: 10, bedrooms: 2, beds: 5,
};

test("house HTML has independent metadata, content, photos and links before JavaScript", () => {
  const markup = housePageHtml({ products: [product], selected: product, privacyUrl: "", consentUrl: "", indexable: true });
  const dom = new JSDOM(markup);
  assert.equal(dom.window.document.querySelector("h1")?.textContent, product.name);
  assert.match(dom.window.document.querySelector("title")?.textContent || "", /Синтетический дом/);
  assert.equal(dom.window.document.querySelector(".description")?.textContent, product.description);
  assert.equal(dom.window.document.querySelector(".photos img")?.getAttribute("src"), product.images[0]);
  assert.equal(dom.window.document.querySelector('link[rel="canonical"]')?.getAttribute("href"), "https://domkazan116.ru/dom/kazanka-bolshoy");
  assert.equal(dom.window.document.querySelector('meta[name="robots"]')?.getAttribute("content"), "index,follow");
  const list = new JSDOM(housePageHtml({ products: [product], privacyUrl: "", consentUrl: "" }));
  assert.equal(list.window.document.querySelector(".detail-link")?.getAttribute("href"), "/dom/kazanka-bolshoy");
  assert.equal(list.window.document.querySelector('meta[name="robots"]')?.getAttribute("content"), "noindex,nofollow");
  assert.equal(housePagePath({ ...product, name: "Переименованный дом" } as CatalogProduct), housePagePath(product));
  assert.equal(housePagePath({ productUid: "111111111111" }), "/dom/dom-111111111111");
});

test("house content cannot escape HTML, metadata or embedded JSON", () => {
  const malicious = { ...product, name: '</title><script>alert("x")</script>', description: '</script><img src=x onerror=alert(1)>' };
  const dom = new JSDOM(housePageHtml({ products: [malicious], selected: malicious, privacyUrl: "", consentUrl: "" }));
  assert.equal(dom.window.document.querySelector("h1")?.textContent, malicious.name);
  assert.equal(dom.window.document.querySelectorAll("img[onerror]").length, 0);
  assert.equal(dom.window.document.querySelectorAll("script:not([src])").length, 2);
  assert.doesNotThrow(() => JSON.parse(dom.window.document.getElementById("house-page-config")!.textContent!));
});

test("legacy addresses redirect to the stable page and distinguish removal from upstream failure", async () => {
  const previousFetch = globalThis.fetch;
  const previousFlag = process.env.HOUSE_PAGES_ENABLED;
  process.env.HOUSE_PAGES_ENABLED = "true";
  try {
    globalThis.fetch = async () => new Response(JSON.stringify({ total: 1, products: [{
      uid: product.productUid, title: product.name, text: product.description, descr: product.facts,
      gallery: JSON.stringify([{ img: product.images[0] }]),
    }] }));
    const request = new Request("https://domkazan116.ru/tproduct/555240345232-old?guests=7&checkIn=2027-01-03");
    const redirect = await legacyHouseResponse(request, "555240345232-old");
    assert.equal(redirect.status, 301);
    assert.equal(redirect.headers.get("location"), "https://domkazan116.ru/dom/kazanka-bolshoy?checkIn=2027-01-03&guests=7");
    assert.equal((await housePageResponse("kazanka-bolshoy")).status, 200);
    assert.equal((await housePageResponse("missing")).status, 404);
    globalThis.fetch = async () => { throw new Error("Synthetic outage"); };
    assert.equal((await housePageResponse("kazanka-bolshoy")).status, 503);
    assert.equal((await legacyHouseResponse(request, "555240345232-old")).status, 503);
    process.env.HOUSE_PAGES_ENABLED = "false";
    assert.equal((await housePageResponse("kazanka-bolshoy")).status, 404);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousFlag === undefined) delete process.env.HOUSE_PAGES_ENABLED;
    else process.env.HOUSE_PAGES_ENABLED = previousFlag;
  }
  assert.equal(preservedSearch(new URLSearchParams("house=123&guests=7&unknown=x")), "?guests=7");
});
