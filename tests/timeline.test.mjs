// Each era's heading on the timelines links to that era's own place on the page, so a person can share it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const source = fs.readFileSync(new URL('../src/components/sections.tsx', import.meta.url), 'utf8');

test('every timeline era has an id, and its heading links to it', () => {
  const beats = [...source.matchAll(/<li className="beat"([^>]*)>\s*<h3 className="beat-when">([\s\S]*?)<\/h3>/g)];
  assert.ok(beats.length >= 10, 'the timelines have their eras');
  assert.equal(beats.length, (source.match(/className="beat-when"/g) ?? []).length, 'every era heading follows its beat');
  const ids = new Set();
  for (const [, attrs, heading] of beats) {
    const id = attrs.match(/id="([^"]+)"/)?.[1];
    assert.ok(id, `an era has no id: ${heading.trim().slice(0, 60)}`);
    assert.ok(!ids.has(id), `${id} is used twice`);
    ids.add(id);
    assert.match(heading, new RegExp(`href="#${id}"`), `${id}'s heading does not link to it`);
  }
});

test('every era heading is its linked date over its title, with a pause between them for a screen reader', () => {
  const headings = [...source.matchAll(/<h3 className="beat-when">([\s\S]*?)<\/h3>/g)].map(([, heading]) => heading);
  for (const heading of headings) {
    const parts = heading.match(/^\s*<span className="beat-date">\s*<Link href="#[^"]+" tone="secondary">([^<]+)<\/Link>\s*<\/span>\s*<span className="sr-only">, <\/span>\s*([^<]+?)\s*$/);
    assert.ok(parts, `an era heading is not a date over a title: ${heading.trim().slice(0, 80)}`);
    assert.doesNotMatch(parts[2], /[.,]$/, `${parts[1]}'s title ends on its own punctuation`);
  }
});
