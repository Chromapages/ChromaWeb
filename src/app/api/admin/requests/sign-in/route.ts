import {z} from "zod";
import {readJsonBody} from "@/lib/http-json";
import {staffNoStore as headers} from "@/lib/intake-staff";
import {cancelStaffSignIn, staffSignIn, submitStaffEmailCode} from "@/app/portal-admin/actions";

const actions = {
  "sign-in": staffSignIn,
  "email-code": submitStaffEmailCode,
  cancel: cancelStaffSignIn,
};
const input = z.object({
  action: z.enum(["sign-in", "email-code", "cancel"]),
  fields: z.record(z.string(), z.string()),
});

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, {status: 403, headers});
  const read = await readJsonBody(request, 4096);
  if (!read.ok) return new Response(null, {status: read.status, headers});
  const parsed = input.safeParse(read.value);
  if (!parsed.success) return new Response(null, {status: 400, headers});
  const fields = new FormData();
  for (const [field, value] of Object.entries(parsed.data.fields)) fields.set(field, value);
  const result = await actions[parsed.data.action](fields);
  const responseHeaders = new Headers(headers);
  if (result.status === 429 && result.retryAt) {
    responseHeaders.set("Retry-After", String(Math.max(1, Math.ceil((Date.parse(result.retryAt) - Date.now()) / 1000))));
  }
  return Response.json(result, {headers: responseHeaders, status: result.status ?? 200});
}
