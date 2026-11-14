# 404wear layout direction

Reference reviewed: https://404wear.co/ on November 14, 2026.

User chose to retain Salt & Fade's blue/yellow logo and use mostly black and white layouts. The implementation uses Salt & Fade products, original campaign imagery and actual store policies, with the reference's layout rhythm and open-source Barlow typography. It does not use 404wear trademarks, photography, offers, sales claims or charitable-programme copy.

## Presentation

- Single-row desktop navigation with a Salt & Fade logo/wordmark lockup; compact mobile navigation.
- Centred hero headline and paired actions, retaining the previously requested shorter banner heights and upper mobile copy.
- Rounded overlapping white sections, featured-product selector with previous/next controls and product details, and new-arrival rails.
- Four image-led collection tiles, two campaign promotions, monochrome brand marquees with pause controls, and an overlapping-photo brand story.
- Split FAQ with verified Salt & Fade exchange and delivery terms.
- Monochrome shopping actions and shared product typography across the catalogue and quick shop.

The featured lineup uses real product photographs; the reference's hanging-shirt cutout imagery is not available for this catalogue. The section is labelled as a featured lineup rather than unverified best sellers.

## Fonts

Self-hosted Barlow regular, medium, semibold and bold downloaded from the official Google Fonts repository. Licence: frontend/public/fonts/Barlow-OFL.txt.

## Verification

- Production build: npm run build --prefix frontend.
- Shopping interactions: street-shopping-check.py and street-shopping-report.json; guest-local cart only, no orders or inventory writes.
- Layout: street-layout-check.py and street-layout-report.json; 1440/1025/768/390/320 widths, featured selection, FAQ, monochrome actions, reduced-motion marquees and overflow.
- Representative screenshots are saved with street- and 404-reference- prefixes.

## Scroll-linked section transitions

Hero and mid-page campaign use native position: sticky beneath the measured header. Incoming rounded sections cover each panel while its image zoom and shade follow scroll progress. Desktop image zoom is capped at 12 percent; mobile at 5.5 percent to preserve the existing framing. Resize and asynchronously loaded content update measurements; no wheel/touch handlers or scroll interception are used. Reduced-motion preferences restore static document flow.

Verified in section-scroll-check.py / section-scroll-report.json at 1440, 390 and 320 pixels: pinned panels, covering order, zoom/shade progression, reverse scrolling, accessible product links, no horizontal overflow, reachable footer and reduced-motion behavior.
