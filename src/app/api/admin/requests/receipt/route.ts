import {z} from "zod";
import {readJsonBody} from "@/lib/http-json";
import {getCurrentIntakeSession, intakeAccessError, staffNoStore as headers} from "@/lib/intake-staff";
import {findIntakeByReceipt, intakeErrorStatus} from "@/lib/intake-store";

const lookupSchema = z.strictObject({
  reference: z.string().trim().toUpperCase().regex(/^REQ-[1-9]\d{0,18}$/),
});

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return Response.json({success: false, code: "denied"}, {status: 403, headers});
  }

  const session = await getCurrentIntakeSession(true, "activity");
  const denied = intakeAccessError(session, request.headers.get("x-staff-account"));
  if (denied) return denied;

  const body = await readJsonBody(request, 256);
  if (!body.ok) return Response.json({success: false, message: body.message}, {status: body.status, headers});
  const lookup = lookupSchema.safeParse(body.value);
  if (!lookup.success) {
    return Response.json({success: false, message: "Enter the full receipt reference, including REQ-."}, {status: 400, headers});
  }

  try {
    const found = await findIntakeByReceipt(lookup.data.reference);
    if (!found) {
      return Response.json({success: false, message: "No inquiry matches that receipt."}, {status: 404, headers});
    }
    return Response.json({success: true, request: found}, {headers});
  } catch (error) {
    return Response.json({success: false, message: "Couldn’t look up the receipt. Try again."}, {status: intakeErrorStatus(error), headers});
  }
}
