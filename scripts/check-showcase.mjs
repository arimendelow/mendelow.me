// node scripts/check-showcase.mjs <built folder>: plays "Live on this page", the Ouro UI entry's showcase, in a real
// browser. It rests compact; its Palette repaints the whole page and the browser's bar (data-theme and the theme-color
// meta), Night mode turns the whole page to dusk, a tap on the stage sends Ouro there, a drag and a flick throw him,
// "Surprise me" picks a fresh look and mood and bursts Celebrate, Reset puts the page back, and "Copy for your agent"
// opens the hand-off and closes it again. "Show me the parts" X-rays the page. The type scale is calm at a laptop's
// width. Needs Playwright's Chromium (npx playwright install chromium).
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { serve } from "./ouro/check/serve.ts";

const folder = process.argv[2];
if (!folder) {
  console.error("usage: node scripts/check-showcase.mjs <built folder>");
  process.exit(2);
}
const server = await serve(folder);
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light", permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${server.origin}/#ouro-ui`);
  await page.evaluate(() => document.fonts.ready);

  // Ari, 2026-12-14: "why is the text on this site still so fucking massive at desktop size?" The body reads at 16px, a
  // section heading at 40px and the page's one h1 at 56px on a laptop.
  const type = await page.evaluate(() => ({
    body: getComputedStyle(document.body).fontSize,
    section: getComputedStyle(document.querySelector(".heading-section")).fontSize,
    h1: getComputedStyle(document.querySelector(".hero h1")).fontSize,
    prose: getComputedStyle(document.querySelector("#agent-experience .card-body p")).fontSize,
  }));
  assert.deepEqual(type, { body: "16px", section: "40px", h1: "56px", prose: "16px" }, "The type is calm at 1440px wide");

  const showcase = page.locator("#ouro-ui");
  await showcase.locator(".showcase").scrollIntoViewIfNeeded();
  // Hydrated: the controls answer a press.
  await page.waitForFunction(() => document.querySelector('#ouro-ui astro-island[component-export="OuroShowcase"]')?.hasAttribute("ssr") === false);
  const press = (name) => showcase.getByRole("button", { name, exact: true }).click();
  const html = () =>
    page.evaluate(() => ({
      theme: document.documentElement.getAttribute("data-theme"),
      dark: document.documentElement.classList.contains("dark"),
      meta: document.querySelector('meta[name="theme-color"][data-ouro-theme-color]')?.getAttribute("content") ?? null,
    }));
  const sprite = showcase.locator(".ouro-sprite");
  const where = () => sprite.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m41);
  const settled = () => page.waitForFunction(() => !document.querySelector("#ouro-ui .ouro-sprite")?.hasAttribute("data-ouro-settling"), null, { timeout: 10_000 });
  const note = showcase.locator(".showcase-note");
  const resetButton = showcase.getByRole("button", { name: "Reset", exact: true });

  // Ari, 2026-12-13 and 14: the tea showcase was 503px tall here and the checkout 339px; this one rests at about 320px.
  const resting = (await showcase.locator('[data-ouro="app-window"]').boundingBox()).height;
  assert.ok(resting <= 330, `The showcase stays compact at 1440px wide: ${resting}px tall`);
  assert.equal(await showcase.locator('[data-ouro="app-window"] [data-slot="title"]').textContent(), "Live on this page");
  const start = await html();
  assert.deepEqual([start.theme, start.dark], ["ouroboros", false], "The page starts in its own look, by day");
  assert.equal(await resetButton.count(), 0, "Reset waits until something changes");

  // The Palette repaints the whole page, and the browser's bar with it, and stays in step with the footer's picker.
  await showcase.getByRole("option", { name: "Coral" }).click();
  await page.waitForFunction(() => document.documentElement.getAttribute("data-theme") === "coral");
  const coral = await html();
  assert.notEqual(coral.meta, start.meta, "Coral repaints the browser's bar too");
  assert.match(await note.textContent(), /^Coral: /);

  // Night mode turns the whole page, the browser's bar included, to Coral by night.
  await showcase.getByRole("switch", { name: "Night mode" }).click();
  await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
  assert.equal((await html()).meta, "#051d15", "Night mode turns the browser's bar to Coral's night");
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".portrait-night")).display), "block", "Ari's portrait turns to dusk");
  assert.match(await note.textContent(), /^Coral by night: /);
  assert.ok(await resetButton.isVisible(), "Reset shows once something changed");

  // A tap on the stage sends Ouro there on Ouro's spring.
  const stage = showcase.locator(".ouro-stage");
  const box = await stage.boundingBox();
  assert.ok(Math.abs(await where()) < 1, "Ouro rests in the middle of his stage");
  await stage.click({ position: { x: box.width - 40, y: box.height / 2 } });
  await page.waitForFunction(() => document.querySelector("#ouro-ui .ouro-sprite")?.hasAttribute("data-ouro-settling"), null, { timeout: 5_000 });
  await settled();
  const tapped = await where();
  assert.ok(tapped > box.width / 2 - 80, `A tap near the stage's right edge sends Ouro there: ${tapped}px from the middle`);
  // Grab him and fling him left: he flies with the flick and lands on the stage.
  const ouro = await sprite.boundingBox();
  await page.mouse.move(ouro.x + ouro.width / 2, ouro.y + ouro.height / 2);
  await page.mouse.down();
  for (let step = 1; step <= 6; step++) {
    await page.mouse.move(ouro.x + ouro.width / 2 - step * 30, ouro.y + ouro.height / 2, { steps: 1 });
    await page.waitForTimeout(8);
  }
  await page.mouse.up();
  await settled();
  const flung = await where();
  assert.ok(flung < tapped - 150, `A flick throws Ouro: from ${tapped}px to ${flung}px`);
  assert.ok(Math.abs(flung) <= box.width / 2, "Ouro lands on his stage");
  assert.match(await note.textContent(), /^Whee/);

  // Surprise me: a fresh look and mood at once, and Celebrate's confetti over the stage.
  const before = await html();
  await press("Surprise me");
  await assert.doesNotReject(showcase.locator('[data-ouro="celebrate"][data-celebrate] [data-ouro-part="piece"]').first().waitFor({ state: "attached", timeout: 5_000 }), "Surprise me bursts Celebrate");
  const surprised = await html();
  assert.notEqual(surprised.theme, before.theme, "Surprise me picks a fresh look");
  assert.notEqual(surprised.dark, before.dark, "Surprise me changes the mood");
  await settled();

  // Reset puts the page back as it was found, in one press.
  await press("Reset");
  await page.waitForFunction(() => document.documentElement.getAttribute("data-theme") === "ouroboros" && !document.documentElement.classList.contains("dark"));
  assert.equal((await html()).meta, start.meta, "Reset puts the browser's bar back too");
  assert.equal(await page.evaluate(() => localStorage.getItem("theme")), "system", "Reset gives the light or dark choice back to the system");
  await assert.doesNotReject(resetButton.waitFor({ state: "detached", timeout: 5_000 }), "Reset goes once nothing is changed");
  await settled();
  assert.ok(Math.abs(await where()) < 1, "Reset brings Ouro home to the middle");

  // Copy for your agent opens the line to hand a coding agent, with Copy beside it, and closes it again.
  const handOff = showcase.getByRole("group", { name: "Want Ouro UI in your app? Hand this to your coding agent." });
  assert.equal(await handOff.count(), 0, "The hand-off waits until it is asked for");
  await press("Copy for your agent");
  await assert.doesNotReject(handOff.waitFor({ timeout: 5_000 }), "Copy for your agent opens the hand-off");
  assert.match(await handOff.textContent(), /Build this app's interface with Ouro UI\. Read https:\/\/ui\.ouroboros\.bot\/llms\.txt first and follow it\./);
  assert.ok(await handOff.getByRole("button", { name: "Copy" }).isVisible(), "Copy sits beside the line");
  await press("Copy for your agent");
  await assert.doesNotReject(handOff.waitFor({ state: "detached", timeout: 5_000 }), "Pressed again, it puts the hand-off away");

  // "Show me the parts" turns on X-ray over the whole page: an outline and a tag on every Ouro HX component, and the
  // button turns it off again.
  await page.waitForFunction(() => document.querySelector('#ouro-ui astro-island[component-export="XrayToggle"]')?.hasAttribute("ssr") === false);
  const showMe = showcase.getByRole("button", { name: "Show me the parts" });
  await showMe.click();
  await assert.doesNotReject(page.locator('[data-ouro="inspector"]').first().waitFor({ timeout: 10_000 }), "X-ray turns on");
  await page.waitForFunction(() => document.querySelectorAll('[data-ouro="inspector"] [data-ouro-part="tag"]').length > 5, null, { timeout: 10_000 });
  const tags = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-ouro="inspector"] [data-ouro-part="tag"]')].map((link) => new URL(link.href).pathname))]);
  for (const item of ["/docs/theme-picker/", "/docs/switch/", "/docs/slider/", "/docs/button/", "/docs/link/", "/docs/navbar/"]) assert.ok(tags.includes(item), `X-ray tags ${item} (tags: ${tags.join(", ")})`);
  await showcase.getByRole("button", { name: "Hide the parts" }).click();
  await assert.doesNotReject(page.locator('[data-ouro="inspector"]').waitFor({ state: "detached", timeout: 10_000 }), "X-ray turns off");
  assert.deepEqual(errors, [], "The page throws nothing");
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
    // FamilyBar marks its cut-off edges once it has measured its row, a frame or more after it hydrates.
    await phonePage.waitForFunction(() => document.querySelector("[data-ouro-family-row]")?.hasAttribute("data-before"), null, { timeout: 10_000 }).catch(() => {});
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
    // Every look shows whole inside the window, on the narrowest phone too.
    await phonePage.setViewportSize({ width: 320, height: 640 });
    await phonePage.locator("#ouro-ui .showcase").scrollIntoViewIfNeeded();
    await phonePage.waitForFunction(() => document.querySelector('#ouro-ui astro-island[component-export="OuroShowcase"]')?.hasAttribute("ssr") === false);
    const looks = await phonePage.evaluate(() => {
      const room = document.querySelector("#ouro-ui .showcase").getBoundingClientRect();
      const options = [...document.querySelectorAll('#ouro-ui [data-ouro="theme-picker"] [role="option"]')];
      return { count: options.length, cut: options.filter((option) => { const box = option.getBoundingClientRect(); return box.left < room.left || box.right > room.right; }).map((option) => option.textContent) };
    });
    assert.equal(looks.count, 5, "The palette offers five looks");
    assert.deepEqual(looks.cut, [], "No look runs out of the window at 320px");
  } finally {
    await phone.close();
  }
  console.log(`PASS: the type is calm at 1440px; "Live on this page" rests ${resting}px tall, its Palette and Night mode repaint the whole page and the browser's bar, Ouro leaps to a tap and flies on a flick, Surprise me bursts Celebrate, Reset puts the page back, and Copy for your agent opens and closes the hand-off; Show me the parts X-rays the page; the email address copies; footer alignment, Spoonjoy dark capture, the phone's five looks and FamilyBar hold.`);
} finally {
  await browser.close();
  await server.close();
}
