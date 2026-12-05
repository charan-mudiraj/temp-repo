import type { UsageRow } from "../../lib/usage-data";
import { recordsPageSize } from "../../lib/pagination";
import { currency, formatLatency, integers, shortDate } from "../format-usage";
import styles from "../dashboard.module.css";

const columns = ["Date", "Service", "Requests", "Errors", "p95 latency", "Cost (USD)"];

export function DailyRecordsTable({ rows }: { rows: UsageRow[] | null }) {
  return (
    <div className={styles.scrollTable} role="region" aria-label="Daily usage records" aria-busy={rows === null} tabIndex={0}>
      <table className={styles.table}>
        <thead>
          <tr>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {rows === null ? Array.from({ length: recordsPageSize }, (_, index) => (
            <tr aria-hidden="true" key={index} className={styles.skeletonRow}>
              {columns.map((column) => (
                <td key={column}>
                  <span className={styles.skeletonBar} />
                  {column === "Service" && <span className={styles.skeletonSecondary} />}
                </td>
              ))}
            </tr>
          )) : rows.map((row) => (
            <tr key={[row.date, row.service, row.region].join("|")}>
              <td><time dateTime={row.date}>{shortDate.format(new Date(row.date))}</time></td>
              <th scope="row">{row.service}<span className={styles.region}>{row.region}</span></th>
              <td>{integers.format(row.requests)}</td>
              <td>{integers.format(row.errors)}</td>
              <td>{formatLatency(row.p95_ms)}</td>
              <td className={row.cost_usd < 0 ? styles.warning : undefined}>
                {currency.format(row.cost_usd)}{row.cost_usd < 0 && <span className={styles.region}>Verify cost</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
