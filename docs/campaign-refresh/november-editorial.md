# November editorial photography

Built-in imagegen was used for all photographic outpainting and the targeted skate clothing correction. No API/CLI fallback was used. Ten active JPEG assets are saved inside the project; high-resolution generated masters remain at their original generated-image paths.

## Art direction and placement

- Sunshine / pink overshirt: homepage hero and login-page editorial panel. “A little sun. A lot of you.” / “Back to your happy place.”
- Airborne skater: desktop/mobile homepage mid-page banner. “Go your own way.”
- Blue bucket hat / camera-framing hands: catalogue banner, About-page editorial photo, registration panel and homepage promotion. “Your own point of view.” / “Your island story starts here.”
- Beach / striped bucket hat: About-page banner and homepage editorial placements. “Born of island days.” / “Chase the good days.”
- Pool float: second homepage hero, product-page lifestyle banner and About-page editorial photo. “Take it easy. Make it yours.” / “Good days, on repeat.”

All copy is live HTML, never baked into images. Desktop copy sits in the left-side extension; mobile copy sits in the expanded sky/water above the person. Very narrow mobile heroes use one action to keep copy clear of the raised hand. Account forms come before their photographs on mobile. Existing monochrome branding, shopping controls and footer remain.

## Prompt set

Shared desktop edit instruction:
“Edit ONLY the specified original attached photograph; do not combine the five photographs. Extend horizontally into one wide 2400x1000 desktop campaign photograph. Keep the original subject in the right half and reserve the left 40–45 percent for live HTML copy. Photorealistic outpainting: match lens perspective, sun direction, shadows, colour gradients, texture, grain and depth of field across every new edge. Preserve face, pose, anatomy, hands and fingers, clothing and existing printed artwork. No duplicate people or limbs. No text overlays, taglines, buttons, borders or watermarks.”

Per-target desktop instructions:
- Sunshine: retain the raised hand, blonde hair, pink overshirt, white tee and low camera angle; extend only matching clear blue sky and naturally continuing lower clothing.
- Skate: retain both legs and shoes, both hands/arms, yellow/white cap, exact airborne trick and complete skateboard. Continue blue sky to the left and only the original lower-right treetop.
- Frame: retain blue bucket hat, sunglasses, near-camera framing hands, shirt artwork and wide-angle perspective. Extend coherent paving, grass, a low continuous tree line, sky gradient, sun direction and lens flare into the left side.
- Beach: retain smiling face, striped knitted hat, both bent arms and hands behind the head, jewellery, red tee trim and chest graphic. Continue the sandy beach and blue sky with matching horizon height, sand scale and warm daylight.
- Float: retain the reclining man, both arms/hands, both legs/feet, tee graphic, floral shorts and complete ring. Extend matching turquoise water and maintain partial ring submersion, displacement, refraction and coherent ripples/caustics.

Shared mobile edit instruction:
“Edit the matching desktop campaign into ONE dedicated portrait mobile banner, 1200x1600 (3:4). This is realistic outpainting and recomposition of the SAME photo, not a new pose. Keep the original subject in the lower 60 percent, slightly right of centre. Reserve the upper 35 percent as naturally continuous empty sky/water for live HTML headline text. Scale and position coherently; do not stretch or mirror. Preserve anatomy, face, garment artwork and the per-target invariants above. Match lens, light, shadows, colour, grain and depth of field across new edges. No duplicated limbs or disjointed hands. No text overlays, taglines, buttons, borders or watermarks.”

Additional mobile invariants:
- Sunshine: keep the complete raised hand within the portrait and continue the body naturally through the lower edge.
- Skate: keep both shoes/legs, both hands/arms and the complete skateboard; do not change the trick.
- Frame: keep both framing hands and naturally visible fingers, low park horizon, coherent paving, treeline, sun and flare.
- Beach: preserve hat, smile, both bent arms and hands, red trim and patch; extend existing sky, sand and horizon.
- Float: preserve the elevated three-quarter view and full ring; both feet must remain submerged with believable refraction and continuous water.

Final skate correction, applied separately to desktop and mobile:
“Make ONE precise clothing correction. Remove all paisley, ornamental or printed patterns from the skateboarder's trousers: they must be PLAIN SOLID BLACK DENIM exactly like the original supplied skate photograph, with only natural black fabric texture, seams, realistic folds and lighting. Do not change anything else: exact canvas size/aspect ratio, empty copy space, identity, pose, two legs and white shoes, two arms and hands, cap, shirt lettering, skateboard, sky and treetop. No added text or borders.”

## Saved assets and masters

```json
[
  {
    "name": "sunshine",
    "desktop": "frontend/public/images/campaigns/november-editorial/sunshine-desktop-v1.jpg",
    "mobile": "frontend/public/images/campaigns/november-editorial/sunshine-mobile-v1.jpg",
    "desktopMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-e18d8dc4-33ad-46db-a64e-04e5270479f2.png",
    "mobileMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-adb87e70-4ff7-4e58-b97e-c976d34eeadf.png"
  },
  {
    "name": "skate",
    "desktop": "frontend/public/images/campaigns/november-editorial/skate-desktop-v2.jpg",
    "mobile": "frontend/public/images/campaigns/november-editorial/skate-mobile-v2.jpg",
    "desktopMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-c7c0cb1b-b7c5-4064-9bcc-80df2817742a.png",
    "mobileMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-82170d92-709d-48c3-9f13-0b7c50bc4189.png"
  },
  {
    "name": "frame",
    "desktop": "frontend/public/images/campaigns/november-editorial/frame-desktop-v1.jpg",
    "mobile": "frontend/public/images/campaigns/november-editorial/frame-mobile-v1.jpg",
    "desktopMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-1d434591-9b6c-444d-895f-28e20f21ce4b.png",
    "mobileMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-30edb9df-36f2-4b7f-8dc2-27c9b7d5292d.png"
  },
  {
    "name": "beach",
    "desktop": "frontend/public/images/campaigns/november-editorial/beach-desktop-v1.jpg",
    "mobile": "frontend/public/images/campaigns/november-editorial/beach-mobile-v1.jpg",
    "desktopMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-8b0aa6b3-15ad-45b1-a5a8-0c06b15aae56.png",
    "mobileMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-7d75c05f-d185-434d-8c0e-66619f3c846d.png"
  },
  {
    "name": "float",
    "desktop": "frontend/public/images/campaigns/november-editorial/float-desktop-v1.jpg",
    "mobile": "frontend/public/images/campaigns/november-editorial/float-mobile-v1.jpg",
    "desktopMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-146fc8ba-6dc2-4e00-b552-1f3ca4affb9c.png",
    "mobileMaster": "C:\\Users\\Asus\\.codex\\generated_images\\01a1b6c6-3674-7210-b0b0-c5ef28c32d2e\\exec-ef4caf5c-4862-4ec4-9e41-f8d3a8d46790.png"
  }
]
```

JPEGs were exported at quality 90 without resizing, stretching or further retouching. Earlier skate-v1 exports remain as unused versions; the site uses v2.

## Verification

Production build: `npm run build --prefix frontend`.
`editorial-check.py` / `editorial-report.json` check desktop 1440px and mobile 390px/320px across home, catalogue, About, login and registration, plus the product lifestyle banner. Checked correct source selection, image loading, one main heading per page, preserved account forms, no horizontal overflow and no runtime errors. Additional 320px checks verified swipe to the pool banner, removed floating controls, and hero copy contained in the upper 29 percent. Section scrolling was rechecked with the new imagery.

