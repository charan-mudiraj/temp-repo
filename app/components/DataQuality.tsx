import type { UsageReport } from "../../lib/usage";
import { shortDate } from "../format-usage";
import styles from "../dashboard.module.css";

const issueTitles = {
  duplicate: "Duplicate",
  conflict: "Conflicting record",
  "missing-latency": "Missing latency",
  "negative-cost": "Unverified cost",
  "missing-day": "Missing service-day",
  "invalid-row": "Invalid record",
};

export function DataQuality({ report }: { report: UsageReport }) {
  return (
    <details className={styles.panelDisclosure}>
      <summary>
        <span>Data quality</span>
        <span className={styles.disclosureCount}>{report.recordCount} of {report.expectedServiceDays} service-days usable</span>
      </summary>
      {report.issues.length === 0 ? <p>No data quality notes for this selection.</p> : (
        <ul className={styles.qualityList}>
          {report.issues.map((issue, index) => (
            <li key={index}>
              <strong>{issueTitles[issue.kind]}</strong>
              {issue.kind !== "invalid-row" && (
                <span>{shortDate.format(new Date(issue.date))} · {issue.service} · {issue.region}</span>
              )}
              <p>{issue.detail}</p>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
