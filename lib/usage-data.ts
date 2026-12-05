import { z } from "zod";
import { datesBetween } from "./dates";

const slug = z.string().trim().regex(/^[a-z0-9-]+$/i);
const rowSchema = z.object({
  date: z.iso.date(),
  service: slug,
  region: slug,
  requests: z.int().nonnegative(),
  errors: z.int().nonnegative(),
  p95_ms: z.number().nonnegative().nullable(),
  cost_usd: z.number(),
}).refine((row) => row.errors <= row.requests, {
  path: ["errors"],
  message: "Errors exceed requests.",
});

export type UsageRow = z.infer<typeof rowSchema>;
export type DateRange = { from: string; to: string };
type ServiceDay = Pick<UsageRow, "date" | "service" | "region">;

export type QualityIssue =
  | (ServiceDay & {
    kind: "duplicate" | "conflict" | "missing-latency" | "negative-cost" | "missing-day";
    detail: string;
  })
  | { kind: "invalid-row"; detail: string };

export type CleanUsage = {
  rows: UsageRow[];
  issues: QualityIssue[];
  bounds: DateRange | null;
  services: string[];
};

const reviewedConflict: UsageRow = {
  date: "2026-10-19",
  service: "Payments-API",
  region: "ap-south-1",
  requests: 588035,
  errors: 737,
  p95_ms: 46,
  cost_usd: 147.03,
};

function hasSameMetrics(a: UsageRow, b: UsageRow): boolean {
  return a.requests === b.requests && a.errors === b.errors
    && a.p95_ms === b.p95_ms && a.cost_usd === b.cost_usd;
}

function identify(row: UsageRow): ServiceDay {
  return { date: row.date, service: row.service.toLowerCase(), region: row.region.toLowerCase() };
}

export function cleanUsage(input: unknown): CleanUsage {
  const sourceRows = z.array(z.unknown()).parse(input);
  const issues: QualityIssue[] = [];
  const days = new Map<string, UsageRow[]>();
  const series = new Map<string, Set<string>>();
  const observedDates = new Set<string>();

  for (const [index, raw] of sourceRows.entries()) {
    const parsed = rowSchema.safeParse(raw);
    if (!parsed.success) {
      const fields = parsed.error.issues.map(({ path }) => path.join(".") || "record");
      issues.push({ kind: "invalid-row", detail: "Record " + (index + 1) + " has invalid fields: " + fields.join(", ") + "." });
      continue;
    }

    const row = parsed.data;
    const identity = identify(row);
    const seriesKey = identity.service + "|" + identity.region;
    const dayKey = seriesKey + "|" + row.date;
    observedDates.add(row.date);
    if (!series.has(seriesKey)) series.set(seriesKey, new Set());

    // This reviewed record resembles the missing gateway row. Its identity is unverified.
    if (
      row.date === reviewedConflict.date && row.service === reviewedConflict.service
      && row.region === reviewedConflict.region && hasSameMetrics(row, reviewedConflict)
    ) {
      issues.push({
        ...identity,
        kind: "conflict",
        detail: "Excluded the “Payments-API” row with 588,035 requests and 46 ms p95 because its service identity is unverified.",
      });
      continue;
    }

    const candidates = days.get(dayKey) ?? [];
    if (candidates.some((candidate) => hasSameMetrics(candidate, row))) {
      issues.push({ ...identity, kind: "duplicate", detail: "Counted identical measurements once." });
      continue;
    }
    candidates.push({ ...row, ...identity });
    days.set(dayKey, candidates);
  }

  const rows: UsageRow[] = [];
  for (const candidates of days.values()) {
    const row = candidates[0];
    const identity = identify(row);
    if (candidates.length > 1) {
      issues.push({ ...identity, kind: "conflict", detail: "Excluded conflicting measurements for this service-day." });
      continue;
    }
    rows.push(row);
    series.get(row.service + "|" + row.region)?.add(row.date);
    if (row.p95_ms === null) {
      issues.push({ ...identity, kind: "missing-latency", detail: "Latency is unavailable. Requests and errors are included." });
    }
    if (row.cost_usd < 0) {
      issues.push({ ...identity, kind: "negative-cost", detail: "Kept the reported negative cost. Verify it in the source." });
    }
  }

  const dates = [...observedDates].sort();
  const bounds = dates.length ? { from: dates[0], to: dates[dates.length - 1] } : null;
  const services = new Set<string>();
  if (bounds) {
    const expected = datesBetween(bounds.from, bounds.to);
    for (const [key, available] of series) {
      const [service, region] = key.split("|");
      services.add(service);
      for (const date of expected) {
        if (!available.has(date)) {
          issues.push({ date, service, region, kind: "missing-day", detail: "No usable measurements for this service-day." });
        }
      }
    }
  }

  rows.sort((a, b) => b.date.localeCompare(a.date) || a.service.localeCompare(b.service) || a.region.localeCompare(b.region));
  return { rows, issues, bounds, services: [...services].sort() };
}
