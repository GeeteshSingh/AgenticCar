# Release execution log

## Phase 0 — DONE
- Base: origin/main `0a78fe0`; release branch created from it.
- integration-2, polish-final, csp-enforce-2, pill-spacing, respawn-map, laptop-support, polish and research-folio are not contained in main.
- `npm ci && npm run test:all`: passed; 25 TAP tests, 23 passed, 2 skipped; legacy scripts also passed. Lint: 43 warnings. Main JS: 367,047 bytes gzip; budget 371,786 bytes.
- `npm audit --omit=dev`: 0 vulnerabilities (exit 0).
- Next: merge integration-2, then polish-final; preserve both sides of conflicts.

## Phase 1 — DONE for merged features; browser confirmation pending
- `bb939eb`: merged integration-2 without conflicts; full tests passed.
- `c4eb8b3`: merged polish-final; resolved audio impact-speed versus gesture-unlock and radio hotkey-guard versus logo/focus conflicts by retaining both; full tests passed.
- Existing: shared hotkey guard and tests, lazy map and radio, gesture-based audio unlock, sessionStorage heartbeat timestamp, radio logo fallback, field identifiers and sheet controls. Runtime browser verification remains Phase 4.
- Main JS: 363,360 bytes gzip, below 371,786; lint: 46 warnings. Next: Phase 2 security.
