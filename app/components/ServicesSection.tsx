"use client";

import { useState } from "react";
import type { UsageReport } from "../../lib/usage";
import styles from "../dashboard.module.css";
import { ServiceChart, type ServiceMetric } from "./ServiceChart";
import { ServiceTable } from "./ServiceTable";

export function ServicesSection({ services }: { services: UsageReport["services"] }) {
  const [view, setView] = useState<"table" | "chart">("table");
  const [metric, setMetric] = useState<ServiceMetric>("errorRate");

  return (
    <section aria-labelledby="services-title" className={styles.serviceSection}>
      <div className={styles.sectionHeading}>
        <h2 id="services-title">Services</h2>
        <div role="group" aria-label="Service view" className={styles.viewPicker}>
          <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>Table</button>
          <button type="button" aria-pressed={view === "chart"} onClick={() => setView("chart")}>Chart</button>
        </div>
      </div>
      {view === "table"
        ? <ServiceTable services={services} />
        : <ServiceChart services={services} metric={metric} onMetricChange={setMetric} />}
    </section>
  );
}
