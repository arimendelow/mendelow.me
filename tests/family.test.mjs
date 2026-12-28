// src/family.json is a byte-for-byte copy of the family's canonical link list, ourostack/.github brand/family.json.
// When GitHub answers, the copy must match it. Offline, or on a server error of GitHub's, the test says so and skips.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const CANONICAL = 'https://raw.githubusercontent.com/ourostack/.github/main/brand/family.json';
const copy = fs.readFileSync(new URL('../src/family.json', import.meta.url));

test('src/family.json lists the family in order, with mendelow.me among them', () => {
  const { links } = JSON.parse(copy.toString('utf8'));
  assert.deepEqual(links.map(link => link.id), ['ouro', 'ouro-ui', 'spoonjoy', 'ari', 'github']);
  assert.equal(links.find(link => link.id === 'ari').href, 'https://mendelow.me/');
});

test('src/family.json matches the canonical file byte for byte', async t => {
  let response;
  try {
    response = await fetch(CANONICAL, { signal: AbortSignal.timeout(10_000) });
    if (response.status >= 500) throw new Error(`HTTP ${response.status}`);
  } catch (error) {
    t.skip(`GitHub didn't answer (${error.message})`);
    return;
  }
  assert.ok(response.ok, `${CANONICAL} answered HTTP ${response.status}`);
  const canonical = Buffer.from(await response.arrayBuffer());
  assert.ok(copy.equals(canonical), `src/family.json differs from ${CANONICAL}; copy it again`);
});
