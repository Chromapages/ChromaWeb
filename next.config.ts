import type {NextConfig} from "next";
import {retiredOfferSlugs, retiredOfferTargets} from "./src/lib/service-offers";

const documentPolicy = [
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join("; ");

function scriptReportOnly(...sources: string[]) {
  // Collect browser-console evidence before restricting Next.js inline bootstrap scripts.
  return {
    key: "Content-Security-Policy-Report-Only",
    value: ["script-src 'self'", ...sources].join(" "),
  };
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return retiredOfferSlugs.map((slug) => {
      const target = retiredOfferTargets[slug];
      return {source: `/services/${slug}`, destination: target ? `/services/${target}` : "/services", permanent: true};
    });
  },
  poweredByHeader: false,
  headers() {
    return [
      {
        source: "/((?!_next/).*)",
        headers: [
          {key: "Content-Security-Policy", value: documentPolicy},
          {key: "Strict-Transport-Security", value: "max-age=300"},
          {key: "X-Content-Type-Options", value: "nosniff"},
          {key: "X-Frame-Options", value: "DENY"},
          {key: "Referrer-Policy", value: "strict-origin-when-cross-origin"},
          scriptReportOnly("https://www.googletagmanager.com", "https://connect.facebook.net"),
        ],
      },
      ...["/portal-admin/:path*", "/api/admin/requests/:path*"].map((source) => ({
        source,
        headers: [
          {
            key: "Content-Security-Policy",
            value: `${documentPolicy}; connect-src 'self'; frame-src 'none'`,
          },
          {key: "Cache-Control", value: "private, no-store"},
          // Native staff form posts still need an Origin before React hydrates.
          {key: "Referrer-Policy", value: source.startsWith("/portal-admin") ? "same-origin" : "no-referrer"},
          {key: "X-Robots-Tag", value: "noindex, nofollow"},
          scriptReportOnly(),
        ],
      })),
      {
        source: "/portal-admin/service-worker.js",
        headers: [{key: "Service-Worker-Allowed", value: "/portal-admin"}],
      },
      {
        source: "/studio/:path*",
        headers: [scriptReportOnly("https://core.sanity-cdn.com")],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/images/**",
      },
    ],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
