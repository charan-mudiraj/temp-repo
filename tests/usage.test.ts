import { expect, test } from "vitest";
import rawUsage from "../data/service-usage.json";
import { cleanUsage} from "../lib/usage-data";

test("cleans the data correctly", () => {
  const data = cleanUsage(rawUsage);
  const records = (date: string, service: string) =>
    data.rows.filter((row) => row.date === date && row.service === service);

  expect(data.rows).toHaveLength(239);
  expect(data.services).toHaveLength(8);
  expect(records("2026-10-12", "payments-api").map((row) => row.requests)).toEqual([92895]);
  expect(records("2026-10-19", "payments-api").map((row) => row.requests)).toEqual([95398]);
  expect(records("2026-10-19", "web-gateway")).toHaveLength(0);
  expect(records("2026-10-05", "media-resize")[0]).toMatchObject({ p95_ms: null, requests: 56975, errors: 584 });
  expect(records("2026-10-09", "search")[0].cost_usd).toBe(-130.28);
  expect(data.issues.map(({ kind }) => kind).sort()).toEqual([
    "conflict", "duplicate", "missing-day", "missing-latency", "missing-latency", "negative-cost",
  ]);
});