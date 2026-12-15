import {authorizeTriage, dispatchTriage, triageHeaders as headers} from "@/lib/inquiry-handoff";

export async function POST(request: Request) {
  const config = authorizeTriage(request, "dispatchKey");
  if (!config) return new Response(null, {status: 401, headers});
  try {
    const result = await dispatchTriage(config, null);
    return Response.json(result, {status: result.unconfirmed ? 503 : 200, headers});
  } catch {
    return new Response(null, {status: 503, headers});
  }
}
