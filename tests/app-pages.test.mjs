import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { problems } from "../scripts/app-pages.mjs";

test("an app's pages are held back when one the App Store links to is missing, or a file they use is", (t) => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), "app-pages-test-"));
  t.after(() => fs.rmSync(site, { recursive: true }));
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(site, file)), { recursive: true });
    fs.writeFileSync(path.join(site, file), text);
  };
  for (const page of ["index.html", "support/index.html", "404.html"]) write(`drift/${page}`, '<a href="/drift/support/#stuck">Support</a>');
  assert.deepEqual(problems(site, "drift"), ["/drift/privacy/index.html is missing"]);
  write("drift/privacy/index.html", '<link rel="stylesheet" href="/drift/brand.css"><a href="https://apps.apple.com/">App Store</a>');
  assert.deepEqual(problems(site, "drift"), ["/drift/privacy/index.html links to /drift/brand.css, which isn't there"]);
  write("drift/brand.css", "");
  assert.deepEqual(problems(site, "drift"), []);
});
