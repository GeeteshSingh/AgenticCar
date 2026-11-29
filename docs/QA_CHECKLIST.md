# QA checklist

## Known failures

- [ ] The secret supercar has no dedicated audio profile and uses the SUV fallback (`config-integrity.test.mjs`). Add and verify its own profile.
- [ ] Free-roam traffic has no player collision detection (`tunneling.test.mjs`). Implement collision checks and verify them in the browser.

Record commit/build: __________  Date: __________  Tester: __________

1. [ ] **QA-01 Devices:** On desktop Chrome, Safari and Firefox, Android Chrome and iPhone Safari, open the game, rotate and resize. Expected: controls remain usable without overlap in portrait and landscape.
2. [ ] **QA-02 Routes:** Start every highway route, Jammu & Kashmir and Thar free-roam on Low, Medium and High, by day and night. On a LAN dev server (`npm run dev -- --host`), open `?stats` and record frame time, draw calls and triangles. Expected: each route loads and remains playable; record measurements rather than assuming a target.
3. [ ] **QA-03 Vehicles:** Select each vehicle and drive to its limit; compare speedometer and engine, try H horn, bicycle bell and rider models. Expected: speed matches its configured limit and each sound and rider is appropriate.
4. [ ] **QA-04 Slow network:** Throttle to Slow 4G, select free-roam and open the shop. Force a chunk request offline, then restore network and use Retry; repeat for shop and choose close. Expected: loading/error states appear, retry reloads, and closing resumes the game.
5. [ ] **QA-05 Free-roam:** Steer, reverse, stop and navigate intersections, visit stops and open Desert Market. Add items and reload. Expected: saved list persists; nothing can be purchased or delivered.
6. [ ] **QA-06 Billboards:** Drive past billboards and finish a run. Expected: ads are readable, labelled Sponsored and listed in Road Finds.
7. [ ] **QA-07 Radio:** Play, pause, change station, try an unavailable stream, location and background tab. Expected: controls work or provide a clear error, without unexpected playback.
8. [ ] **QA-08 Settings:** Change sound, quality, day/night and reduced motion; reload. Expected: selected values persist and apply.
9. [ ] **QA-09 Lifecycle:** Pause and resume, change tabs, blur the window, then drive for 15 minutes while observing memory. Expected: input clears on blur, state remains coherent and memory does not grow continuously.
10. [ ] **QA-10 Security:** On the deployed preview run `curl -sI <preview-url>` and inspect the headers; search the browser console for `violates Content Security Policy` while using every feature. Expected: configured headers are present; record violations and affected feature.

### Live counter: Cloudflare preview API

Use a preview environment: these requests create a real preview session and increment its counter once if you also call `/api/start`. Replace the URL before running. The `-I` request uses HEAD, so it should return 405 with JSON headers; use the GET below to inspect the cached response headers and body.

```sh
preview_url='https://YOUR-PREVIEW-URL'
session_id=$(uuidgen | tr '[:upper:]' '[:lower:]')
curl -sI "$preview_url/api/stats"
curl -sD - "$preview_url/api/stats"
curl -si -X POST "$preview_url/api/hb" -H 'Content-Type: application/json' -d "{\"id\":\"$session_id\"}"
curl -si -X POST "$preview_url/api/hb" -H 'Content-Type: application/json' -d '{'
python3 -c 'print("x" * 201)' | curl -si -X POST "$preview_url/api/hb" -H 'Content-Type: application/json' --data-binary @-
for i in $(seq 1 30); do curl -s -o /dev/null -w '%{http_code}\n' -X POST "$preview_url/api/hb" -H 'Content-Type: application/json' -d "{\"id\":\"$session_id\"}"; done
```

Expect 400 for malformed JSON, 413 for the oversized body, and 429 for throttled heartbeats. The burst uses the same session as the prior heartbeat, so all requests may be throttled. Inspect GET for `public, s-maxage=15`, `application/json`, and `nosniff`; POST responses use `no-store`. No CORS header should be present. Check that the counter disappears if the API returns 404, verify mobile layout and reduced motion, and confirm two separate browser sessions are reflected before merging.

## Laptop input and display

- [ ] Chrome, Edge, Firefox and Safari: test integrated GPU and battery saver, at 100%, 125% and 150% zoom on 1366×768, 1536×864, 1920×1080 and 2560×1440. Record overlaps and frame times.
- [ ] On a touchscreen laptop, verify keyboard hints remain visible and Settings → Show touch controls enables buttons. Check keyboard and touch together.
- [ ] Focus the canvas, try driving keys, Ctrl/Cmd shortcuts, Tab and F-keys; blur and use Click to play. Hide the tab and confirm the game pauses.
- [ ] Toggle fullscreen, test unsupported fullscreen, and verify the quality suggestion after sustained slow frames. Record DPR and image clarity before and after adaptive downscale.


## Release manual checks

- [ ] Real iPhone and Android: drive, rotate and check touch targets.
- [ ] Verify driving audio and horn after the first tap.
- [ ] Check an isolated Worker's CSP in a real browser across all routes, radio, shop and pause before enforcement.
- [ ] Have privacy, terms and the security contact reviewed and replaced as appropriate.
- [ ] Review menu, HUD and radio screenshots in `e2e-artifacts/`; screenshots do not certify appearance or performance.
