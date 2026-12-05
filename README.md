# Service Watch

An operations dashboard for the October 2026 usage snapshot. It shows traffic, error rate, and services that crossed a weekly alert threshold. The service table and daily records give the operations lead a place to investigate.

## Run locally

Start the app with Docker Desktop or Docker Engine and Compose running.

~~~sh
docker compose up --build
~~~

Open [localhost:3002](http://localhost:3002). Set `DASHBOARD_PORT` to use a different host port. Run `docker compose down` to remove the container.

Use Node 24 and npm for development.

~~~sh
npm ci
npm run dev
~~~

Run `npm test`, `npm run typecheck`, and `npm run build` to check the project. Vercel can build the repository with its Next.js preset and Node 24. The JSON snapshot ships with the app.

## API and filters

`GET /api/usage` returns the record count, summary metrics, per-service comparisons, and data quality notes for the selected view. Daily rows are served by `GET /api/usage/records`.

~~~text
/api/usage?service=search&from=2026-10-24&to=2026-10-30&q=ap-southeast
~~~

`service` selects an exact service. `from` and `to` are inclusive dates in `YYYY-MM-DD` format. `q` matches any part of a service name or region, ignoring case. All filters combine. Malformed or reversed date ranges return HTTP 400. A valid query with no matching records returns HTTP 200 with an empty result.

The records endpoint accepts the same filters plus `page` (default 1) and `pageSize` (default 10, maximum 50). It returns `rows`, `page`, `pageSize`, and `hasNext`, with matching rows ordered by date descending and then by service and region. Valid pages beyond the end return an empty list. Invalid pagination returns HTTP 400.

~~~text
/api/usage/records?service=search&page=2&pageSize=10
~~~

The server loads the bundled snapshot for analytics. The dashboard fetches the first batch of daily rows when the Daily records panel opens, then requests one page at a time.

## Data handling

The source file contains 241 records. There are 240 after collapsing the exact `payments-api` duplicate from October 12, and 239 usable service-days after the October 19 review below.

| Finding | Handling |
| --- | --- |
| Conflicting October 19 payments records | The `Payments-API` row with 588,035 requests and 46 ms p95 resembles the missing `web-gateway` row. Its identity is unverified, so the dashboard excludes it, retains the regular `payments-api` row, and reports a missing gateway day. |
| Two missing p95 measurements | Traffic and errors are included. The latency values are displayed as unavailable and omitted from latency medians. |
| Negative October 9 search cost | The reported −$130.28 is retained and flagged for verification. |

Rows are validated at runtime. Any other service, region, and date with conflicting measurements is reported and excluded. The source snapshot is preserved.

## Weekly alert

The comparison uses two consecutive seven-day calendar windows ending at the latest date in the selected range. An error rate uses the sum of errors divided by the sum of requests. Latency uses the median of available daily p95 values. Each metric needs at least six reported days in both windows.

A service is flagged if its error rate rises by at least 0.5 percentage points, or if its median daily p95 rises by at least 25% and 50 ms. In the full snapshot, `search` is the only service flagged. Its error rate went from 0.84% to 2.70%, and its median daily p95 went from 264 ms to 1,102 ms.
