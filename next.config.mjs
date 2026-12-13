import { robotsHeaders } from "./lib/robots.js";

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  // Resolve canonical and social tags in the initial head for every crawler.
  htmlLimitedBots: /.*/,
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  experimental: {
    inlineCss: true,
  },
  images: {
    minimumCacheTTL: 31536000,
  },
  async headers() {
    return [
      ...robotsHeaders,
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        // Uploaded documents get the stricter sandbox policy from their route handlers.
        source: '/((?!api/pages/[^/]+/assets/|tools/[^/]+/app(?:/|$)).*)',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
      {
        source: '/icons/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/faahad.webp',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  }
};

export default nextConfig;
