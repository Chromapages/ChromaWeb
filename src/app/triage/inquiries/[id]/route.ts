import {authorizeTriage, triageHeaders as headers, triageSummary} from "@/lib/inquiry-handoff";

export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  const config = authorizeTriage(request, "readKey");
  if (!config) return new Response(null, {status: 401, headers});
  try {
    const summary = await triageSummary(config, (await params).id);
    return summary ? Response.json(summary, {headers}) : new Response(null, {status: 404, headers});
  } catch {
    return new Response(null, {status: 503, headers});
  }
}
