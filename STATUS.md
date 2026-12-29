# WayFound integration status

Integration branch: `wayfound/graphics-realism-integration`. Initial working tree was clean. Remote refs were fetched on 2026-12-29.

## Branch reconciliation

The priority graphics, integration-2, polish-final, laptop-support, research-folio and vehicle-audio-improvements branches are ancestors of main. Thar-free-roam has no unique patch after cherry equivalence. Phase-9-optimization diverges from an old base and includes GLBs without verified provenance; it was not merged. Release-1 has unique browser test and documentation changes that merit targeted investigation. CSP, feedback and dependency branches contain changes requiring separate compatibility or product review; no wholesale merge was performed.

## Changes and verification

The highway renderer now reuses offset arrays and writes lane-marker indices without temporary arrays, and moves the deterministic hash function out of the instance loop. This is an allocation reduction, not a measured frame-rate improvement. Existing placement, collision behavior and rendering features are retained.

With the existing lockfile installed using `npm ci --ignore-scripts`, `npm test`, `npm run lint`, `npm run build`, `npm run check:dist` and `npm audit --omit=dev` passed. Lint emitted warnings. Build reports a large main chunk; the distribution budget still passes. Full browser results and visual/performance measurements are outstanding.

## Skills and assets

Local skills and Codex configuration were inventoried. External candidate skills and their licenses have not yet been reviewed or installed. No new assets or dependencies have been added, and no new asset provenance is claimed.

The existing scene uses deterministic instancing and pooled road strips, procedural vehicles and a day/night atmosphere. It does not yet satisfy the requested complete graphics stack, adaptive presets or visual acceptance. Historical browser failures include React removal errors, intentionally blocked requests counted as console errors, chunk loading failures and server contention; these need current reproduction before fixes are chosen. Playwright uses SwiftShader and cannot establish hardware performance targets.

The full Playwright command was attempted with npm offline to avoid installing an undeclared package. Its web server did not start; the configured `npx wrangler` is not installed or cached. No browser tests ran. The test server dependency must be resolved before historical failures can be confirmed.

## 2026-12-29 preview and road material

The integration workspace is served by Vite on localhost:5173 with HMR. A browser reached the menu after isolating Vite's dependency cache from the browser-test server. The test-only configuration uses port 5174 and its own cache; it excludes `api.spec.js` and `smoke.spec.js` because those exercise the Worker API or production response headers. The original full integration configuration remains unchanged and requires Wrangler. `npm run test:e2e:frontend` runs the remaining frontend suite without adding a dependency.

The highway road now uses a generated, deterministic repeating asphalt color texture, with UVs based on world distance so pooled strips retain alignment. This is a modest material improvement, not a sourced PBR texture set or a finished graphics vertical slice. Unit tests, lint, build and distribution budget passed after the change; lint retains existing warnings. The focused Chromium highway material test passed and confirmed all three map responses. A separate Chromium route test failed when Escape did not open the pause menu after the HUD appeared on Thar Free Roam; the cause is not yet confirmed. No performance measurements are available.

The highway now loads CC0 Asphalt 01 color, OpenGL normal and roughness maps, resized and encoded for delivery. See `docs/ASSET_MANIFEST.md` for provenance and sizes. Procedural color remains the loading fallback.

## Western Ghats and pause readiness

A compact art direction is in `docs/VISUAL_DIRECTION.md`. Western Ghats now replaces the repeated distant icosahedron ring with two fixed procedural ridge silhouettes. They are a low-cost approximation, not finished realistic terrain; the road, colliders and driving profile were not changed. Actual stationary 800×450 Chromium/SwiftShader screenshots use Western Ghats, Desert SUV, clear day, Low, chase camera, cycle and cruise disabled: `docs/screenshots/ghats-baseline-day.png` and `docs/screenshots/ghats-ridges-day.png`. Other lighting/weather comparisons and real-hardware performance remain outstanding.

The Thar Escape failure was reproduced by delaying the free-roam module: the HUD was usable before world-level input existed. Pause now belongs to the session and works while the world loads. The targeted delayed-load Chromium test passed. The broader Chromium drive flow timed out at its multi-viewport screenshot step after 90 seconds, before its keyboard and pause assertions; it did not pass. Unit tests, lint (with warnings), build and distribution check passed. The hero GLB has not been integrated: one documented CC-BY candidate has excluded logos, ~213k triangles and 97 meshes, and needs cleanup, optimization and device profiling. Wrangler remains unapproved and the Worker integration suite remains separate.
