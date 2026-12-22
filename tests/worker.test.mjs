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
