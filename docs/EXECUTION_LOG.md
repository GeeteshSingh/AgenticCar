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

## Phase 2 — DONE; browser CSP verification pending
- `1e5861a`: added security.txt with an explicitly marked contact placeholder; owner must replace it. Existing immutable asset-cache rule retained.
- `ef2b454`: tightened Report-Only connect-src to the three statically configured Radio Browser API hosts; media and image HTTPS remain open. Browser/network validation is pending.
- `c188fd9`: distribution scripts reject `eval(` in any generated JS (stricter than only application code); existing localhost, source-path and brand checks retained.
- `ea8d88f`: CI production audit; `npm audit --omit=dev --audit-level=high` passed with zero findings. Dependabot major ignores were already present.
- `npm run test:all`: passed; 46 warnings; main 363,360 bytes gzip. Next: Phase 3 flow and UI.

## Phase 3 — implemented; browser acceptance pending
- `2fbfba2`: first-run hint on menu, pointer-specific copy and guarded storage.
- `24b0780`: pause settings action and touch confirmation. Initial direct lifecycle command lacked the alias loader; corrected command passed.
- `be529ec`, `2116354`: results route/share actions; the first phase check found a missing JSX brace, fixed on the first retry. Clipboard fallback tested.
- `7c7fa12`: radio lazy-chunk loading/retry state; optional live-stats fallback remains silent by design.
- `39cbbcc`: textarea focus and global reduced-motion safeguards. Existing radio states, respawn and map controls retained.
- `npm run test:all` passed after the JSX fix: 46 lint warnings; main 363,833 bytes gzip. Contrast, actual flip recovery, layout and browser behavior remain unverified until Phase 4.
- Next: Phase 4 browser and CLI tests.
