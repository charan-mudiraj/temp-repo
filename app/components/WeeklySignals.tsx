import type { UsageReport } from "../../lib/usage";
import { formatLatency, formatRange, formatRate } from "../format-usage";
import styles from "../dashboard.module.css";
import { TrendChart } from "./TrendChart";

export function WeeklySignals({ report }: { report: UsageReport }) {
  const { windows, summary } = report;
  const flagged = report.services.filter((service) => service.comparison?.flags.length);
  const status = !windows
    ? "Select at least 14 days with available data for a weekly comparison."
    : summary.comparedServices === 0
      ? "There aren’t enough reported days to compare this selection."
      : "No compared service crossed an alert threshold.";

  return (
    <section aria-labelledby="weekly-title" className={styles.weekly}>
      <div className={styles.sectionHeading}>
        <h2 id="weekly-title">Weekly signals</h2>
        {windows && <p>{formatRange(windows.prior)} vs. {formatRange(windows.recent)}</p>}
      </div>
      {flagged.length === 0 ? <p className={styles.statusMessage}>{status}</p> : (
        <div className={styles.alerts}>
          {flagged.map(({ service, comparison }) => comparison && windows && (
            <article className={styles.alert} key={service}>
              <div className={styles.alertContent}>
                <div className={styles.alertHead}>
                  <span className={styles.alertIcon} aria-hidden="true">!</span>
                  <h3>{service} needs attention</h3>
                </div>
                <dl className={styles.changes}>
                  {comparison.flags.includes("error-rate") && (
                    <div>
                      <dt>Error rate</dt>
                      <dd>{formatRate(comparison.prior.errorRate)} <span className={styles.to}>to</span> {formatRate(comparison.recent.errorRate)}</dd>
                    </div>
                  )}
                  {comparison.flags.includes("latency") && (
                    <div>
                      <dt>Median daily p95</dt>
                      <dd>{formatLatency(comparison.prior.medianDailyP95)} <span className={styles.to}>to</span> {formatLatency(comparison.recent.medianDailyP95)}</dd>
                    </div>
                  )}
                </dl>
              </div>
              <TrendChart comparison={comparison} windows={windows} />
            </article>
          ))}
        </div>
      )}
      <details className={styles.alertRules}>
        <summary>How alerts work</summary>
        <p>Error rate is total errors divided by total requests. A flag appears if the rate increases by at least 0.5 percentage points, or if the median of reported daily p95 values increases by at least 25% and 50 ms. Each metric needs six reported days in both weeks.</p>
      </details>
    </section>
  );
}
