import { getUsageRecordsPage, parseRecordsQuery } from "../../../../lib/usage";
import { usage } from "../../../../lib/usage-source";

export function GET(request: Request) {
  const result = parseRecordsQuery(new URL(request.url).searchParams);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json(getUsageRecordsPage(usage, result.filters, result));
}
