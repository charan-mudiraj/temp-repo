"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { parseFilters } from "../../lib/usage";
import styles from "../dashboard.module.css";
import { Filters, type FilterOptions } from "./Filters";

export function DashboardControls(options: FilterOptions) {
  const [open, setOpen] = useState(false);
  const params = useSearchParams();
  const parsed = parseFilters(params);
  const filters = parsed.ok ? parsed.filters : {};

  return (
    <>
      <button
        type="button"
        className={styles.filterToggle}
        aria-expanded={open}
        aria-controls="dashboard-filters"
        onClick={() => setOpen(!open)}
      >
        Filters
      </button>
      <div id="dashboard-filters" className={styles.headerFilters} data-open={open}>
        <Filters key={params.toString()} filters={filters} {...options} />
      </div>
    </>
  );
}
