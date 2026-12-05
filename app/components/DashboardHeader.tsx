import { Suspense } from "react";
import { usage } from "../../lib/usage-source";
import styles from "../dashboard.module.css";
import { DashboardControls } from "./DashboardControls";

export function DashboardHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Suspense fallback={null}>
          <DashboardControls availableServices={usage.services} availableRange={usage.bounds} />
        </Suspense>
      </div>
    </header>
  );
}
