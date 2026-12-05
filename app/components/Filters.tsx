import type { UsageReport } from "../../lib/usage";
import styles from "../dashboard.module.css";

export type FilterOptions = Pick<UsageReport, "availableServices" | "availableRange">;

export function Filters({ filters, availableServices, availableRange }: FilterOptions & {
  filters: UsageReport["filters"];
}) {
  return (
    <form action="/" method="get" className={styles.filters} aria-label="Filter usage">
      <label className={styles.field}>
        <span>Service</span>
        <select name="service" defaultValue={filters.service ?? ""}>
          <option value="">All services</option>
          {filters.service && !availableServices.includes(filters.service) && (
            <option value={filters.service}>{filters.service}</option>
          )}
          {availableServices.map((service) => <option key={service}>{service}</option>)}
        </select>
      </label>
      <label className={styles.field}>
        <span>From</span>
        <input type="date" name="from" defaultValue={filters.from ?? availableRange?.from} />
      </label>
      <label className={styles.field}>
        <span>To</span>
        <input type="date" name="to" defaultValue={filters.to ?? availableRange?.to} />
      </label>
      <label className={styles.field}>
        <span>Search service or region</span>
        <span className={styles.searchField}>
          <input type="search" name="q" maxLength={100} placeholder="e.g. payments or eu-west" defaultValue={filters.q} />
        </span>
      </label>
      <div className={styles.filterActions}>
        <button type="submit">Apply filters</button>
        <a href="/">Reset</a>
      </div>
    </form>
  );
}
