// The site's files, as built. www goes to the bare name; public/_headers sets how long each file is kept.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== "www.mendelow.me") return env.ASSETS.fetch(request);
    url.hostname = "mendelow.me";
    return Response.redirect(url, 301);
  },
};
