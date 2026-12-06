import type {NextConfig} from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [{
      source: "/invite/:token",
      headers: [
        {key: "Referrer-Policy", value: "no-referrer"},
        {key: "Cache-Control", value: "private, no-store"},
        {key: "X-Robots-Tag", value: "noindex, nofollow"},
      ],
    }];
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
