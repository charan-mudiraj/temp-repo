"use client";

import { useEffect, useState } from "react";
import type { UsageRecordsPage } from "../../lib/usage";
import { integers } from "../format-usage";
import styles from "../dashboard.module.css";
import { DailyRecordsTable } from "./DailyRecordsTable";

export function DailyRecords({ filtersQuery, recordCount }: { filtersQuery: string; recordCount: number }) {
  const [request, setRequest] = useState<{ page: number } | null>(null);
  const [records, setRecords] = useState<UsageRecordsPage | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const params = new URLSearchParams(filtersQuery);
    params.set("page", String(request.page));

    async function fetchRecords() {
      try {
        const response = await fetch("/api/usage/records?" + params, { signal: controller.signal });
        if (!response.ok) throw new Error("Records request failed");
        const result: UsageRecordsPage = await response.json();
        if (!controller.signal.aborted) {
          setRecords(result);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    void fetchRecords();
    return () => controller.abort();
  }, [filtersQuery, request]);

  function loadPage(page: number) {
    setStatus("loading");
    setRequest({ page });
  }

  const offset = records ? (records.page - 1) * records.pageSize : 0;
  const loading = status === "loading";

  return (
    <details className={styles.panelDisclosure} onToggle={(event) => {
      if (event.currentTarget.open && request === null) loadPage(1);
    }}>
      <summary><span>Daily records</span><span className={styles.disclosureCount}>{integers.format(recordCount)} records</span></summary>
      {(loading || (records && records.rows.length > 0)) && (
        <DailyRecordsTable rows={loading ? null : records?.rows ?? []} />
      )}
      {request && (
        <div className={styles.recordsPagination}>
          <span role="status">
            {loading ? "Loading daily records…" : records && (
              records.rows.length > 0
                ? "Showing " + integers.format(offset + 1) + "–" + integers.format(offset + records.rows.length)
                  + " of " + integers.format(recordCount)
                : "No records on this page."
            )}
          </span>
          {records && (records.page > 1 || records.hasNext) && (
            <nav aria-label="Daily records pages" className={styles.recordsPageActions}>
              <button type="button" disabled={loading || records.page === 1} onClick={() => loadPage(records.page - 1)}>Previous</button>
              <button type="button" disabled={loading || !records.hasNext} onClick={() => loadPage(records.page + 1)}>Next</button>
            </nav>
          )}
          {status === "error" && (
            <div className={styles.recordsLoadError}>
              <span role="alert">Daily records couldn’t be loaded.</span>
              <button type="button" onClick={() => loadPage(request.page)}>Retry</button>
            </div>
          )}
        </div>
      )}
    </details>
  );
}
