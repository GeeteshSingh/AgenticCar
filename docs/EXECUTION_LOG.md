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

## Phase 4 — BLOCKED: browser gate not met
- `d310af6`: installed approved @playwright/test; Chromium, Firefox and WebKit downloads succeeded. `618112e`, `6924c18`, `58a33f5`, `48aa6ad`, `7c04f2c`, `a059490`: Playwright configuration, initial specs, CLI, workflow and screenshots.
- Local CLI against Wrangler passed root headers, stats, HEAD 405, /privacy, /terms, old brand 404, immutable assets, invalid JSON 400, oversized 413, heartbeat 200 and repeat 429.
- Full Playwright run: 13 passed, 46 failed, 4 skipped. Per project (pass/fail/skip): chromium-1366 2/6/1; chromium-1920 2/6/1; pixel-5 2/7/0; firefox 4/4/1; webkit 1/7/1; iphone-13 1/8/0; iphone-landscape 1/8/0.
- Exact recurring failures: `NotFoundError: Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node`; `Failed to load resource: net::ERR_FAILED` in intentionally blocked API/chunk scenarios; `TypeError: Failed to fetch dynamically imported module`; route pause locator timed out; local Wrangler logged `SQLITE_BUSY_RECOVERY`. Browser failures must be investigated; do not enforce CSP.
- `npm run test:all` initially failed on Oxlint false-positive `react-hooks(rules-of-hooks)` for the Playwright fixture callback named `use`; renamed it `runFixture` in the working tree and reran successfully: 46 warnings, main 363,833 bytes gzip. This fix is UNCOMMITTED.
- Automated approval service hit its usage limit while attempting to validate and commit a follow-up change. No approval was granted; do not bypass it. Subsequent Git commits/pushes and final clean-worktree verification remain blocked until approval is available.

## Phase 5 — PARTIAL
- `a955e2d`: README test/CLI and isolated Worker instructions and `docs/QA_CHECKLIST.md` manual checks. Preview availability is stated cautiously rather than asserting Durable Objects cannot have preview URLs.
- Next: resolve approval access; inspect and fix/record browser failures with the specified two-attempt policy; complete missing browser scenarios and cross-browser verification; commit the fixture and this log; push and rerun checks. Phase 6 is not started.

## Chromium serial baseline — 2026-11-29
- `npx playwright test --list`: 63 tests in seven files. `--project=chromium-1366 --project=chromium-1920 --workers=1 --max-failures=3 --reporter=line`: 1 passed, 3 failed, 14 did not run; stopped at the requested failure limit.
- Group A — intentional blocked chunk requests treated as unexpected console errors: two specs, `chunks.spec.js` free-roam and optional counter; errors include `Failed to load resource: net::ERR_FAILED` and `TypeError: Failed to fetch dynamically imported module`.
- Group B — DOM removal: two specs (`chunks.spec.js` free-roam and `flow.spec.js`); `Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.` Root component not yet confirmed.
- Groups overlap: the free-roam failure contains both A and B. The 14 unrun tests have no baseline result in this run. Next: reproduce DOM error with trace, then isolate expected blocked-request errors per test.
- Trace with `--trace=on` reproduced the DOM error. Instrumenting `Node.removeChild` identified the `<Html>` loading portal in `src/game/GameCanvas.jsx`: React tried to remove its `Loading free roam…` child after it was already detached. This is an app error, not a test-only error. Replaced the portal fallback with a DOM loading indicator outside the canvas; the previously failing Chromium driving-flow test passed (1/1). A sandboxed attempt could not reach npm for Wrangler; the local test succeeded with network access.
- Test infrastructure: globally one worker; Durable Object API spec serial; explicit per-test blocked-URL allowances for chunk and API tests, including the expected failed dynamic-import exception only for the named blocked chunk. Targeted Chromium API/chunk/smoke: 5 passed after one refinement to include that exception; other page errors and CSP violations remain failures.
- Full desktop Chromium run before readiness fixes: 13 passed, 3 failed, 2 skipped (18 total). Radio failure involved unfocused panel and the deliberately 404 logo. Route failure occurred on the free-roam route because the HUD appeared before the lazy world and keyboard handlers were ready. Explicit panel/canvas focus, a test-specific logo allowlist, and waiting for the free-roam loading status resolved the targeted failures: radio 1/1 and routes 1/1 passed in Chromium 1366.
- Full serial suite after fixes: 34 passed, 25 failed, 4 skipped (63 total). Project pass/fail/skip: chromium-1366 8/0/1; chromium-1920 8/0/1; pixel-5 9/0/0; firefox 6/2/1; webkit 1/7/1; iphone-13 1/8/0; iphone-landscape 1/8/0. Firefox reports `JSHandle@object` and `error loading dynamically imported module` for deliberately blocked chunks. WebKit reports the report-only CSP has no report-to and will have no effect, as well as browser-specific dynamic-import error messages. Local Wrangler also logged `DO_ALARM` without details. These failures remain unresolved; CSP stays report-only. No failing assertions were disabled. Further focused diagnosis and up to two targeted fixes are required before applying the requested fixme policy.
- `npm run test:all`: exit 0; main JS 361,276 bytes gzip vs 371,786-byte budget; Vite large-chunk and config-loader warnings remain. No claim of complete cross-browser CSP coverage.

## Browser failure isolation — separate project baselines
- Firefox: 6 pass, 2 fail, 1 skip. Both failures are `chunks.spec.js` intentional-abort cases: `JSHandle@object` and `pageerror: error loading dynamically imported module: http://127.0.0.1:8788/assets/FreeRoamWorld-D571aaP0.js`. Verdict TEST NOISE provisionally; only intentional blocked imports reported it.
- WebKit: 1 pass, 7 fail, 1 skip; iPhone 13 and iPhone landscape: each 1 pass, 8 fail. Affected `chunks`, `flow`, `mobile` (iPhones), `radio`, `routes`, and `smoke` specs report: `The Content Security Policy ... was delivered in report-only mode, but does not specify a 'report-to'; the policy will have no effect. Please either add a 'report-to' directive, or deliver the policy via the 'Content-Security-Policy' header.` Verdict TEST NOISE for console gating, and an ENVIRONMENT/verification limitation for CSP reporting; real securitypolicyviolation events must still fail.
- WebKit/iPhone `chunks.spec.js` additionally reports `pageerror: Importing a module script failed.` and `TypeError: Importing a module script failed.` after intentional aborts. Verdict TEST NOISE provisionally, constrained to those tests; browser provides no URL. No independent WebGL failure was observed in these runs.
- Firefox/WebKit targeted chunk and smoke suites: 4/4 passed each after resolving the browser-specific console object to text, matching the deliberately blocked chunk URL, and allowing only WebKit's exact report-only diagnostic. Actual securitypolicyviolation events still fail. WebKit rendered the tested flows here; no WebGL-based skips were added.
- `DO_ALARM` originates at `worker/liveStatsHttp.js` guardAlarm, called by `worker/liveStats.js` alarm; the same code exists on origin/main, so this is PRODUCTION-RELEVANT pending root-cause investigation. The log intentionally suppresses the exception, so the previous runs did not capture a stack.
- Final separate project runs (pass/fail/skip): chromium-1366 8/0/1, chromium-1920 8/0/1, pixel-5 9/0/0, firefox 8/0/1, webkit 8/0/1, iphone-13 9/0/0, iphone-landscape 9/0/0. Total 59 passed, 4 skipped. No fixmes added. `npm run test:all` passed, lint 48 warnings, main 361,276 bytes gzip.
- Local `wrangler dev --local --port 8793` with temporary stack instrumentation and one GET stats observed for 60 seconds did not reproduce DO_ALARM; stopped the server and restored the instrumentation. No stack captured, so cause remains BLOCKED/PRODUCTION-RELEVANT: identical handler is on origin/main. When cleanup succeeds, presence rows older than 450,000 ms and start hashes older than 24 hours are removed; failed cleanup currently schedules another alarm after 60 seconds, so no hard deletion guarantee exists during persistent failures. No runtime fix claimed.
