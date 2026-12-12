import {NextRequest} from "next/server";
import {afterEach, expect, it, vi} from "vitest";
import {proxy} from "./proxy";

vi.mock("./lib/client-portal", () => ({}));
vi.mock("./lib/intake-staff", () => ({}));
vi.mock("./sanity/lib/env", () => ({projectId: ""}));
afterEach(() => vi.unstubAllEnvs());

function request(path: string, method = "GET", host = "www.chromapages.com") {
  return new NextRequest("https://" + host + path, {headers: {host}, method});
}

it.each(["307", "308"])("limits the %s canonical redirect to public reads", async status => {
  vi.stubEnv("CHROMA_WWW_REDIRECT", status);
  for (const method of ["GET", "HEAD"]) {
    const response = await proxy(request("/contact?service=website-app-care", method));
    expect(response.status).toBe(Number(status));
    expect(response.headers.get("location")).toBe("https://chromapages.com/contact?service=website-app-care");
  }
  expect((await proxy(request("/contact", "POST"))).headers.has("location")).toBe(false);
  expect((await proxy(request("/privacy", "GET", "chromapages.com"))).headers.has("location")).toBe(false);
  expect((await proxy(request("/login"))).headers.get("location")).toContain("/contact?reason=client");
});

it("returns a temporary, uncached response when the CMS is unconfigured", async () => {
  vi.stubEnv("CHROMA_WWW_REDIRECT", "");
  const response = await proxy(request("/services/website-app-care"));
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.text()).toContain("mailto:support@chromapages.com");
});
