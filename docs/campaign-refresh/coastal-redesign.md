# Surf retail storefront refresh

Reference: https://www.billabong.com/ (reviewed November 14, 2026).

The implementation adapts its shopping structure to Salt & Fade rather than importing Billabong assets or catalogue content. The existing logo, palette and campaign images remain. Yellow stays selective in the announcement, logo and primary purchase actions.

## Implemented

- Two-level desktop navigation, image-backed collections menu, compact mobile navigation and accessible search dialog.
- Homepage campaign slideshow, latest/in-stock product selection, paired campaigns, collection and activity discovery, editorial story, and product rails with a partial next card.
- Shared product cards across home and catalogue, alternate photography, collection labels and stock-aware quick shop.
- Quick-shop image browsing, explicit size selection, a fresh stock check before adding, and an accessible shopping-bag drawer.
- Searchable catalogue with URL-backed collection, available-size, stock and price filters; mobile filter dialog; loading/error/empty states.
- Responsive footer with delivery/help links, shopping/account links, social community and currency information. Mobile link groups collapse independently.

Social links use the existing brand accounts. No newsletter signup, rewards programme or categories unsupported by the current catalogue are presented as working services.

## Validation

Production build: `npm run build --prefix frontend`.

`coastal-check.py` runs read-only catalogue checks and guest-local cart interactions in an isolated Chrome profile via port 9225. It requires the existing local frontend/API and Python websockets. It never submits an order or writes inventory. The report is in `coastal-report.json`; representative screenshots use the `coastal-` prefix.

Verified desktop 1440px and mobile 390px/320px, search navigation/results, sorting, stock/size filtering, size-required quick shop, bag addition and Escape close, menu/footer interactions, reduced motion, and no runtime errors or horizontal overflow.
