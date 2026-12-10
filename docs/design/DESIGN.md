# UnoRep — Design Direction v2 ("Obsidian")

The visual target is in `docs/design/mockups/*.jpg`. **Match those mockups.** Where a mockup and this spec disagree, this spec wins: copy, tab names, exact tokens.

**References studied:**
- WHOOP: three anchor metrics, near-black canvas, and thin-line charts with a gradient under the curve.
- Oura: calm, score-first cards with a one-line interpretation.
- Bevel: layered graphite cards and hairline borders.
- Nike Training Club: full-bleed cinematic photography with expanded display type.
- Gentler Streak: friendly, readable data with restrained colour.

**Identity in one line:** cinematic black, rim-lit photography, wide display type, glowing rings, and nothing flat.

## 1. Type
| Role | Font file (assets/fonts) | Size / line height | Tracking |
|---|---|---|---|
| Hero (onboarding, paywall) | `Archivo-ExpandedBlack.ttf` | 40/42, uppercase allowed | -0.5 |
| Large title | `Archivo-ExpandedBold.ttf` | 34/38 | -0.6 |
| Title 2 / card title | `Archivo-SemiExpandedSemiBold.ttf` | 22/26 | -0.3 |
| Metric XL (ring centre, 760, 82%) | `Archivo-ExpandedBold.ttf` | 64/64, `fontVariant: ['tabular-nums']` | -1.5 |
| Metric M (stat cards) | `Archivo-ExpandedBold.ttf` | 28/30, tabular-nums | -0.6 |
| Kicker / small caps label | `Archivo-Medium.ttf` | 11/14, UPPERCASE | +1.2 |
| Body / UI | System (SF Pro) | 17/22 body, 15/20 sub, 13/18 footnote | default |

- Archivo is SIL OFL 1.1 (`assets/fonts/OFL-Archivo.txt`). The static instances were cut from the Google Fonts variable font at these settings:
  - ExpandedBlack: width 125, weight 900
  - ExpandedBold: width 125, weight 700
  - SemiExpandedSemiBold: width 112.5, weight 600
  - Medium: width 100, weight 500
- Load the fonts with `useFonts({ 'Archivo-ExpandedBlack': require(...), ... })` and reference them by `fontFamily`. Never combine `fontFamily` with `fontWeight`.
- Space Grotesk is retired.
- Numbers are always tabular. Units are set smaller and in `textSecondary`, for example "82.4" followed by a smaller "kg".

## 2. Colour tokens (from `src/ui/theme.ts`, unchanged hues)
| Token | Hex | Use |
|---|---|---|
| canvas | `#000000` | every screen background |
| bg.raised (new) | `#0B0B0D` | card fill, level 1 |
| surface | `#1C1C1E` | level 2: input, user chat bubble, pressed card |
| surfaceElevated | `#2C2C2E` | level 3: sheet handle, chips |
| move (calories ring) | `#FA114F` | calorie ring, sore muscles |
| exercise (protein ring) | `#92E82A` | protein, completed set, positive delta |
| stand (carbs ring) | `#1EE4E1` | carbs, rest timer, water, recovery |
| accent | `#FF375F` | ONE focal element per screen: active tab glow, selected tier, active set row, Finish |
| accentPressed | `#D80E45` | pressed accent |
| textPrimary / Secondary / Tertiary | `#FFF` / 78% / 64% | as today |
| hairline (new) | `rgba(255,255,255,0.08)` | 1px (`StyleSheet.hairlineWidth` ×2) card border |
| hairlineStrong (new) | `rgba(255,255,255,0.14)` | selected or outlined controls |

**Accent restraint:**
- **Primary CTA:** a white pill with black text (`#FFFFFF`/`#000000`). It is never pink.
- **Pink is a signal, not a fill.** Use it for strokes, glows, small text or a 1px border. There are no pink pill buttons and no pink blocks.
- **Rings carry the colour.** Everything else stays grayscale.
- **Gradients only inside data:** under chart curves, along ring arcs, or as photo-to-black scrims. Never use a gradient as a card background.

## 3. Surfaces & depth
- **Layering:** canvas `#000`, then a card `#0B0B0D` with a hairline border and radius 24, then an inner element `#141416`.
- **Glass:** the tab bar, sticky composer, rest sheet and photo overlays use `expo-blur` (intensity 40, tint dark) plus `rgba(20,20,22,0.55)` and a hairline. Use glass only over content that moves under it.
- **Grain:** tile `assets/images/grain.png` (256px, alpha about 7%) over hero photos and large cards for a filmic texture. It is optional on low-end devices.
- **Glow:** rings and the active tab get a Skia `BlurMask` (sigma 8–12) in the same hue at 45% opacity. There are no drop shadows anywhere.
- **Photo cards:**
  - The image is full-bleed, with a bottom scrim `linear-gradient(transparent 35%, #000 100%)`.
  - Text sits bottom-left, with a kicker followed by the title.
  - Radius is 24 and the image is `contentFit="cover"`.

## 4. Spacing & radii
- **Grid:** 4pt. Screen gutter 20. Gap between cards 12. Gap between sections 32. Card padding 20.
- **Radii:**
  - hero/photo card 28
  - card 24
  - inner tile 16
  - chip/input 14
  - pill 999 (CTA height 56; secondary height 44)
- **Large title block:** 56pt top padding under the status bar. The title collapses into a centred inline title on scroll.

## 5. Motion (reanimated)
- **Press:** scale to 0.97 with `springs.press` and a light haptic. Rows dim to 60% opacity instead of scaling.
- **Rings and arcs:** fill from 0 on mount, 700 ms `Easing.out(Easing.cubic)`, staggered 80 ms. On completion, fire a success haptic and pulse the glow once.
- **Numbers:** count up when they first appear, 600 ms.
- **Entering content:** fade plus translateY 12, staggered 50 ms, capped at 6 items.
- **Hero photos:** parallax at 0.5× scroll speed, and scale to 1.05 on pull-down.
- **Sheets:** `springs.sheet` with a dimmed backdrop at 60% black.
- **Respect Reduce Motion:** when it is on, cross-fade only.

## 6. Iconography
- Use `lucide-react-native` (`react-native-svg` 15.16 is present, so it is pure JS and can ship over the air).
- Stroke width is 1.75; size is 22 in the tab bar and 20 inline. Use `textSecondary`, or `textPrimary` when active.
- **No emoji anywhere.**
- **Tab bar:** a floating glass capsule with tabs Home (`house`), Train (`dumbbell`), Nutrition (`utensils`), Progress (`chart-line`), Profile (`circle-user`).
  - The active tab gets a white icon, a label, and a radial pink glow (accent at 35% opacity, radius 28) behind it.
- **Common icons:**
  - flame = streak
  - moon = sleep
  - activity = strain
  - scan-barcode = barcode scan
  - timer = rest timer
  - trophy/medal = personal record (PR)
  - sparkles = coach

## 7. Imagery (`assets/images/`)
All images are dark, rim-lit and cinematic, with the lower third fading to black for text. Use them with `expo-image` and `transition={250}`.
- `photos/hero-home.jpg`, `hero-train.jpg`, `hero-recover.jpg` (3:4)
- `photos/hero-onboarding.jpg`, `hero-plans.jpg` (9:16), and `hero-coach.jpg` (3:4)
- Program covers (4:3), one per program:
  - `photos/program-push.jpg`
  - `photos/program-pull.jpg`
  - `photos/program-legs.jpg`
  - `photos/program-upper.jpg`
  - `photos/program-fullbody.jpg`
  - `photos/program-conditioning.jpg`
- Academy covers (16:9), one per article:
  - `photos/article-nutrition.jpg`
  - `photos/article-sleep.jpg`
  - `photos/article-hypertrophy.jpg`
  - `photos/article-overload.jpg`
- **Body map:** `bodymap/front.jpg` and `bodymap/back.jpg` are graphite anatomical renders on `#000`.
  - Draw muscle overlays as SVG paths in a 576×1024 viewBox on top of the render, scaled with the image.
  - Fill uses the muscle's state colour at 55% opacity plus a feGaussianBlur glow: sore = move, recovering = exercise at 45%, fresh = no overlay.
  - Never colour the whole body.
- `grain.png` is the noise tile.

## 8. Per-screen rules (see mockups)
- **Home** (`home.jpg`), from top to bottom:
  1. A kicker date and a "Good evening, {name}" large title, with the avatar on the right.
  2. A hero photo card with today's workout and a white pill "Start workout".
  3. A rings card with the three glowing rings and their values.
  4. Two stat tiles: Readiness and Strain.
  5. Weekly volume bars with a dashed goal line.
  - Show at most one photo card.
- **Train** (`train.jpg`):
  - A segmented glass control: Programs / Exercises / History.
  - An "Up next" photo hero.
  - A horizontal rail of 4:3 program covers (width 70% of the screen, snap scrolling).
  - Quick-start rows with icons and chevrons.
- **Active workout** (`workout.jpg`):
  - The large elapsed timer in Metric XL.
  - A table with columns SET / PREVIOUS / KG / REPS / ✓.
    - Done rows get a lime check and a 6% lime tint.
    - The active row gets a 1px accent border.
  - Swipe a row to complete or delete it.
  - The rest timer is a glass bottom sheet with a cyan ring and buttons −15s / +15s / Skip.
  - A mini player above the tab bar shows only while a workout is active.
- **Nutrition** (`nutrition.jpg`):
  - A calorie arc gauge with "kcal left" in Metric XL.
  - Three slim macro bars in the ring colours.
  - A meal timeline with round food thumbnails and an outlined "+ Log food" chip.
  - A water card with the cyan fill and a +250 ml chip.
  - A search pill with a barcode icon.
- **Progress** (`progress.jpg`):
  - Range chips 1W / 1M / 3M / 1Y / All.
  - The metric with its delta.
  - A Skia area chart with a pink gradient under the curve and a thin cyan 7-day moving average. Scrubbing shows a hairline and a tooltip.
  - A 2×2 grid of stat tiles with sparklines, then a PR list with medal icons.
  - Axis labels are sparse and use the correct units (kg, not "M").
- **Recover** (`recover.jpg`):
  - A 270° readiness dial with a cyan-to-lime gradient and a centred percentage.
  - A label in kicker style ("READY TO PUSH") and a one-line insight.
  - The body map card shows front and back with overlays and a legend.
  - Three metric tiles, then a white pill "Daily check-in", which opens a sheet with sliders.
- **Coach** (`coach.jpg`):
  - An orb avatar header and the coach hero banner. The banner collapses after the first message.
  - User bubbles are right-aligned and `#1C1C1E`.
  - Coach replies are plain text with no bubble and can embed rich cards: workout, macros.
  - Suggestion chips sit above a glass composer, with a circular accent send button. This is the one allowed accent fill, because it is the single focal action.
- **Plans/paywall** (`plans.jpg`):
  - A full-bleed photo top with an Expanded headline.
  - A list of 4 benefits with line checks.
  - Full-width tier cards, with the selected one getting an accent border and a "SAVE 30%" badge.
  - Prices come from remote config, in €.
  - A white "Continue" CTA and a legal footer.
- **Onboarding** (`onboarding.jpg`):
  - A full-bleed photo and a small Expanded "UNOREP" wordmark.
  - A 3-line uppercase ExpandedBlack headline.
  - Page dots, where the active dot is a pink capsule.
  - A white CTA and a text link for "I already have an account".
- **All other screens** (settings, history, admin, articles) use the same layer, hairline, type and icon rules.
  - Grouped lists are `#0B0B0D` cards with hairline separators inset 52, a leading 32px icon tile `#1C1C1E` with radius 10, and a trailing chevron.

## 9. Don'ts
- No emoji.
- No pink pill buttons or pink blocks.
- No gradient card backgrounds or flat red shapes.
- No repeated identical hero cards.
- No drop shadows.
- No gray screen backgrounds.
- No more than one photo hero per screen.
- No crude vector body silhouettes; use the render plus overlays.
