import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the page column and section rhythm are Ouro's PageShell and PageSection, not hand-rolled classes", () => {
  const css = read("src/styles/site.css");
  assert.doesNotMatch(css, /^\.wrap\s*\{/m);
  assert.doesNotMatch(css, /^\.section\s*\{/m);
  for (const path of ["src/components/sections.tsx", "src/components/Family.tsx", "src/layouts/Base.astro", "src/pages/index.astro", "src/pages/404.astro"]) {
    assert.doesNotMatch(read(path), /(?:class|className)=(?:"|\{`)(?:[^"`]*\s)?(wrap|section)\b/, `${path} still hand-rolls the shell`);
  }
  assert.match(read("src/components/Family.tsx"), /className=\{`footer-band \$\{gutters\}`\}/);
});

test("Spoonjoy ships light and dark captures that follow .dark and prefers-color-scheme", () => {
  const sections = read("src/components/sections.tsx");
  const css = read("src/styles/site.css");
  assert.match(sections, /className="shot-day"[^>]*src="\/assets\/spoonjoy-recipe\.webp"/);
  assert.match(sections, /className="shot-night"[^>]*src="\/assets\/spoonjoy-recipe-dark\.webp"/);
  assert.match(css, /\.dark\s+\.shot-night\s*\{\s*display:\s*block;\s*\}/);
  assert.match(css, /@media\s*\(prefers-color-scheme:\s*dark\)[\s\S]*html:not\(\.js\)\s+\.shot-night\s*\{\s*display:\s*block;\s*\}/);
});

test("Ouro MD's icon wears the app-icon tile treatment", () => {
  assert.match(read("src/components/sections.tsx"), /className="tool-mark-tile"[^>]*src="\/assets\/ouro-md-icon\.png"/);
  assert.match(read("src/styles/site.css"), /\.tool-mark-tile\s*\{[^}]*border:\s*1px solid var\(--border\)/);
});

test("the theme choice is applied before paint and offered in the footer, never the header", () => {
  assert.match(read("src/layouts/Base.astro"), /themePresetScript\(presetNames, /);
  assert.doesNotMatch(read("src/components/SiteNav.tsx"), /ThemePicker/);
  assert.match(read("src/components/FooterTheme.tsx"), /<ThemePicker /);
});

test("a light look beats :root, so choosing it changes the page", () => {
  assert.doesNotMatch(read("src/styles/themes.css"), /^\[data-theme=/m);
});

test("the showcase hand-off is Ouro's AgentHandoff, with no hand-rolled copy of it", () => {
  const showcase = read("src/components/OuroShowcase.tsx");
  const css = read("src/styles/site.css");
  assert.match(showcase, /<AgentHandoff /);
  assert.doesNotMatch(css, /\.showcase-handoff/);
});

test("Ouro tools use ItemGroup responsive columns (1/2/3 across phone/sm/lg)", () => {
  const sections = read("src/components/sections.tsx");
  assert.match(sections, /<ItemGroup\s+columns=\{\{\s*sm:\s*2,\s*lg:\s*3\s*\}\}\s+aria-label="What's in Ouro">/);
});
