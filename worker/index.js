// The site's files, as built. www goes to the bare name; public/_headers sets how long each file is kept.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.mendelow.me") {
      url.hostname = "mendelow.me";
      return Response.redirect(url, 301);
    }
    const file = await env.ASSETS.fetch(request);
    if (file.status < 400) return file;
    // _headers covers a missing file too, and a browser that kept that answer would go without the file for a year.
    const missing = new Response(file.body, file);
    missing.headers.set("cache-control", "no-store");
    return missing;
  },
};
