import type { UsageReport } from "../../lib/usage";
import { formatLatency, formatRange, formatRate, shortDate } from "../format-usage";
import styles from "../dashboard.module.css";

type Comparison = NonNullable<UsageReport["services"][number]["comparison"]>;
type Windows = NonNullable<UsageReport["windows"]>;

export function TrendChart({ comparison, windows }: { comparison: Comparison; windows: Windows }) {
  const errorRate = comparison.flags.includes("error-rate");
  const format = errorRate ? formatRate : formatLatency;
  const max = Math.max(...comparison.trend.map(({ value }) => value ?? 0), 1e-6);
  const label = errorRate ? "Daily error rate" : "Daily p95 latency";

  return (
    <figure className={styles.trend}>
      <figcaption>{label}</figcaption>
      <div className={styles.bars} role="img" aria-label={label + ". " + comparison.trend
        .map(({ date, value }) => shortDate.format(new Date(date)) + " " + (value === null ? "unavailable" : format(value))).join(", ")}>
        {comparison.trend.map(({ date, value }, index) => (
          <span className={styles.barSlot} key={date} title={shortDate.format(new Date(date)) + " · " + format(value)}>
            <span className={index < 7 ? styles.priorBar : styles.recentBar}
              style={{ height: value === null ? "0" : Math.max(3, value / max * 100) + "%" }} />
          </span>
        ))}
      </div>
      <div className={styles.trendDates}>
        <span>{formatRange(windows.prior)}</span>
        <span>{formatRange(windows.recent)}</span>
      </div>
    </figure>
  );
}
