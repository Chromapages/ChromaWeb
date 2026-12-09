import {z} from "zod";

export const clientPortalEnabled = () => process.env.CLIENT_PORTAL_ENABLED === "1";

const recordPath = /^\/portal\/(projects|requests)\/([^/?#]+)$/;

export function clientReturnPath(value: unknown) {
  if (typeof value !== "string" || value.length > 1000) return "/portal";
  const [pathname, query] = value.split("?", 2);
  const match = recordPath.exec(pathname);
  if (pathname !== "/portal" && !(match && z.uuid().safeParse(match[2]).success)) return "/portal";
  const page = new URLSearchParams(query).get("page");
  return page && /^[1-9]\d{0,3}$/.test(page) ? `${pathname}?page=${page}` : pathname;
}
