import type {NextConfig} from "next";
import {retiredOfferSlugs, retiredOfferTargets} from "./src/lib/service-offers";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return retiredOfferSlugs.map((slug) => {
      const target = retiredOfferTargets[slug];
      return {source: `/services/${slug}`, destination: target ? `/services/${target}` : "/services", permanent: true};
    });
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
