# Homepage sanity check — 2026-12-27T0630Z

- UTC: 2026-12-27T06:30Z (local 2026-12-27T03:30 -03)
- Command: `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- Result: **PASS** — exit 0, `✅ Homepage OK — no build-failed fallback detected`
- HTTP 200, `Content-Type: text/html; charset=utf-8`; script reports 109753 chars / 110293 bytes raw
- Page title: `Zion Tech Group | Advanced AI Services & IT Solutions`
- Build-failed indicators: 0/7; 0/8 including `under construction`. `A component was reporting an error.` occurs once (legitimate case-story copy, no `error:` marker).
- Independent verification: one cache-busted curl `?v=20261227T0630Z` (without `--compressed`): 110293 bytes, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, delta 0 B vs the stable build since 2026-12-21T0001Z (one fetch enough because the sha matched the stable build). Headers: `last-modified: Sun, 27 Dec 2026 05:40:25 GMT`, `etag: "6b30a4c9-1aed5"`, `content-length: 110293 = body`, `x-cache: HIT` (hits 1), `x-github-edge-region: brazilsouth`, `x-proxy-cache: MISS` → metadata-only, not a rebuild. Raw saved in scratch `homepage_now_20261227T0630.html`.
- Script integrity: 92 lines / 2519 bytes / sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d` on disk AND equal to `git show HEAD:automation/scripts/homepage_sanity_check.py`; mtime 2026-11-18 08:00:34 -03.
- Site health: healthy; no build-failed fallback.

## Post-mortem

- What went well — exact command exit 0 with deps OK, one byte-identical fetch against the known stable sha, script integrity verified on disk and against HEAD, report verified after write.
- What could be better — nothing substantive; the `last-modified` advance to 05:40:25 GMT today is metadata-only (body byte-identical), so it is not a rebuild and needs no action.

## Extracted rules

- [homepage cron run] → [run the exact command, then one cache-busted curl when the sha is already the known stable build; report script PASS and site health as separate statements]. [Script integrity: measure the executed copy under `automation/scripts/`, not the repo-root legacy copy.]
- [Metadata-only change] → [a new `last-modified`/etag with a byte-identical body is not a rebuild; record it as metadata-only, not stability and not failure].

## Gap check

- [GAP: jobs.json `last_run`/`next_run` still null for job `7a26255bf0b1` even though `*/30` is enabled — job telemetry is not maintained; cadence cannot be attributed from the job record.]
- No other gap.