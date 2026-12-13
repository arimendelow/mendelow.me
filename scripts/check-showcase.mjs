// node scripts/check-showcase.mjs <built folder>: plays the Ouro UI entry's checkout in a real browser. It starts with
// the agent's run waiting for you, two calls done and the checkout waiting, beside the prompt that holds the payment.
// Trying to pay as the agent is refused in the prompt's own words and leaves the checkout waiting; Pay settles the
// prompt, completes the checkout and ends on the hand-off, the line to paste into a coding agent with Copy beside it;
// Deny settles it and cancels the checkout with nothing charged; Try again starts over. Needs Playwright's Chromium
// (npx playwright install chromium).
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
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  await page.goto(`${server.origin}/#ouro-ui`);
  const showcase = page.locator("#ouro-ui");
  await showcase.locator(".showcase").scrollIntoViewIfNeeded();
  // Hydrated: the prompt answers a press.
  await page.waitForFunction(() => document.querySelector('#ouro-ui astro-island[component-export="OuroShowcase"]')?.hasAttribute("ssr") === false);
  const press = (name) => showcase.getByRole("button", { name, exact: true }).click();
  const prompt = showcase.locator('[data-ouro="permission-prompt"]');
  const checkout = showcase.locator('[data-ouro="tool-call"]').nth(2);
  const height = async () => (await showcase.locator('[data-ouro="app-window"]').boundingBox()).height;
  // Where each call in the agent's run stands, in order.
  const run = (want, message) =>
    assert.doesNotReject(
      page.waitForFunction((calls) => JSON.stringify([...document.querySelectorAll('#ouro-ui [data-ouro="tool-call"]')].map((call) => call.getAttribute("data-status"))) === calls, JSON.stringify(want), { timeout: 10_000 }),
      message,
    );

  await run(["done", "done", "waiting"], "The run starts with two calls done and the checkout waiting for you");
  assert.match(await checkout.textContent(), /Waiting for you/);
  for (const name of ["Deny", "Pay $24.80"]) assert.ok(await prompt.getByRole("button", { name, exact: true }).isVisible(), `The prompt offers ${name}`);
  // Ari, 2026-12-13: the tea showcase (503px tall here) took far too much room for what it was; the checkout stays under 400px.
  const resting = await height();
  assert.ok(resting <= 400, `The showcase stays compact at 1440px wide: ${resting}px tall`);

  // The agent's door has no Pay: the prompt's agent side refuses, in its own words, and the checkout keeps waiting.
  await press("Try paying as the agent");
  const refusal = showcase.locator(".showcase-refusal");
  await assert.doesNotReject(refusal.getByText("You can't answer a permission prompt for the person; only they can.").waitFor({ timeout: 10_000 }), "Trying to pay as the agent is refused");
  assert.match(await refusal.textContent(), /^Refused/);
  await run(["done", "done", "waiting"], "The agent's try leaves the checkout waiting");
  assert.equal(await prompt.getAttribute("data-decision"), null, "The agent's try leaves the prompt unanswered");
  assert.ok(Math.abs((await height()) - resting) < 0.5, "A refusal moves nothing");

  // Pay: the prompt says who allowed it, the checkout goes through, and the hand-off follows.
  await press("Pay $24.80");
  await assert.doesNotReject(prompt.getByText("Allowed by you from this page").waitFor({ timeout: 10_000 }), "Pay settles the prompt as allowed");
  await run(["done", "done", "done"], "Paying completes the checkout");
  assert.match(await checkout.textContent(), /Order #4812/);
  const handOff = showcase.getByRole("group", { name: "Want Ouro UI in your app? Hand it to your coding agent." });
  await assert.doesNotReject(handOff.waitFor({ timeout: 10_000 }), "Paying ends on the hand-off");
  assert.match(await handOff.textContent(), /Build this app's interface with Ouro UI\. Read https:\/\/ui\.ouroboros\.bot\/llms\.txt first and follow it\./);
  assert.ok(await handOff.getByRole("button", { name: "Copy" }).isVisible(), "Copy sits beside the line");
  // A row opened in this run starts closed in the next.
  const searched = showcase.getByRole("button", { name: /^Searched store/ });
  await searched.click();
  assert.equal(await searched.getAttribute("aria-expanded"), "true", "A row opens to what the store gave back");
  await press("Try again");
  await assert.doesNotReject(handOff.waitFor({ state: "detached", timeout: 10_000 }), "Try again puts the hand-off away");
  await run(["done", "done", "waiting"], "Try again starts the checkout over");
  assert.equal(await showcase.getByRole("button", { name: /^Searched store/ }).getAttribute("aria-expanded"), "false", "Try again closes a row opened in the last run");
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), "Deny", "Try again hands focus to the prompt's safe answer");

  // Deny: the prompt says who denied it, and the checkout is cancelled with nothing charged.
  await press("Deny");
  await assert.doesNotReject(prompt.getByText("Denied by you from this page").waitFor({ timeout: 10_000 }), "Deny settles the prompt as denied");
  await run(["done", "done", "failed"], "Denying cancels the checkout");
  assert.match(await checkout.textContent(), /\$0\.00 charged/);
  assert.equal(await handOff.count(), 0, "Denying offers no hand-off");
  await press("Try again");
  await run(["done", "done", "waiting"], "Try again starts the checkout over after a denial");
  // "Show me the parts" turns on X-ray over the whole page: an outline and a tag on every Ouro HX component, the
  // PermissionPrompt pointed out first, and the button turns it off again.
  await page.waitForFunction(() => document.querySelector('#ouro-ui astro-island[component-export="XrayToggle"]')?.hasAttribute("ssr") === false);
  const showMe = showcase.getByRole("button", { name: "Show me the parts" });
  await showMe.click();
  await assert.doesNotReject(page.locator('[data-ouro="inspector"]').first().waitFor({ timeout: 10_000 }), "X-ray turns on");
  await page.waitForFunction(() => document.querySelectorAll('[data-ouro="inspector"] [data-ouro-part="tag"]').length > 5, null, { timeout: 10_000 });
  const tags = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-ouro="inspector"] [data-ouro-part="tag"]')].map((link) => new URL(link.href).pathname))]);
  for (const item of ["/docs/permission-prompt/", "/docs/tool-call-group/", "/docs/tool-call/", "/docs/button/", "/docs/link/", "/docs/navbar/"]) assert.ok(tags.includes(item), `X-ray tags ${item} (tags: ${tags.join(", ")})`);
  await showcase.getByRole("button", { name: "Hide the parts" }).click();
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
  } finally {
    await phone.close();
  }
  console.log("PASS: the checkout waits for you, refuses the agent, settles on Pay or Deny and ends a payment on the hand-off; Show me the parts X-rays the page; the email address copies; footer alignment, Spoonjoy dark capture, and mobile FamilyBar hold.");
} finally {
  await browser.close();
  await server.close();
}
