# Frontend quality check — 2026-10-15

## Follow-up: mobile performance without reducing 3D detail

The scene engine now runs in a dedicated Worker using OffscreenCanvas when supported. DOM layout, accessible controls and pointer/scroll events stay on the main thread; the Worker receives compact state updates. The same engine runs on the main thread if Workers or OffscreenCanvas fail. Geometry, materials, texture dimensions, lighting and animation frame rate were preserved. Texture uploads are split into separate tasks, and viewport/control measurements are event-driven rather than repeated on every render frame.

Three consecutive Lighthouse mobile runs per route on the final production export:

| Route | Performance runs | Median | Median TBT | LCP range | Accessibility / Best practices / SEO |
| --- | --- | --- | --- | --- | --- |
| Home | 95, 94, 95 | 95 | 139 ms | 2.63–2.64 s | 100 / 100 / 100 |
| Behind the SaaS | 95, 96, 97 | 96 | 119 ms | 2.42–2.64 s | 100 / 100 / 100 |

These supersede the earlier main-thread renderer results below. Same Lighthouse mobile default simulation; no audit-specific rendering branch, artificial startup timer or reduced scene quality. Worker performance is browser-dependent; the compatibility fallback is functional but does not promise the same score. Reports: `.sites-runtime/audit/worker-{home,saas}-{1,2,3}.json` and `worker-results.json`.

Browser checks confirmed Worker rendering, expand/rotate while paused, and the main-thread fallback under a QA-only `worker-src 'none'` policy. That policy/server is not shipped. Main mobile CTA and CV text/icons are both 15px, with adjusted spacing to retain a single row at 390px.

If response CSP is added at the host, allow same-origin Worker scripts (`worker-src 'self'`). All scene scripts/assets are self-hosted.

## Scope and changes

Reviewed the homepage and four case studies at 320, 390, 430, 768 and 1024 CSS-pixel widths across representative routes. Fixed small labels, low-contrast text, disproportionate arrows, narrow-screen wrapping and tablet hero spacing. Preserved the established design, content and peach page transition.

Keyboard checks covered mobile menu focus, Escape return, skip-to-main focus and route heading focus. Scene controls were checked with motion paused: expand, rotate and resume. No horizontal overflow was observed in the tested layouts. This is responsive desktop-browser testing, not physical-device or screen-reader certification.

Fonts are self-hosted through Next Font. Scene rendering sleeps when hidden, offscreen or paused; reduced-motion uses on-demand frames. Mobile textures/render resolution are bounded, scene initialization yields between construction stages and shader compilation uses the asynchronous Three API. Decorative canvas content has equivalent project information outside the canvas.

## Final laboratory measurements

Lighthouse mobile defaults, Chrome, local production static export on port 3091. Final runs at 16:35–16:36 UTC; scores vary by machine load. These are not deployed PageSpeed Insights or real-user Core Web Vitals.

| Route | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Home | 81 | 100 | 100 | 100 | 1.2 s | 2.4 s | 690 ms | 0.001 |
| Behind the SaaS | 83 | 100 | 100 | 100 | 1.2 s | 2.4 s | 570 ms | 0.001 |

The first home run was 68 performance / 96 accessibility, with LCP 4.6 s. Remaining performance cost is primarily Three initialization/render work and hydration. Do not present automated accessibility 100 as full WCAG conformance. Physical iOS/Android testing, screen-reader testing and real-user measurements remain follow-up work.

Raw reports and browser screenshots are local ignored artifacts in `.sites-runtime/audit/`.

## Security and build checks

- Production export and TypeScript passed.
- 27 content trust-boundary regression checks passed (`node scripts/check-content-security.cjs`).
- Existing CMS adapter checks passed (`node scripts/check-cms.mjs`).
- Dependency and production dependency audits reported zero known vulnerabilities at audit time; versions are pinned.
- CMS project payloads are bounded and allowlisted; unknown fields are discarded before reaching client components.
- Preview messages require the configured exact origin and parent window. Production build uses an empty `NEXT_PUBLIC_WORDPRESS_ORIGIN`; the local CMS preview remains on the development server.
- No tracked credentials were found. This was a frontend review, not a penetration test or a production WordPress audit.

## Hosting follow-up

The current Sites audience is owner-only. Anonymous requests return 401; audience settings were preserved. A public portfolio launch requires an explicit access change and a separate anonymous verification.

Security response headers must be verified and set by the host (CSP including frame-ancestors, X-Content-Type-Options and Referrer-Policy). The installed Sites static manifest does not document custom response headers; Next static export cannot execute `headers()`. No speculative `_headers` file or unsupported manifest fields were added. Any future CMS preview CSP must explicitly allow the real CMS origin. Local WordPress remains loopback-only.


## Follow-up: full-screen menu and touch gestures

2026-10-15, after the mobile menu/sticky header changes. Production export and TypeScript passed. Three serial Lighthouse mobile runs per route, with interactive QA closed:

| Route | Performance runs | Median | TBT range | LCP range | Accessibility / Best practices / SEO |
| --- | --- | --- | --- | --- | --- |
| Home | 95, 95, 96 | 95 | 99–141 ms | 2.60–2.65 s | 100 / 100 / 100 |
| Behind the SaaS | 95, 96, 95 | 95 | 114–128 ms | 2.63 s | 100 / 100 / 100 |

Reports: `.sites-runtime/audit/menu-quiet-{home,saas}-{1,2,3}.json`. These are local production-export measurements, not live PageSpeed Insights or real-user data. An earlier series concurrent with interactive browser QA yielded Home 94/85/93 and SaaS 95/90/95 with lower CPU benchmark indices; those reports remain as `menu-final-*`. Scores depend on device and competing load; 90+ is not a guarantee on every device.

Touch handling now waits for 8 px movement, locks to horizontal rotation only when horizontal distance exceeds vertical distance by 25%, and leaves vertical/diagonal gestures to native scroll. CSS allows `pan-y pinch-zoom`; handlers do not call `preventDefault`. Tests against the actual handlers passed for tap jitter, vertical direction lock, diagonal scrolling and horizontal rotation. Physical-device native touch arbitration remains unverified.

Browser checks: scrolling over the scene moves the page; all four case control panels fit at 320 px, including Explore layers, and do not overlap the caption (minimum measured gap 6.7 px). SaaS controls also fit at 427 and 768 px; no horizontal overflow. Homepage controls fit at 320 px. Open-menu header and panel share the peach background. Geometry, textures, lighting and Worker rendering remain unchanged.


## Follow-up: larger 3D, section rhythm and inline CV action

2026-10-15. Three mobile Lighthouse runs after the larger scene framing, text changes, spacing system and CV button: Home **95 / 95 / 92** (median 95), SaaS **93 / 91 / 96** (median 93). All six Accessibility / Best Practices / SEO scores are 100. Reports: `.sites-runtime/audit/rhythm-final-*.json`. Home LCP 2.56–2.61 s, TBT 114–224 ms; SaaS LCP 2.61–2.76 s, TBT 108–264 ms. Local production export, not deployed PSI or real-user data. Earlier run 83 at CPU benchmark 966 is preserved in `rhythm-cv-*`; device contention affects scores.

The developer-symbol animation now changes visibility/position rather than fading through low-contrast text. CV is an outlined secondary button; narrow mobile and tablet columns display CV with its full accessible name. Both CTAs stayed on one row at 320, 375, 390, 768, 1024, 1440 and 2560 px. Visual checks covered tablet About and hero, desktop contact/footer and project scene-to-body spacing (64 px); no horizontal overflow. Subsequent content-only update replaced the downloadable PDF and corrected Payload experience in the CMS and fallback project content; production build was repeated.
