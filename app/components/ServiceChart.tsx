import type { UsageReport } from "../../lib/usage";
import styles from "../dashboard.module.css";
import { formatLatency, formatRate, integers } from "../format-usage";

const metrics = {
  errorRate: { label: "Error rate", format: formatRate },
  requests: { label: "Requests", format: (value: number | null) => value === null ? "—" : integers.format(value) },
  medianDailyP95: { label: "Median daily p95", format: formatLatency },
};

export type ServiceMetric = keyof typeof metrics;

export function ServiceChart({ services, metric, onMetricChange }: {
  services: UsageReport["services"];
  metric: ServiceMetric;
  onMetricChange: (metric: ServiceMetric) => void;
}) {
  const { label, format } = metrics[metric];
  const rankedServices = [...services].sort((a, b) => (b[metric] ?? -1) - (a[metric] ?? -1));
  const maxValue = rankedServices[0]?.[metric] || 1;

  return (
    <div className={styles.chartPanel}>
      <label className={styles.chartMetric}>
        <span>Metric</span>
        <select value={metric} onChange={(event) => onMetricChange(event.target.value as ServiceMetric)}>
          {Object.entries(metrics).map(([key, { label }]) => <option value={key} key={key}>{label}</option>)}
        </select>
      </label>
      <ul role="list" aria-label={label + " by service"} className={styles.serviceBars}>
        {rankedServices.map((service) => {
          const value = service[metric];
          const flagged = Boolean(service.comparison?.flags.length);
          return (
            <li key={service.service} className={styles.serviceBarRow}>
              <span className={styles.barServiceName}>
                {service.service}
                {flagged && <span className={styles.review}>Review</span>}
              </span>
              <span className={styles.serviceBarTrack} aria-hidden="true">
                <span className={flagged ? styles.flaggedServiceBar : styles.serviceBar} style={{ width: ((value ?? 0) / maxValue * 100) + "%" }} />
              </span>
              <span className={styles.serviceBarValue}>{format(value)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
