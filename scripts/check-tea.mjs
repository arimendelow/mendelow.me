// node scripts/check-tea.mjs <built folder>: plays the Ouro UI entry's tea in a real browser. The scene follows the steps
// done in turn: the line under the tea says where the pot is, the cups stay empty until the water is poured, and the
// finished pot ends on the hand-off, the line to paste into a coding agent with Copy beside it. Needs Playwright's
// Chromium (npx playwright install chromium).
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve } from "./ouro/check/serve.ts";

const folder = process.argv[2];
if (!folder) {
  console.error("usage: node scripts/check-tea.mjs <built folder>");
  process.exit(2);
}
const server = await serve(folder);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  await page.goto(`${server.origin}/#ouro-ui`);
  const tea = page.locator("#ouro-ui");
  await tea.locator(".showcase").scrollIntoViewIfNeeded();
  const slide = tea.locator(".showcase-slide").first();
  const line = slide.locator(".showcase-tea-line");
  const tick = async (label) => {
    await tea.getByRole("checkbox", { name: label }).click();
  };
  // Hydrated: the steps answer a press.
  await assert.doesNotReject(tea.getByRole("checkbox", { name: "Boil the water" }).waitFor());
  await page.waitForFunction(() => document.querySelector('#ouro-ui astro-island[component-export="OuroShowcase"]')?.hasAttribute("ssr") === false);
  assert.equal(await line.textContent(), "Malty and bold");
  assert.equal(await slide.locator(".showcase-tea-surface").count(), 0, "The cups start empty");

  // A step ticked too early moves nothing on.
  await tick("Add the leaves");
  assert.equal(await line.textContent(), "Malty and bold", "A step out of turn leaves the pot where it was");
  await tick("Add the leaves");

  const stages = [
    ["Boil the water", "The kettle's on."],
    ["Warm the pot", "The pot is warm."],
    ["Add the leaves", "Leaves in. Water next."],
    ["Pour on the water", "Poured. Now let it steep."],
    ["Let it steep", "Fresh from the pot."],
  ];
  for (const [step, said] of stages) {
    await tick(step);
    await assert.doesNotReject(line.filter({ hasText: said }).waitFor({ timeout: 10_000 }), `After "${step}" the line reads "${said}"`);
    const filled = await slide.locator(".showcase-tea-surface").count();
    if (step === "Boil the water" || step === "Warm the pot" || step === "Add the leaves") assert.equal(filled, 0, `The cups are still empty after "${step}"`);
    else assert.equal(filled, 2, `Both cups hold tea after "${step}"`);
  }
  const handOff = tea.getByRole("group", { name: "Like the tea? Hand Ouro UI to your coding agent." });
  await assert.doesNotReject(handOff.waitFor({ timeout: 10_000 }), "The finished pot ends on the hand-off");
  assert.match(await handOff.textContent(), /Build this app's interface with Ouro UI\. Read https:\/\/ui\.ouroboros\.bot\/llms\.txt first and follow it\./);
  assert.ok(await handOff.getByRole("button", { name: "Copy" }).isVisible(), "Copy sits beside the line");
  await tea.getByRole("button", { name: "Start over" }).click();
  await assert.doesNotReject(handOff.waitFor({ state: "detached", timeout: 10_000 }), "Start over puts the hand-off away");
  // "Show me the parts" turns on X-ray over the whole page: an outline and a tag on every Ouro HX component, the
  // Checklist pointed out first, and the button turns it off again.
  await page.waitForFunction(() => document.querySelector('#ouro-ui astro-island[component-export="XrayToggle"]')?.hasAttribute("ssr") === false);
  const showMe = tea.getByRole("button", { name: "Show me the parts" });
  await showMe.click();
  await assert.doesNotReject(page.locator('[data-ouro="inspector"]').first().waitFor({ timeout: 10_000 }), "X-ray turns on");
  await page.waitForFunction(() => document.querySelectorAll('[data-ouro="inspector"] [data-ouro-part="tag"]').length > 5, null, { timeout: 10_000 });
  const tags = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-ouro="inspector"] [data-ouro-part="tag"]')].map((link) => new URL(link.href).pathname))]);
  for (const item of ["/docs/checklist/", "/docs/carousel/", "/docs/button/", "/docs/link/", "/docs/navbar/"]) assert.ok(tags.includes(item), `X-ray tags ${item} (tags: ${tags.join(", ")})`);
  await tea.getByRole("button", { name: "Hide the parts" }).click();
  await assert.doesNotReject(page.locator('[data-ouro="inspector"]').waitFor({ state: "detached", timeout: 10_000 }), "X-ray turns off");
  // Say hello!'s address copies with one press, for someone whose mail lives in a browser, and Copy says so on itself.
  const contact = page.locator("#contact");
  await contact.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('#contact astro-island[component-export="CopyEmail"]')?.hasAttribute("ssr") === false);
  await contact.getByRole("button", { name: "Copy address" }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "hello@mendelow.me");
  await assert.doesNotReject(contact.getByRole("button", { name: /Copied/ }).waitFor({ timeout: 10_000 }), "Copy says Copied on itself");

  // Footer tagline aligns with the page container, and Spoonjoy swaps cleanly between light and dark captures.
  const desktopAlignment = await page.evaluate(() => ({
    heroX: document.querySelector("#hero-heading").getBoundingClientRect().x,
    footerX: document.querySelector(".footer-line").getBoundingClientRect().x,
    lightDay: getComputedStyle(document.querySelector("#spoonjoy .shot-day")).display,
    lightNight: getComputedStyle(document.querySelector("#spoonjoy .shot-night")).display,
  }));
  assert.ok(Math.abs(desktopAlignment.footerX - desktopAlignment.heroX) < 1, `Footer tagline aligns with page container at 1440px (hero=${desktopAlignment.heroX}, footer=${desktopAlignment.footerX})`);
  assert.equal(desktopAlignment.lightDay, "block");
  assert.equal(desktopAlignment.lightNight, "none");

  await page.evaluate(() => document.documentElement.classList.add("dark"));
  const toggledDark = await page.evaluate(() => ({
    darkDay: getComputedStyle(document.querySelector("#spoonjoy .shot-day")).display,
    darkNight: getComputedStyle(document.querySelector("#spoonjoy .shot-night")).display,
  }));
  assert.equal(toggledDark.darkDay, "none", "Spoonjoy light capture hides on runtime switch to dark");
  assert.equal(toggledDark.darkNight, "block", "Spoonjoy dark capture shows on runtime switch to dark");

  // On a phone, the footer tagline still aligns and the hydrated FamilyBar fades both cut-off edges while keeping the current site clear.
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "dark", hasTouch: true });
  try {
    const phonePage = await phone.newPage();
    await phonePage.goto(`${server.origin}/`, { waitUntil: "networkidle" });
    await phonePage.waitForFunction(() => document.querySelector('astro-island[component-export="SiteFamilyBar"]')?.hasAttribute("ssr") === false);
    const mobile = await phonePage.evaluate(() => {
      const row = document.querySelector("[data-ouro-family-row]");
      const current = document.querySelector('[data-ouro="family-bar"] [aria-current="true"]');
      return {
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        heroX: document.querySelector("#hero-heading").getBoundingClientRect().x,
        footerX: document.querySelector(".footer-line").getBoundingClientRect().x,
        dataBefore: row.getAttribute("data-before"),
        dataMore: row.getAttribute("data-more"),
        maskImage: getComputedStyle(row).maskImage,
        rowBox: row.getBoundingClientRect(),
        currentBox: current.getBoundingClientRect(),
        darkDay: getComputedStyle(document.querySelector("#spoonjoy .shot-day")).display,
        darkNight: getComputedStyle(document.querySelector("#spoonjoy .shot-night")).display,
      };
    });
    assert.equal(mobile.overflow, false, "Phone layout never scrolls sideways");
    assert.ok(Math.abs(mobile.footerX - mobile.heroX) < 1, `Footer tagline aligns with page container at 390px (hero=${mobile.heroX}, footer=${mobile.footerX})`);
    assert.equal(mobile.dataBefore, "true", "Phone FamilyBar marks cut-off start for its fade");
    assert.equal(mobile.dataMore, "true", "Phone FamilyBar marks cut-off end for its fade");
    assert.match(mobile.maskImage, /linear-gradient/, "Phone FamilyBar draws its scroll fade mask");
    assert.ok(mobile.currentBox.left >= mobile.rowBox.left && mobile.currentBox.right <= mobile.rowBox.right, "Current site stays visible in phone FamilyBar");
    assert.equal(mobile.darkDay, "none");
    assert.equal(mobile.darkNight, "block");
  } finally {
    await phone.close();
  }
  console.log("PASS: the tea follows the steps done in turn, fills when poured, and ends on the hand-off; Show me the parts X-rays the page; the email address copies; footer alignment, Spoonjoy dark capture, and mobile FamilyBar hold.");
} finally {
  await browser.close();
  await server.close();
}
