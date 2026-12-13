// Shared by the App Router metadata and the HTTP headers in next.config.mjs.
export const publicRobots = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
export const privateRobots = "noindex, nofollow";
export const searchRobots = "noindex, follow";

function header(value) {
  return [{ key: "X-Robots-Tag", value }];
}

// Next applies the last matching header. Keep exceptions after the public default.
export const robotsHeaders = [
  { source: "/((?!_next/|robots\\.txt$|sitemap\\.xml$).*)", headers: header(publicRobots) },
  { source: "/blog", has: [{ type: "query", key: "q" }], headers: header(searchRobots) },
  ...["/admin/:path*", "/blog/admin/:path*", "/login/:path*", "/page-generator/:path*",
    "/api/:path*", "/tools/:slug/app/:path*"].map(source => ({
      source, headers: header(privateRobots),
    })),
];
