import { getUsageReport, parseFilters, toFilterQuery } from "../lib/usage";
import { usage } from "../lib/usage-source";
import { DailyRecords } from "./components/DailyRecords";
import { DataQuality } from "./components/DataQuality";
import { HeadlineMetrics } from "./components/HeadlineMetrics";
import { ServicesSection } from "./components/ServicesSection";
import { UsageApiViewer } from "./components/UsageApiViewer";
import { WeeklySignals } from "./components/WeeklySignals";
import styles from "./dashboard.module.css";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = parseFilters(await searchParams);
  const report = getUsageReport(usage, parsed.ok ? parsed.filters : {});
  const filtersQuery = toFilterQuery(report.filters);

  return (
    <main className={styles.main}>
      <h1 className={styles.visuallyHidden}>Service health</h1>
      {!parsed.ok ? <p className={styles.empty} role="alert">{parsed.error}</p> : (
        <>
          {report.recordCount > 0 ? (
            <>
              <HeadlineMetrics report={report} />
              <WeeklySignals report={report} />
              <ServicesSection services={report.services} />
              <DailyRecords key={filtersQuery} filtersQuery={filtersQuery} recordCount={report.recordCount} />
            </>
          ) : <p className={styles.empty}>No usage records match these filters.</p>}
          {(report.recordCount > 0 || report.issues.length > 0) && <DataQuality report={report} />}
          <UsageApiViewer key={filtersQuery} filtersQuery={filtersQuery} />
        </>
      )}
    </main>
  );
}
