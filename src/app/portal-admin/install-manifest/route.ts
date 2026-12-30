import type {MetadataRoute} from "next";

export const dynamic = "force-dynamic";

export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: "/portal-admin",
    name: "ChromaPages Staff",
    short_name: "Chroma Staff",
    description: "The ChromaPages staff inbox and client projects workspace.",
    start_url: "/portal-admin",
    scope: "/portal-admin",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      {src: "/icon-192.png", sizes: "192x192", type: "image/png"},
      {src: "/icon-512.png", sizes: "512x512", type: "image/png"},
    ],
  };

  return Response.json(manifest, {
    headers: {"Content-Type": "application/manifest+json; charset=utf-8"},
  });
}
