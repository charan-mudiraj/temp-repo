import { z } from "zod";
import { addDays, datesBetween } from "./dates";
import { recordsPageSize } from "./pagination";
import type { CleanUsage, DateRange, UsageRow } from "./usage-data";

const dateFilter = z.union([z.literal(""), z.iso.date()]).optional();
const filterSchema = z.object({
  service: z.string().trim().toLowerCase().regex(/^[a-z0-9-]*$/).optional(),
  from: dateFilter,
  to: dateFilter,
  q: z.string().trim().max(100).optional(),
}).refine(({ from, to }) => !from || !to || from <= to, {
  path: ["to"],
  message: "End date must be on or after the start date.",
});

type Filter = z.infer<typeof filterSchema>;
type Query = URLSearchParams | Record<string, string | string[] | undefined>;

function queryValue(query: Query, field: string) {
  if (!(query instanceof URLSearchParams)) return query[field];
  const entries = query.getAll(field);
  return entries.length > 1 ? entries : entries[0];
}

export function parseFilters(query: Query) {
  const fields = Object.fromEntries(["service", "from", "to", "q"]
    .map((field) => [field, queryValue(query, field)]));
  const parsed = filterSchema.safeParse(fields);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path[0];
    const error = issue.code === "custom"
      ? issue.message
      : field === "from" || field === "to"
        ? "Enter valid start and end dates in YYYY-MM-DD format."
        : "Enter a single service and a search term of up to 100 characters.";
    return { ok: false, error } as const;
  }
  return { ok: true, filters: parsed.data } as const;
}

export function toFilterQuery(filters: Filter): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.int().positive());
const paginationSchema = z.object({
  page: positiveInteger.optional(),
  pageSize: positiveInteger.pipe(z.int().max(50)).optional(),
});

export function parseRecordsQuery(query: URLSearchParams) {
  const result = parseFilters(query);
  if (!result.ok) return result;
  const pagination = paginationSchema.safeParse({
    page: queryValue(query, "page"),
    pageSize: queryValue(query, "pageSize"),
  });
  if (!pagination.success) {
    return { ok: false, error: "Use a positive whole number for page and a pageSize between 1 and 50." } as const;
  }
  const { page = 1, pageSize = recordsPageSize } = pagination.data;
  return { ok: true, filters: result.filters, page, pageSize } as const;
}

export const alertThresholds = {
  errorRateIncrease: 0.005,
  latencyRelativeIncrease: 0.25,
  latencyIncreaseMs: 50,
  minimumDays: 6,
};

function matches(row: Pick<UsageRow, "date" | "service" | "region">, filters: Filter) {
  if (filters.service && row.service !== filters.service) return false;
  if (filters.from && row.date < filters.from) return false;
  if (filters.to && row.date > filters.to) return false;
  if (!filters.q) return true;
  const term = filters.q.toLowerCase();
  return row.service.includes(term) || row.region.includes(term);
}

export function getUsageRecordsPage(
  dataset: CleanUsage,
  filters: Filter,
  { page, pageSize }: { page: number; pageSize: number },
) {
  const rows: UsageRow[] = [];
  let remainingToSkip = (page - 1) * pageSize;
  if (remainingToSkip >= dataset.rows.length) return { page, pageSize, rows, hasNext: false };

  // Cleaned rows are already sorted newest first. Stop after finding one more matching row.
  for (const row of dataset.rows) {
    if (filters.from && row.date < filters.from) break;
    if (!matches(row, filters)) continue;
    if (remainingToSkip > 0) {
      remainingToSkip--;
      continue;
    }
    if (rows.length === pageSize) return { page, pageSize, rows, hasNext: true };
    rows.push(row);
  }
  return { page, pageSize, rows, hasNext: false };
}

export type UsageRecordsPage = ReturnType<typeof getUsageRecordsPage>;

function selectedRange(bounds: DateRange | null, filters: Filter): DateRange | null {
  if (!bounds) return null;
  const from = filters.from && filters.from > bounds.from ? filters.from : bounds.from;
  const to = filters.to && filters.to < bounds.to ? filters.to : bounds.to;
  return from <= to ? { from, to } : null;
}

export function summarizeUsage(rows: UsageRow[]) {
  let requests = 0;
  let errors = 0;
  const latencies: number[] = [];
  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
    if (row.p95_ms !== null) latencies.push(row.p95_ms);
  }
  latencies.sort((a, b) => a - b);
  const middle = Math.floor(latencies.length / 2);
  const medianDailyP95 = latencies.length === 0
    ? null
    : (latencies[middle] + latencies[Math.floor((latencies.length - 1) / 2)]) / 2;
  return { requests, errors, errorRate: requests === 0 ? null : errors / requests, medianDailyP95 };
}

function comparisonWindows(range: DateRange | null) {
  if (!range) return null;
  const prior = { from: addDays(range.to, -13), to: addDays(range.to, -7) };
  const recent = { from: addDays(range.to, -6), to: range.to };
  return prior.from >= range.from ? { prior, recent } : null;
}

function rowsInRange(rows: UsageRow[], range: DateRange) {
  return rows.filter((row) => row.date >= range.from && row.date <= range.to);
}

function summarizeWeek(rows: UsageRow[]) {
  const errorDays = new Set(rows.filter((row) => row.requests > 0).map((row) => row.date)).size;
  const latencyDays = new Set(rows.filter((row) => row.p95_ms !== null).map((row) => row.date)).size;
  return { ...summarizeUsage(rows), errorDays, latencyDays };
}

function compareService(rows: UsageRow[], windows: NonNullable<ReturnType<typeof comparisonWindows>>) {
  const prior = summarizeWeek(rowsInRange(rows, windows.prior));
  const recent = summarizeWeek(rowsInRange(rows, windows.recent));
  const { minimumDays, errorRateIncrease, latencyRelativeIncrease, latencyIncreaseMs } = alertThresholds;
  const errorChange = Math.min(prior.errorDays, recent.errorDays) >= minimumDays
    && recent.errorRate !== null && prior.errorRate !== null
    ? recent.errorRate - prior.errorRate
    : null;
  const latencyChange = Math.min(prior.latencyDays, recent.latencyDays) >= minimumDays
    && recent.medianDailyP95 !== null && prior.medianDailyP95 !== null
    ? recent.medianDailyP95 - prior.medianDailyP95
    : null;
  const flags: ("error-rate" | "latency")[] = [];
  if (errorChange !== null && errorChange + Number.EPSILON >= errorRateIncrease) flags.push("error-rate");
  if (
    latencyChange !== null && prior.medianDailyP95 !== null && latencyChange >= latencyIncreaseMs
    && latencyChange >= prior.medianDailyP95 * latencyRelativeIncrease
  ) {
    flags.push("latency");
  }
  const chartMetric = flags[0] === "error-rate" ? "errorRate" : "medianDailyP95";
  const trend = flags.length ? datesBetween(windows.prior.from, windows.recent.to).map((date) => ({
    date,
    value: summarizeUsage(rows.filter((row) => row.date === date))[chartMetric],
  })) : [];
  return { prior, recent, errorChange, latencyChange, flags, trend };
}

export function getUsageReport(dataset: CleanUsage, filters: Filter = {}) {
  const rows = dataset.rows.filter((row) => matches(row, filters));
  const range = selectedRange(dataset.bounds, filters);
  const windows = comparisonWindows(range);
  const serviceRows = new Map<string, UsageRow[]>();
  for (const row of rows) {
    const group = serviceRows.get(row.service) ?? [];
    group.push(row);
    serviceRows.set(row.service, group);
  }
  const services = [...serviceRows].map(([service, group]) => ({
    service,
    regions: [...new Set(group.map((row) => row.region))].sort(),
    ...summarizeUsage(group),
    comparison: windows ? compareService(group, windows) : null,
  }));
  services.sort((a, b) => Number(Boolean(b.comparison?.flags.length)) - Number(Boolean(a.comparison?.flags.length))
    || (b.errorRate ?? -1) - (a.errorRate ?? -1) || a.service.localeCompare(b.service));
  const issues = dataset.issues.filter((issue) => issue.kind === "invalid-row"
    ? !Object.values(filters).some(Boolean)
    : matches(issue, filters));

  return {
    recordCount: rows.length,
    filters,
    range,
    availableServices: dataset.services,
    availableRange: dataset.bounds,
    windows,
    summary: {
      ...summarizeUsage(rows),
      flaggedServices: services.filter((service) => service.comparison?.flags.length).length,
      comparedServices: services.filter(({ comparison }) => comparison
        && (comparison.errorChange !== null || comparison.latencyChange !== null)).length,
    },
    services,
    issues,
    expectedServiceDays: rows.length + issues.filter((issue) => issue.kind === "missing-day").length,
  };
}

export type UsageReport = ReturnType<typeof getUsageReport>;
