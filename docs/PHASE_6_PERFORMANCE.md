# Phase 6 performance and mobile verification

## Changes

- Split the less frequently visited public and account screens into route chunks. The homepage loads its own code, with other screens loaded when opened.
- Shared the homepage catalogue and categories with marketplace search. Avoided commercial configuration requests on initial load while the free-launch mode is active.
- Recompressed 11 existing WebP hero images from 1,549,192 to 1,342,608 bytes without changing their dimensions. Preloaded the first published banner and queued the next slide after the current photo was decoded. The first slide appears without an entrance fade. Later crossfades, the five-second transition and reduced-motion behaviour remain supported.
- Hosted the existing Manrope and IBM Plex Mono Latin font files locally to remove the external font request and its Chromium certificate error. Font licences ship in `public/fonts/`. [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope) · [IBM Plex Mono](https://github.com/google/fonts/tree/main/ofl/ibmplexmono)
- Added lazy photos to product cards beyond the initial marketplace row. Vite writes gzip copies after the final bundle is generated. The server negotiates compressed CSS and JavaScript and caches only fingerprinted build assets as immutable. Listings stay private and noncacheable.
- Applied the exact status filter in the MongoDB query and added a status and creation-date index. Authorised listing and staff permission checks reuse the current user record for the same HTTP request.
- Improved marketplace loading, retry and empty results. Increased the mobile filter target and account-type button sizes. Registration and listing submission reject repeat submits while their requests are pending.

## Before and after

Baseline `b1b60fc` at port 3188. Final build at port 3192. Each runtime used its own isolated copy of the starter data. The Lighthouse values are one default mobile performance run per build using Lighthouse 12.8.2 and headless Chromium. The Playwright values are medians of five cold mobile page loads per route, using 390 × 844 CSS pixels. The starting page assets differed only through the changes being measured.

| Metric | Before | After |
| --- | ---: | ---: |
| Lighthouse homepage performance score | 67 | 82 |
| Lighthouse homepage LCP | 5.46 s | 2.47 s |
| Lighthouse homepage CLS | 0.024 | 0.027 |
| Lighthouse homepage total blocking time | 141 ms | 556 ms |
| Cold Chromium homepage LCP | 436 ms | 336 ms |
| Cold Chromium marketplace LCP | 896 ms | 628 ms |
| Homepage JS bytes transferred in response bodies | 605,260 | 152,116 |
| Marketplace JS bytes transferred in response bodies | 625,306 | 162,175 |
| Uncompressed homepage entry chunk | 605,260 bytes | 495,358 bytes |
| Homepage hero image response bytes | 117,282 | 103,400 |
| Initial API requests, homepage | 16 | 8 |
| Initial API requests, marketplace | 13 | 7 |
| Marketplace filter toggle, median of each run's slowest observed event | 40 ms | 32 ms |

Filter timing was measured with Chromium Event Timing on two filter-toggle interactions per run. It is a laboratory interaction check, not field INP. Production INP was unavailable. The final Lighthouse run recorded higher blocking time and a slightly higher CLS despite the faster LCP. Repeat measurements and real-user metrics are required before drawing production conclusions.

Loopback API response medians used 20 warmed requests per endpoint after discarding five warm-ups. Listings took 1.00 to 0.90 ms, categories 0.72 to 0.67 ms and public site content 0.89 to 0.80 ms. Those differences are small on the local fixture. MongoDB chose the new compound index in an unhinted active-listing query. The starter collection contained 17 active rows and both query shapes examined 17 documents. Large production data was outside these measurements.

## Regression checks

- Type checking and production build passed. All 60 precompressed files decompressed byte-for-byte to the corresponding final assets. Header checks confirmed compressed and identity variants, the immutable asset policy, and the private no-store listing policy.
- A repeated registration submit produced one registration request. A repeated listing submit produced one listing request.
- Browser coverage included registration, product images and approval, marketplace search and filters, wishlist, enquiries, quotation and RFQ, public company pages and the existing Admin functions.
- The carousel completed five transitions at 5,000 ms boundaries in the browser-clock test. The 99 route and viewport combinations at 320, 768 and 1440 px produced no document overflow, detected broken images or uncaught exceptions. The core walkthrough and CMS also used 390 px.
- The complete CMS workflow passed, including draft isolation, publishing, the homepage carousel, scheduling, restore, media and SEO. MongoDB permission and private document checks also passed.
- The former external font certificate error was absent in the final measurements. The expected unauthenticated session request still returns HTTP 401. The isolated business flows recorded no uncaught JavaScript exceptions.

## Pending

The hosted preview was outside this rollout. Production performance, large-catalogue query timings, field INP, and live transactional auction regression remain unverified. No runtime dependency was added or removed. The earlier spreadsheet dependency audit issue remains open.

Backup tag `phase-6-performance-baseline` points to `b1b60fc`. The complete bundle is `/workspace/work/phase-6-before.bundle`.
