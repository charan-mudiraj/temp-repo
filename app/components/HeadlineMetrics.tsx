import type { UsageReport } from "../../lib/usage";
import { formatRate, integers } from "../format-usage";
import styles from "../dashboard.module.css";

export function HeadlineMetrics({ report }: { report: UsageReport }) {
  const { summary, services } = report;
  return (
    <dl className={styles.metrics} aria-label="Usage totals for the selected dates">
      <div className={styles.metric}>
        <dt>Total requests</dt>
        <dd>{integers.format(summary.requests)}</dd>
        <dd className={styles.metricCaption}>{services.length} {services.length === 1 ? "service" : "services"} with data</dd>
      </div>
      <div className={styles.metric}>
        <dt>Error rate</dt>
        <dd>{formatRate(summary.errorRate)}</dd>
        <dd className={styles.metricCaption}>{integers.format(summary.errors)} errors across all matched requests</dd>
      </div>
      <div className={summary.flaggedServices > 0 ? styles.flaggedMetric : styles.metric}>
        <dt>Services flagged</dt>
        <dd>{summary.comparedServices > 0 ? summary.flaggedServices : "—"}</dd>
        <dd className={styles.metricCaption}>
          {summary.comparedServices > 0
            ? summary.comparedServices + " compared week over week"
            : "Weekly comparison unavailable"}
        </dd>
      </div>
    </dl>
  );
}
