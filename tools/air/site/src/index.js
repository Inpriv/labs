/**
 * air.inpriv.xyz — static site with an HTTP-to-HTTPS redirect.
 *
 * Assets are served by the Workers static-assets binding. Requests that reach
 * the custom domain over plain HTTP are sent to the same URL over HTTPS.
 */

const HOST = "air.inpriv.xyz";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = request.headers.get("host") || url.hostname;
    const proto = request.headers.get("x-forwarded-proto");

    if (host === HOST && proto === "http") {
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    return env.ASSETS.fetch(request);
  },
};
