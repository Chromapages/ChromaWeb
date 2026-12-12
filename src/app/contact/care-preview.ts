import "server-only";

// Only the isolated development database may accept the shorter research form.
export function canPreviewCare() {
  return process.env.NODE_ENV === "development" && process.env.SUPABASE_URL === "http://127.0.0.1:55421";
}
