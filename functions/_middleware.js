// Nifty — redirect handler (Cloudflare Pages Function). v3
// Managed by the dashboard — 301 Redirect Bulk Delete & Replace. Do not edit by hand.
//
// Jobs (all run ONLY after normal serving, and only when a request would otherwise 404 — real pages,
// assets and existing redirects are never touched; a path that looks like a file is left alone):
//  1) If this site has a live custom domain, send the Cloudflare *.pages.dev duplicate address to that
//     domain with a 301 (so the pages.dev copy doesn't linger or get indexed).
//  2) Old/deleted URL -> its redirect target, DIRECTLY. These sites use trailing-slash URLs, so an old
//     link requested without its slash (or in the wrong case) — exactly what Google indexed and what
//     people click — matches neither an asset nor Cloudflare's slash/case-sensitive _redirects, and
//     404s. REDIRECTS below is this site's own redirect map, keyed by the canonical (lowercase + single
//     trailing slash) old path; we send the visitor STRAIGHT to the final target in ONE 301 — no
//     /old -> /old/ -> /target chain, whatever capitalisation or trailing slash they used.
//  3) Otherwise, if only the slash/case differs from a real page, send them to its canonical form.

const REDIRECTS = {"/shower-repair-sydney/":"/leaking-shower-repairs/","/nsw/leak-detection-bexley/":"/nsw/leaking-shower-repairs-bayside/","/nsw/leak-detection-mascot/":"/nsw/leaking-shower-repairs-bayside/","/nsw/leak-detection-rockdale/":"/nsw/leaking-shower-repairs-bayside/","/nsw/leak-detection-blacktown/":"/nsw/leaking-shower-repairs-blacktown/","/nsw/leak-detection-quakers-hill/":"/nsw/leaking-shower-repairs-blacktown/","/nsw/leak-detection-seven-hills/":"/nsw/leaking-shower-repairs-blacktown/","/nsw/leak-detection-burwood/":"/nsw/leaking-shower-repairs-burwood/","/nsw/leak-detection-croydon/":"/nsw/leaking-shower-repairs-burwood/","/nsw/leak-detection-enfield/":"/nsw/leaking-shower-repairs-burwood/","/nsw/leak-detection-concord/":"/nsw/leaking-shower-repairs-canada-bay/","/nsw/leak-detection-drummoyne/":"/nsw/leaking-shower-repairs-canada-bay/","/nsw/leak-detection-rhodes/":"/nsw/leaking-shower-repairs-canada-bay/","/nsw/leak-detection-auburn/":"/nsw/leaking-shower-repairs-cumberland/","/nsw/leak-detection-guildford/":"/nsw/leaking-shower-repairs-cumberland/","/nsw/leak-detection-merrylands/":"/nsw/leaking-shower-repairs-cumberland/","/nsw/leak-detection-beecroft/":"/nsw/leaking-shower-repairs-hornsby/","/nsw/leak-detection-cherrybrook/":"/nsw/leaking-shower-repairs-hornsby/","/nsw/leak-detection-hornsby/":"/nsw/leaking-shower-repairs-hornsby/","/nsw/leak-detection-hunters-hill/":"/nsw/leaking-shower-repairs-hunters-hill/","/nsw/leak-detection-woolwich/":"/nsw/leaking-shower-repairs-hunters-hill/","/nsw/leak-detection-ashfield/":"/nsw/leaking-shower-repairs-inner-west/","/nsw/leak-detection-leichhardt/":"/nsw/leaking-shower-repairs-inner-west/","/nsw/leak-detection-marrickville/":"/nsw/leaking-shower-repairs-inner-west/","/nsw/leak-detection-st-ives/":"/nsw/leaking-shower-repairs-ku-ring-gai/","/nsw/leak-detection-turramurra/":"/nsw/leaking-shower-repairs-ku-ring-gai/","/nsw/leak-detection-wahroonga/":"/nsw/leaking-shower-repairs-ku-ring-gai/","/nsw/leak-detection-greenwich/":"/nsw/leaking-shower-repairs-lane-cove/","/nsw/leak-detection-lane-cove/":"/nsw/leaking-shower-repairs-lane-cove/","/nsw/leak-detection-riverview/":"/nsw/leaking-shower-repairs-lane-cove/","/nsw/leak-detection-carlingford/":"/nsw/leaking-shower-repairs-parramatta/","/nsw/leak-detection-epping/":"/nsw/leaking-shower-repairs-parramatta/","/nsw/leak-detection-parramatta/":"/nsw/leaking-shower-repairs-parramatta/","/nsw/leak-detection-coogee/":"/nsw/leaking-shower-repairs-randwick/","/nsw/leak-detection-maroubra/":"/nsw/leaking-shower-repairs-randwick/","/nsw/leak-detection-randwick/":"/nsw/leaking-shower-repairs-randwick/","/nsw/leak-detection-eastwood/":"/nsw/leaking-shower-repairs-ryde/","/nsw/leak-detection-gladesville/":"/nsw/leaking-shower-repairs-ryde/","/nsw/leak-detection-ryde/":"/nsw/leaking-shower-repairs-ryde/","/nsw/leak-detection-west-ryde/":"/nsw/leaking-shower-repairs-ryde/","/nsw/leak-detection-baulkham-hills/":"/nsw/leaking-shower-repairs-the-hills-shire/","/nsw/leak-detection-castle-hill/":"/nsw/leaking-shower-repairs-the-hills-shire/","/nsw/leak-detection-kellyville/":"/nsw/leaking-shower-repairs-the-hills-shire/","/nsw/leak-detection-bondi/":"/nsw/leaking-shower-repairs-waverley/","/nsw/leak-detection-dover-heights/":"/nsw/leaking-shower-repairs-waverley/","/nsw/leak-detection-waverley/":"/nsw/leaking-shower-repairs-waverley/","/nsw/leak-detection-artarmon/":"/nsw/leaking-shower-repairs-willoughby/","/nsw/leak-detection-chatswood/":"/nsw/leaking-shower-repairs-willoughby/","/nsw/leak-detection-willoughby/":"/nsw/leaking-shower-repairs-willoughby/","/nsw/leak-detection-bellevue-hill/":"/nsw/leaking-shower-repairs-woollahra/","/nsw/leak-detection-rose-bay/":"/nsw/leaking-shower-repairs-woollahra/","/nsw/leak-detection-vaucluse/":"/nsw/leaking-shower-repairs-woollahra/","/page-not-found/":"/","/category/uncategorized/":"/blogs/","/feed/":"/blogs/"};

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);

  // Health check — lets the dashboard confirm the handler is live on a site.
  if (url.pathname.toLowerCase() === "/__nifty-redirect-handler") {
    return new Response("nifty-redirect-handler-ok", {
      status: 200,
      headers: { "content-type": "text/plain", "cache-control": "no-store", "x-robots-tag": "noindex" },
    });
  }

  // 1) Send the Cloudflare *.pages.dev duplicate address to the live domain (301).
  if (url.hostname.endsWith(".pages.dev")) {
    url.protocol = "https:";
    url.hostname = "fixleakingshowers.com.au";
    return Response.redirect(url.toString(), 301);
  }

  const res = await next();
  if (res.status !== 404) return res;

  const path = url.pathname;
  const last = path.split("/").pop() || "";
  if (/\.[a-z0-9]{1,8}$/i.test(last)) return res; // looks like a file — leave alone

  // Canonical page form on these trailing-slash sites: lowercase, exactly one trailing slash.
  const canonical = path.toLowerCase().replace(/\/+$/, "") + "/";

  // 2) Old/deleted URL with a redirect -> straight to the final target (one hop), any case/slash.
  const target = REDIRECTS[canonical];
  if (target) return Response.redirect(new URL(target, url).toString(), 301);

  // 3) Only slash/case differs from a real page -> canonical form (the page itself then serves it).
  if (canonical !== path && canonical !== "/") {
    const u = new URL(url.toString());
    u.pathname = canonical;
    return Response.redirect(u.toString(), 301);
  }
  return res;
}
