import "server-only";

export function staffResetUrl() {
  try {
    const origin = new URL(process.env.STAFF_PASSWORD_RESET_ORIGIN ?? "");
    const local = ["localhost", "127.0.0.1"].includes(origin.hostname);
    const allowedProtocol = origin.protocol === "https:" || (local && origin.protocol === "http:");
    if (!allowedProtocol || origin.href !== `${origin.origin}/`) return null;
    return new URL("/portal-admin/reset-password", origin).href;
  } catch {
    return null;
  }
}
