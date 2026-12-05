import { getUsageReport, parseFilters } from "../../../lib/usage";
import { usage } from "../../../lib/usage-source";

export function GET(request: Request) {
  const result = parseFilters(new URL(request.url).searchParams);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json(getUsageReport(usage, result.filters));
}
