import type { NextConfig } from "next";

// The Content-Security-Policy is set per request in `proxy.ts` because it needs
// a fresh nonce. These headers are static and safe to apply to every route.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Reuse a rendered page segment for 30 seconds so switching months on
    // /transaksi does not re-run the same queries. Mutations call
    // revalidateFinance(), which invalidates the affected paths.
    staleTimes: {
      dynamic: 30,
    },
  },
  async redirects() {
    return [
      // The separate ledgers and the category page were merged into the main
      // flows. Keep old bookmarks working.
      { source: "/histori", destination: "/transaksi", permanent: true },
      { source: "/kategori", destination: "/pengaturan#kategori", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
