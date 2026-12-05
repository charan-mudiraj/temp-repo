"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../dashboard.module.css";

type ApiResult = { json: string } | { error: string };

export function UsageApiViewer({ filtersQuery }: { filtersQuery: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const endpoint = "/api/usage" + (filtersQuery ? "?" + filtersQuery : "");

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();

    async function loadResponse() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        const data: ApiResult = response.ok
          ? { json: JSON.stringify(await response.json(), null, 2) }
          : { error: "The Usage API returned HTTP " + response.status + "." };
        if (!controller.signal.aborted) setResult(data);
      } catch {
        if (!controller.signal.aborted) setResult({ error: "Couldn’t load the Usage API response." });
      }
    }

    void loadResponse();
    return () => controller.abort();
  }, [endpoint, open]);

  function showResponse() {
    if (!dialog.current || dialog.current.open) return;
    setResult(null);
    dialog.current.showModal();
    setOpen(true);
  }

  return (
    <footer className={styles.usageApiFooter}>
      <button type="button" className={styles.apiViewerButton} aria-haspopup="dialog" onClick={showResponse}>
        Usage API
      </button>
      <dialog ref={dialog} className={styles.usageApiDialog} aria-labelledby="usage-api-title" onClose={() => setOpen(false)}>
        <div className={styles.usageApiHeading}>
          <h2 id="usage-api-title">Usage API response</h2>
          <form method="dialog">
            <button type="submit" className={styles.apiViewerButton}>Close</button>
          </form>
        </div>
        <a href={endpoint} target="_blank" rel="noreferrer" className={styles.usageApiEndpoint}>Open endpoint</a>
        {result === null
          ? <p className={styles.usageApiMessage} role="status">Loading response…</p>
          : "error" in result
            ? <p className={styles.usageApiMessage} role="alert">{result.error}</p>
            : <pre tabIndex={0} role="region" aria-label="JSON response" className={styles.usageApiCode}>{result.json}</pre>}
      </dialog>
    </footer>
  );
}
