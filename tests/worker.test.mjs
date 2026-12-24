import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../worker/index.js";

const env = { ASSETS: { fetch: (request) => new Response(request.url) } };

test("www goes to the same address on the bare name, and the bare name gets the site's files", async () => {
  const www = await worker.fetch(new Request("https://www.mendelow.me/a?b=1"), env);
  assert.equal(www.status, 301);
  assert.equal(www.headers.get("location"), "https://mendelow.me/a?b=1");
  assert.equal(await (await worker.fetch(new Request("https://mendelow.me/a"), env)).text(), "https://mendelow.me/a");
});

test("a browser keeps a file for as long as _headers says, and never keeps that one is missing", async () => {
  const kept = "public, max-age=31536000, immutable";
  for (const [status, expected] of [[200, kept], [304, kept], [404, "no-store"]]) {
    const assets = { fetch: async () => new Response(null, { status, headers: { "cache-control": kept } }) };
    const response = await worker.fetch(new Request("https://mendelow.me/_astro/a.css"), { ASSETS: assets });
    assert.deepEqual([response.status, response.headers.get("cache-control")], [status, expected]);
  }
});
