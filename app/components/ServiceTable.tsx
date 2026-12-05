import type { UsageReport } from "../../lib/usage";
import { formatLatency, formatRate, integers } from "../format-usage";
import styles from "../dashboard.module.css";

export function ServiceTable({ services }: { services: UsageReport["services"] }) {
  return (
    <div className={styles.tablePanel}>
      <div className={styles.scrollTable} role="region" aria-label="Service metrics" tabIndex={0}>
        <table className={styles.table}>
          <thead>
            <tr><th scope="col">Service</th><th scope="col">Requests</th><th scope="col">Error rate</th><th scope="col">Median daily p95</th><th scope="col">Weekly status</th></tr>
          </thead>
          <tbody>
            {services.map((service) => {
              const comparison = service.comparison;
              const flagged = Boolean(comparison?.flags.length);
              const compared = comparison && (comparison.errorChange !== null || comparison.latencyChange !== null);
              return (
                <tr key={service.service}>
                  <th scope="row">
                    {service.service}
                    <span className={styles.region}>{service.regions.join(", ")}</span>
                  </th>
                  <td>{integers.format(service.requests)}</td>
                  <td>{formatRate(service.errorRate)}</td>
                  <td>{formatLatency(service.medianDailyP95)}</td>
                  <td><span className={flagged ? styles.review : compared ? styles.within : styles.unavailable}>
                    {flagged ? "Review" : compared ? "Within thresholds" : "Unavailable"}
                  </span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
