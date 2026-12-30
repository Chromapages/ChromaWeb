// Serve through Next.js so the host forwards the scope header on the worker response.
const worker = `const offlinePage = \`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ChromaPages Staff is offline</title>
<style>
  body{font:1rem/1.6 system-ui,sans-serif;color:#12192a;background:#f5f6f9;margin:0;padding:3rem 1.5rem}
  main{max-width:26rem;margin:auto}h1{line-height:1.15}a{display:inline-flex;align-items:center;min-height:44px;color:#2c3892;font-weight:650}
</style>
<main>
  <h1>You’re offline</h1>
  <p>Connect to the internet to open ChromaPages Staff.</p>
  <a href="/portal-admin">Try again</a>
</main>
</html>\`;

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin ||
      (url.pathname !== "/portal-admin" && !url.pathname.startsWith("/portal-admin/"))) return;

  // Staff documents always come from the server. The offline page contains no staff data.
  event.respondWith(fetch(request, {cache: "no-store"}).catch(() => new Response(offlinePage, {
    status: 503,
    headers: {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"},
  })));
});
`;

export const dynamic = "force-dynamic";

export function GET() {
  return new Response(worker, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Service-Worker-Allowed": "/portal-admin",
    },
  });
}
