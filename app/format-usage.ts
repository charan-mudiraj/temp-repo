import type { DateRange } from "../lib/usage-data";

export const integers = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 2, minimumFractionDigits: 2 });
const decimals = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
export const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function formatRange(range: DateRange, formatter = shortDate) {
  return formatter.formatRange(new Date(range.from), new Date(range.to));
}

export function formatRate(value: number | null) {
  return value === null ? "—" : percent.format(value);
}

export function formatLatency(value: number | null) {
  return value === null ? "—" : decimals.format(value) + " ms";
}
