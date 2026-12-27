// The apps' own pages, served here: mendelow.me/drift/ and mendelow.me/anyhoo/, each with its privacy and support pages.
// Each app keeps its pages in docs/ in its own repository, where its checks hold them to what the app does (Anyhoo's
// compare the privacy page with what the app sends). The build copies them in as they are, so each keeps its own look.
//
//   node scripts/app-pages.mjs <builtSite>            copy the pages into a built site, and record which ones
//   node scripts/app-pages.mjs --changed <liveSite>   say true when the live site doesn't have the newest pages
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const APPS = { drift: "https://github.com/ourostack/drift.git", anyhoo: "https://github.com/ourostack/anyhoo.git" };
const RECORD = "app-pages.json";
// The addresses the App Store and the apps link to.
const PAGES = ["index.html", "privacy/index.html", "support/index.html", "404.html"];

/** What is wrong with an app's pages at <site>/<app>: a page that is missing, or a link to a file that is. */
export function problems(site, app) {
  const missing = PAGES.filter((page) => !fs.existsSync(path.join(site, app, page))).map((page) => `/${app}/${page} is missing`);
  const pages = fs.readdirSync(path.join(site, app), { recursive: true }).filter((file) => file.endsWith(".html"));
  for (const page of pages) {
    const html = fs.readFileSync(path.join(site, app, page), "utf8");
    for (const [, link] of html.matchAll(/\s(?:href|src)="(\/[^"#?]*)/g)) {
      const file = path.join(site, link.endsWith("/") ? `${link}index.html` : link);
      if (!fs.existsSync(file)) missing.push(`/${app}/${page} links to ${link}, which isn't there`);
    }
  }
  return missing;
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim();

/** Each app's docs/ folder at its newest commit: the checkout, and the folder's hash. */
function newest(work) {
  return Object.entries(APPS).map(([app, repository]) => {
    const checkout = path.join(work, app);
    git("clone", "--quiet", "--depth", "1", "--filter=blob:none", "--no-checkout", repository, checkout);
    return { app, checkout, hash: git("-C", checkout, "rev-parse", "HEAD:docs") };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "app-pages-"));
  try {
    const apps = newest(work);
    const record = Object.fromEntries(apps.map(({ app, hash }) => [app, hash]));
    if (process.argv[2] === "--changed") {
      const live = await fetch(new URL(RECORD, process.argv[3]), { cache: "no-store" });
      const served = live.ok ? await live.json() : {};
      console.log(apps.some(({ app, hash }) => served[app] !== hash));
    } else {
      const site = path.resolve(process.argv[2]);
      for (const { app, checkout } of apps) {
        git("-C", checkout, "sparse-checkout", "set", "docs");
        git("-C", checkout, "checkout", "--quiet");
        fs.cpSync(path.join(checkout, "docs"), path.join(site, app), { recursive: true, filter: (file) => path.basename(file) !== ".nojekyll" });
        const wrong = problems(site, app);
        if (wrong.length) throw new Error(wrong.join("\n"));
      }
      fs.writeFileSync(path.join(site, RECORD), `${JSON.stringify(record)}\n`);
      console.log(`Copied in the pages of ${apps.map(({ app }) => app).join(" and ")}.`);
    }
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}
