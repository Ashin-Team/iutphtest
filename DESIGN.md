---
name: Physics Library (کتابخانه فیزیک)
description: "Dark RTL academic resource archive for Isfahan University of Technology Physics Department"
colors:
  canvas: "#0e131e"
  deep: "#080d18"
  surface: "#171e2c"
  raised: "#222b3b"
  text: "#f2f5fa"
  muted: "#a8b8c9"
  cyan: "#56d8f5"
  violet: "#b3a9ff"
  ice: "#b0eeff"
  line: "rgba(180, 206, 232, 0.1)"
  archive-metal: "#c8bea8"
  archive-line: "#c8bea82b"
  error-bg: "#261620"
  error-text: "#ffc2ca"
  error-border: "#ff7b8b45"
typography:
  display:
    fontFamily: "Estedad, Vazirmatn, Tahoma, sans-serif"
    fontSize: "clamp(32px, 3.4vw, 48px)"
    fontWeight: 700
    lineHeight: 1.6
  heading:
    fontFamily: "Estedad, Vazirmatn, Tahoma, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.65
  body:
    fontFamily: "Vazirmatn, Tahoma, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.8
  label:
    fontFamily: "Vazirmatn, Tahoma, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: "8px"
  md: "9px"
  lg: "10px"
  xl: "12px"
  pill: "22px"
  full: "30px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "48px"
  container-desktop: "min(1280px, calc(100% - 80px))"
  container-tablet: "calc(100% - 48px)"
  container-mobile: "calc(100% - 32px)"
components:
  button-primary:
    backgroundColor: "{colors.cyan}"
    textColor: "#06212b"
    rounded: "{rounded.md}"
    padding: "11px 23px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "#a0ebfc"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "#c0eef8"
    rounded: "{rounded.md}"
    padding: "11px 23px"
    height: "48px"
  button-download:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ice}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "44px"
  badge:
    backgroundColor: "#56d8f50a"
    textColor: "{colors.ice}"
    rounded: "{rounded.full}"
    padding: "5px 13px"
  card-collection:
    backgroundColor: "#151c27"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "18px"
  card-manual:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    padding: "23px"
  pill-course:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    rounded: "{rounded.pill}"
    padding: "7px 15px"
    height: "44px"
  pill-course-active:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.cyan}"
  input-search:
    backgroundColor: "#1d2534"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "48px"
---

# Design System: Physics Library (کتابخانه فیزیک)

## Overview

**Creative North Star: "The Instrument Archive"**

This is a dark, scholarly physics laboratory interface that treats educational resources with the material reverence of precision instruments. The visual world draws from scientific instrument casings, metallic measurement surfaces, and the atmospheric depth of an observatory control room. Every surface is crafted to feel like the inside of a well-maintained physics department — cold-lit, steel-toned, purpose-built, but never sterile.

The system serves Isfahan University of Technology's Physics Department as a Persian RTL resource library. Its density is deliberately restrained: generous negative space, muted metallic textures, and two accent colors (cyan and violet) wielded sparingly against an abyss-deep dark canvas. The interface never competes with its content. It presents, organizes, and steps back.

The kinetic 3D hero sculpture — a dipole magnetic field of instanced metallic fins rendered in Three.js — is the homepage's signature expressive gesture. Course-specific pages extend this system with their own physics-native hero visualizations (all 11 curated courses implement dedicated 3D scenes on the `feat/course-modern-physics-visual` feature branch, pending review/integration into `develop`: Optics, Physics 1, Physics 2, Physics 3 Lab, Advanced Physics, Solid State, Modern Physics Lab, Chemistry Lab, Nuclear Physics Lab, Modern Physics Theory, and Physics 3 Theory; unrecognized slugs retain the defensive text-first fallback) without competing with navigation or resource access. It is physics made visible, not decoration. Everything else is structural, quiet, and precise.

**Key Characteristics:**
- **Deep dark canvas** with layered tonal surfaces, never pure black
- **RTL-first Persian typography** using Estedad (display) and Vazirmatn (body)
- **Cyan (#56d8f5) for action**, violet (#b3a9ff) for secondary/content, archive-metal (#c8bea8) for the collection section — strict role separation
- **Scientific restraint**: no gradients on text (except the hero h1 gradient, which is an earned signature), no decorative blur, no animated borders
- **Physics-native 3D hero** using real dipole field mathematics, not stock illustrations
- **Instrument fragment SVG backdrop** in the collection section as a quiet material identity layer
- **44px minimum touch targets** throughout, with `prefers-reduced-motion` respected everywhere

## Colors

A cold observatory palette with two precisely placed spectral accents and one warm archival family.

### Primary
- **Ice Cyan** (#56d8f5): The action color. Used for primary buttons, active navigation states, focus rings, the brand dot, category filter accents, download hover glows, and the search focus ring. Its glow variants (#56d8f530, #56d8f560) provide depth on borders and shadows. The hero wave's primary stroke is also cyan.
- **Pale Ice** (#b0eeff): A lighter cyan tint for breadcrumb highlights, download button text, eyebrow labels, and inactive link hover states. Functions as cyan's readable companion on dark surfaces.

### Secondary
- **Soft Violet** (#b3a9ff): The content-accent color. Used for report section borders (`.list-heading h2 border-color`), report row hover inset shadows, document icons in the report table, and the secondary wave stroke. Violet marks content identity; cyan marks navigation and action.

### Tertiary
- **Archive Metal** (#c8bea8): A warm antique brass tone exclusive to the collection/course section. Used for collection tile icons, borders, eyebrow text, dot indicators, and hover states within the collection grid. Provides material warmth that distinguishes the course directory from the cyan-coded navigation and violet-coded content areas. Its transparency variant (#c8bea82b) forms the collection tile border.

### Neutral
- **Canvas** (#0e131e): Primary page background. A blue-tinted near-black, never pure #000.
- **Deep** (#080d18): The deepest background layer — header, footer, collection section, and controls bar. Also the theme-color meta tag.
- **Surface** (#171e2c): Card and control backgrounds, mobile nav active states. One step above canvas.
- **Raised** (#222b3b): Hover states, active pills, secondary button backgrounds. The interactive lift layer.
- **Text** (#f2f5fa): Primary text color. Cool white with a faint blue cast, never pure #fff.
- **Muted** (#a8b8c9): Secondary text, placeholder text, row numbers, metadata. The workhorse reading color for non-primary content.
- **Line** (rgba(180, 206, 232, 0.1)): Borders, dividers, and structural separators. Always translucent, never solid.

### Named Rules
**The Three-Family Rule (shared UI).** The shared interface uses three accent families: cyan (action), violet (content), archive-metal (collection). Each owns its structural role. A course-specific scientific visualization may depict physically meaningful wavelengths, spectra, or materials using additional colors *inside the scene only*; those colors do not become new global UI or navigation accents.

**The Never-Pure Rule.** No pure black (#000000) or pure white (#ffffff) anywhere. Every neutral carries a blue undertone. The darkest surface is #080d18; the lightest text is #f2f5fa.

## Typography

**Display Font:** Estedad (with Vazirmatn, Tahoma fallback)
**Body Font:** Vazirmatn (with Tahoma fallback)

**Character:** Estedad provides display authority for headlines with its geometric Persian letterforms and 600–700 weight range. Vazirmatn handles all body, label, and interface text with exceptional Arabic/Persian readability at 400–500 weights. The pairing is scholarly but modern — a university that respects typographic craft. Both are self-hosted via `@fontsource` with Arabic subsetting.

### Hierarchy
- **Display** (700, clamp(32px, 3.4vw, 48px), line-height 1.6): Hero headline only. Uses the Estedad family. The single instance of gradient text (linear-gradient 90deg: #b8aaff → #56d8f5 → #b0eeff) is an earned signature for the hero `<span>`, not a reusable pattern. Mobile scales to clamp(25px, 6.8vw, 30px).
- **Heading H2** (600–700, 28px desktop / 21px mobile, line-height 1.65): Section headings, library intro titles, empty state headings. Estedad family. The `.list-heading h2` variant at 20px / 18px mobile uses a 4px solid left border (cyan or violet) as a heading marker.
- **Heading H3** (600, 19px tiles / 18px manuals / 16px report rows, line-height 1.65): Card titles, resource titles, manual titles. Tile h3 uses Estedad; report row h3 uses Vazirmatn at weight 400 for a quieter register.
- **Body** (400, 16px desktop / 15–16px mobile, line-height 1.8 / 2.0 hero): Paragraph text, descriptions. Vazirmatn family. Hero body at 18px with line-height 2.0 for breathing room over the 3D canvas.
- **Label** (400, 13px, line-height 1.4): Eyebrows, badges, breadcrumbs, category counts, file sizes, metadata. Vazirmatn family. Format badges use 10px monospace with letter-spacing 0.5px and uppercase.

### Named Rules
**The Estedad Threshold Rule.** Estedad appears only at h1, h2, h3 in structural positions (hero headline, section heading, card title). It never appears in body text, labels, buttons, inputs, or any interactive element. Buttons and all interactive text use Vazirmatn.

**The Balance Rule.** All h1, h2, h3 elements carry `text-wrap: balance`. This is critical for Persian text where orphaned numbers (e.g., a lonely «۱» on a third line) severely degrade reading quality.

## Layout

The spatial system is a single centered column with responsive container widths and a 4px-based spacing rhythm.

**Container widths:**
- Desktop (>1050px): `min(1280px, calc(100% - 80px))` — 40px inline padding per side
- Tablet (700–1050px): `calc(100% - 48px)` — 24px inline padding per side
- Mobile (<700px): `calc(100% - 32px)` — 16px inline padding per side

**Hero layout:**
- Desktop: Flex row, hero-copy at `min(52%, 600px)` with the 3D canvas positioned absolutely at `inset: 0 auto 0 0; width: min(77vw, 1120px)` behind the text on the left (in RTL, visually on the right). Min-height 478px.
- Mobile (<700px): Stacked centered composition, hero-copy centered with max-width 440px, 3D canvas fills the entire hero as a fullbleed background with bottom-fade mask (`mask-image: linear-gradient(to bottom, #000 84%, transparent 100%)`). Hero-copy gets a radial-gradient fog backing for text legibility over the 3D field.

**Collection grid breakpoints:**
- <360px: Single column (`1fr`)
- 360–767px: Two columns (`repeat(2, minmax(0, 1fr))`)
- 768–1399px: Three columns (`repeat(3, minmax(0, 1fr))`)
- ≥1400px: Four columns (`repeat(4, minmax(0, 1fr))`)
- Gap: 16px throughout

**Report table layout:**
- Desktop: 4-column grid (`50px / minmax(0, 1.3fr) / minmax(0, 1fr) / 110px`), with a visible table heading row
- Tablet (700–1050px): Same grid, tighter columns and padding
- Mobile (<700px): 3-column grid (`22px / minmax(0, 1fr) / 84px`), table heading hidden, filename drops to second row, download button spans both rows

**Responsive breakpoints (ascending):**
- 360px: Collection grid → 2 columns, compact tile density
- 420px: End of extra-compact tile styling
- 520px: End of mobile-quality 3D hero (fewer instanced fins)
- 700px: Desktop navigation, side-by-side hero, full report table, footer row layout
- 768px: Collection grid → 3 columns
- 900px: Collection tile bottom layout returns to row
- 1050px: Full container width (80px padding)
- 1400px: Collection grid → 4 columns

**Density note:** The interface uses tight internal grouping (8–12px between related elements) with generous section separation (40–48px section padding). Headings have more space above than below (margin-top 22px vs margin-bottom 12px on hero h1).

### Named Rules
**The Inline-Margin Rule.** All horizontal centering uses `margin-inline: auto`. All directional spacing uses logical properties (`margin-inline-start`, `padding-inline`, `inset-inline`). Never use `margin-left` / `margin-right` in new code — the layout is RTL-native, and physical properties break directionality.

## Elevation & Depth

This system is **flat by default with interaction-driven lift**. There are no ambient resting shadows. Depth is conveyed through tonal layering (deep → canvas → surface → raised) and translucent borders, not through box-shadow at rest.

Shadows appear only as **hover responses** on pointer-capable devices (gated behind `@media (hover: hover) and (pointer: fine)`):

### Shadow Vocabulary
- **Card lift** (`0 14px 32px -8px rgba(0, 0, 0, 0.45), 0 0 20px #c8bea80a`): Collection tile hover. Deep architectural shadow with a faint warm glow. Combined with `translateY(-5px)`.
- **Manual lift** (`0 10px 28px -6px rgba(0, 0, 0, 0.4), 0 0 16px rgba(86, 216, 245, 0.06)`): Manual card hover. Same depth, cyan tint instead of warm metal.
- **Button glow** (`0 6px 20px rgba(86, 216, 245, 0.28)`): Primary button hover. A visible cyan aura.
- **Download glow** (`0 4px 14px rgba(86, 216, 245, 0.16)`): Download button hover. Subtle cyan.
- **Pill glow** (`0 2px 10px rgba(86, 216, 245, 0.15)`): Active course pill. Resting glow that marks selection state, not hover.
- **Mobile toast shadow** (`0 10px 28px rgba(0, 0, 0, 0.7)`): Download feedback fixed-position snackbar on mobile. The one shadow that appears at rest, justified by the floating overlay context.
- **Report row accent** (`inset -3px 0 var(--violet)`): Hover/focus-within on report rows. A directional inset accent rather than a depth shadow.

### Named Rules
**The Flat-Until-Asked Rule.** No element shows a shadow at rest (except the mobile toast and the active course pill's selection glow). Shadows are interaction feedback — they appear on hover, focus, or active states and disappear on release. This creates a surface that feels machined, not layered.

## Shapes

**Corner language:** Gently rounded rectangles throughout, never fully round except pills. The radius scale progresses from 8px (search inputs, category buttons) through 9px (navigation links, primary/secondary buttons) to 10px (cards, collection tiles, library intro) to 12px (report list container, controls bar, empty state) to 22px (course pills) to 30px (badges). No sharp corners (0px radius) appear anywhere in the interface.

**Border language:** Translucent 1px borders are the primary structural separator. The `--line` token (rgba(180, 206, 232, 0.1)) creates barely visible structural edges that define surface boundaries without asserting themselves. Interactive borders brighten on hover (e.g., collection tile borders shift from #c8bea82b to #c8bea873 on hover). The `.list-heading h2` uses a 4px solid inline-start border as a section color-accent — this is the only structural border thicker than 1px, and it is not decorative but navigational (cyan for manuals, violet for reports).

**Clip language:** `overflow: clip` is used on the hero and collection sections to contain decorative backgrounds (the 3D canvas and the instrument-fragment SVG). No CSS clip-path shapes are used in the interface.

**Form factor:** All interactive elements maintain a minimum 44×44px touch target, enforced through `min-height: 44px` / `min-width: 44px` on buttons, links, and inputs. This is an accessibility invariant, not a stylistic choice.

## Components

### Buttons
- **Shape:** Gently curved (9px radius), consistent across all variants
- **Primary:** Cyan background (#56d8f5) with dark text (#06212b), 48px min-height, 11px 23px padding. The single highest-contrast element in the interface.
- **Hover / Focus:** Background lightens to #a0ebfc with 1px translateY lift and cyan glow shadow. Focus-visible: 2px solid cyan outline with 4px offset.
- **Secondary:** Raised background (#222b3b) with pale cyan text (#c0eef8), same dimensions. Hover darkens slightly to #2a364b with subtle shadow.
- **Download:** Smaller variant (44px min-height, 8px 16px padding). Same raised background. Disabled state uses #242d3b background with #aab8c7 text and `cursor: not-allowed`. Checking state shows a pulsing icon animation.
- **Active (all variants):** `transform: translateY(0)` — returns to baseline. No bounce or overtravel.

### Badges
- **Style:** Capsule shape (30px radius), translucent cyan background (#56d8f50a), 1px border (#56d8f522), ice-cyan text (#b0eeff), 13px font size
- **Context:** Hero badge, library-intro badge, collection eyebrows. Always contains a dot indicator + text.
- **Behavior:** Hero badge entrance-animates with heroFadeInUp; library-intro badge is static.

### Cards / Containers
- **Collection Tile:** 10px radius, 1px archive-line border, gradient background (linear-gradient 145deg from #c8bea80a to transparent, over #151c27). Max-width 390px. Hover lifts 5px with deepened border and architectural shadow.
- **Manual Card:** 12px radius, 1px line border, surface background. Hover lifts 2px with cyan-tinted shadow and brightened border.
- **Library Intro:** 10px radius, 1px archive-line border, gradient background (linear-gradient 120deg from #121a29 to #141a26). Contains a masked instrument-fragment SVG as a background watermark at 14% opacity.
- **Report List Container:** 12px radius, 1px line border. Contains the table heading and alternating report rows. No internal card nesting.
- **Controls Bar:** 12px radius, deep background. Contains category buttons and search input in a row (desktop) or stacked column (mobile).

### Course Pills (Horizontal Scroll Navigation)
- **Style:** Capsule shape (22px radius), surface background, 1px line border, muted text. 44px min-height for touch.
- **Selected:** Raised background, cyan border (45% opacity), cyan text, subtle selection glow (2px 10px).
- **Count badge:** Inset span with 12px radius, translucent background. Active state shifts to cyan-tinted background.
- **Behavior:** Horizontally scrollable with thin custom scrollbar. Active pill auto-scrolls into view on selection. Mobile: left-edge mask gradient fades the scroll boundary.

### Category Filters
- **Style:** Transparent background, muted text, 8px radius, 48px min-height. Each button contains a label and a count badge.
- **Selected:** Ice-cyan text, raised background, cyan-tinted border with selection glow. An animated 2px underline scales in from the right (transform-origin: right) using the physics easing curve.
- **Behavior:** Flex-wrap on desktop, horizontally scrollable on mobile (via recommendation — current state wraps to multiple rows on mobile).

### Search Input
- **Style:** 8px radius, #1d2534 background, 48px min-height, no visible border at rest.
- **Focus:** Cyan border (35% opacity), 3px cyan glow ring (12% opacity), background shifts to #20293b. Search icon transitions from muted to cyan.
- **Placeholder:** Muted color, Persian text. Mobile: 16px font to prevent iOS auto-zoom.

### Navigation
- **Desktop header:** 72px height, deep background, 1px bottom border. Brand link (dot + text), nav links (14px, 9px radius, muted text, active: cyan text + raised background), archive link (bordered button with arrow icon).
- **Mobile header:** 64px height, hamburger toggle (44×44px, surface background, line border). Panel slides below header with deep background, vertical link list. Active link: cyan text, raised background, 600 weight.
- **Footer:** Deep background, 32px padding. Brand + description + nav links in a row (desktop) or centered column (mobile).

### 3D Kinetic Hero (Signature Component)
- **Technology:** Three.js with WebGL, lazy-loaded via dynamic import
- **Geometry:** Instanced metallic blade fins arranged along dipole magnetic field streamlines. Candidate A (default): 4 concentric shells × 6 azimuthal planes × 13 samples per streamline = 312 desktop instances / 144 mobile instances. Custom tapered fin geometry with keel ridge, beveled prow/tail, and 4-station cross-section.
- **Material:** MeshStandardMaterial — color #d2dde8, metalness 0.72, roughness 0.32, emissive #0e1722. ACES filmic tone mapping at 1.15 exposure. Instance colors: titanium (#6e8296), gunmetal (#4e6175), steel (#889db0), with rare ice-cyan (#5dd8ea) and violet-slate (#9894b8) accents at 1-in-18 frequency.
- **Lighting:** 4-light rig — hemisphere ambient (steel-blue sky #94b4cf / charcoal ground #0c1420), key directional (cool titanium #f2f7fc from upper-left), fill directional (deep slate #384d63 from lower-right), rim directional (ice-cyan #72d5e6 from upper-rear).
- **Camera:** 38° FOV perspective. Desktop: oblique three-quarter view (~25° elevation, ~39° azimuth), target offset at x=0.85. Mobile: centered frontal-oblique with fit-to-viewport distance calculation.
- **Animation:** Ambient magnetic flux breathing oscillation (0.032 relative amplitude, angular frequency 0.70 rad/s), specular highlight roll along streamlines (0.038 rad amplitude, angular frequency 0.85 rad/s), and multi-axis orbital camera drift (angular frequencies 0.18/0.22/0.14 rad/s with position amplitudes 0.28/0.16/0.22 scene units). These coefficients occur in `sin(ωt + φ)` with `t` in seconds: ordinary frequency is `f = ω / (2π)` Hz, not `ω` Hz. Mouse pointer creates bounded displacement via exponential falloff (0.12 maximum scene units, 0.55 distance-squared decay coefficient).
- **Lifecycle:** IntersectionObserver pause/resume, document visibility pause, `prefers-reduced-motion` renders a single static frame and stops the loop, WebGL context loss recovery, requestAnimationFrame with 50ms frame cap. Canvas opacity transitions from 0 to 1 over 560ms when ready.
- **Pixel ratio:** Desktop max 1.6, mobile max 1.15 to conserve GPU fill rate.

### Instrument Fragment Background (Collection Section)
- **Asset:** `instrument-fragments.svg` — a single reusable SVG containing two instrument-family studies (engraved analog dial, machined optical rim). No scripts, filters, or remote references.
- **Desktop:** Positioned at left bottom, `contain` sizing, `min(760px, 65%)` width, with vertical fade mask. 52% opacity.
- **Mobile:** Positioned at bottom-left, 340px width, 40% opacity, horizontal fade mask.
- **Library intro:** Same SVG as a background watermark at 14% opacity with left-fade mask.
- **Identity role:** Provides material texture and scientific provenance without depicting specific experiments. The instruments are cropped and faded to serve as ambient backdrop, not illustration.

## Do's and Don'ts

### Do:
- **Do** prefer `--ease-physics` (cubic-bezier(0.16, 1, 0.3, 1)) for existing UI transitions and `--ease-soft` (cubic-bezier(0.25, 1, 0.5, 1)) for existing container reveals. These are shared **UI motion tokens**, not universal laws for scientific visualization. Physics-native simulation, camera damping, and field oscillations must use appropriate time-based dynamics instead of being forced into CSS easing curves.
- **Do** gate all hover effects behind `@media (hover: hover) and (pointer: fine)`. Touch devices get no hover animations — only active (press) and focus-visible states.
- **Do** respect `prefers-reduced-motion: reduce` universally. All CSS animations and transitions are killed via `!important` override. The 3D hero renders one static frame and stops. Reveal animations never start. This is a hard accessibility requirement.
- **Do** use logical properties (`margin-inline-start`, `padding-inline`, `border-inline-start`) for all directional spacing. The site is `dir="rtl"` and must remain correct if direction changes.
- **Do** ensure every interactive element has a minimum 44×44px touch target (via `min-height`, `min-width`, or invisible padding). This is enforced in Playwright tests at 8 viewport widths.
- **Do** use `text-wrap: balance` on all h1, h2, h3 elements. Persian text with orphaned numbers or particles on the last line is a typographic failure.
- **Do** provide explicit `aria-label` attributes in Persian for all buttons, inputs, and navigation landmarks. All download buttons include the resource title in their label.
- **Do** use CSS `animation-delay` with the `--stagger-step` token (60ms) to create measured entrance choreography, not simultaneous reveals.
- **Do** keep each Three.js renderer scoped to its **own dedicated host container**, with proper initialization, resize, lifecycle, cleanup, and fallback. The existing homepage uses `.hero-stage`; dedicated course pages use `.course-hero-stage` (namespaced inside `.course-hero-<slug>`). Decorative canvases use `aria-hidden="true"` and `tabIndex=-1`; any meaningful controls must remain accessible in semantic HTML outside the canvas.
- **Do** keep the primary font import size minimal — only Arabic-400, Arabic-500, Arabic-600 for Vazirmatn and Arabic-600, Arabic-700 for Estedad. No Latin subsets are loaded.

### Don't:
- **Don't** use gradient text anywhere except the hero `h1 span`. That gradient (violet → cyan → ice) is a hero-only signature. Applying it to section headings, card titles, or any other text element cheapens the system instantly.
- **Don't** add decorative blur (`backdrop-filter: blur`) or glass effects to any surface. The depth system is tonal layering (deep → canvas → surface → raised), not frosted glass.
- **Don't** introduce new **shared UI** accent colors or recolor site-wide navigation, buttons, and resource controls. Course visualizations may use scientifically justified colors (e.g., spectral light) within their visual scene, without turning them into arbitrary decorations or UI-wide accent schemes.
- **Don't** use `box-shadow` on elements at rest. Shadows are earned through interaction (hover, focus). The only exceptions are the mobile download toast and the active course pill.
- **Don't** add a kicker, eyebrow, or overline label above section headings. The `.eyebrow` component exists only inside the `.section-heading` pattern alongside the heading — it is a contextual sibling, not a decorative prefix. The heading speaks for itself.
- **Don't** use icon fonts or emoji. All icons are inline SVGs with consistent `viewBox="0 0 24 24"`, `stroke-width="1.6"`, `stroke-linecap="round"`, `stroke-linejoin="round"`. The icon vocabulary is defined in `main.ts` paths object.
- **Don't** use `white-space: nowrap` on Persian text content without `overflow: hidden` and `text-overflow: ellipsis`. Unbounded nowrap on Persian in narrow containers causes catastrophic overflow in RTL layout (documented in [docs/archive/UI_UX_MOBILE_ISSUES_REPORT.md](./docs/archive/UI_UX_MOBILE_ISSUES_REPORT.md), Issue #1).
- **Don't** nest cards inside cards. The collection tile, manual card, and report row are flat — they contain text, icons, and buttons, never other cards.
- **Don't** auto-play sound, video, or distracting high-frequency animation on page load. The homepage has one continuous visual scene; a course page may likewise have one restrained, curriculum-specific continuous hero animation. Pause work when hidden or offscreen, respect reduced-motion, and never animate decorative elements continuously in competition with content.
- **Don't** add new Three.js scenes to non-hero sections of existing pages. Three.js scenes live strictly in hero viewports (`.hero-stage` on the homepage; `.course-hero-stage` on 3D course pages). Non-hero content and catalog sections remain 2D and free of 3D canvases. All scenes must follow the same lifecycle, performance, and accessibility patterns.

---

## Appendix A: Course-Specific Page Design Principles

Future pages for individual courses (e.g., "Optics Laboratory") should extend this system, not replace it.

### Identity Extension
- Each course page inherits the full base system: dark canvas, typography, spacing, component library, motion tokens.
- The global UI retains the existing cyan/violet/archive-metal roles. A course-specific scientific **scene** may use physically meaningful colors (e.g., visible-spectrum wavelengths in optics) confined to the visualization. A course page does **not** introduce a new global action, navigation, or interface accent color.
- Course identity comes from the phenomenon, geometry, material, composition, and editorial copy. Scientific scene colors should not automatically spill into section markers, buttons, filters, shared navigation, or the footer.

### Scientific Three.js Animations (Integration Standards)
- **Physics-native only.** Every Three.js visualization must depict a real physical phenomenon from that course's curriculum (Snell's law, diffraction patterns, lens optics, wave interference). Never use abstract particle effects, floating orbs, or geometric decorations.
- **Same lifecycle contract as the homepage hero.** Every Three.js scene must implement: IntersectionObserver pause/resume, document.visibilitychange pause, prefers-reduced-motion static frame, WebGL context loss recovery, AbortController cleanup, requestAnimationFrame with frame-time capping.
- **Performance approach:** Use the homepage's current pixel-ratio ceilings (1.6 desktop, 1.15 mobile) as initial guidelines, not universal invariants for every new effect. Prefer instancing for repeated objects, bound GPU cost, and tune mobile detail using profiling and screenshot comparisons. Avoid fixed instance-ratio or frame-rate mandates unless measured performance warrants them; animation speed must remain elapsed-time-correct.
- **Container isolation and input:** Each scene lives in its own dedicated container. A decorative canvas should be pointer-transparent, while optional subtle interactions (such as mouse proximity) may be handled on a suitable parent without intercepting text, links, or downloads. Any essential controls must be keyboard- and touch-accessible in HTML. Use graceful appearance and static fallbacks.
- **Fallback behavior:** If WebGL is unavailable or the dynamic import fails, the page must remain fully functional with a static representation (SVG diagram, CSS illustration, or simply the text content over the dark canvas).
- **No competition with content.** The visualization occupies a hero or section background — never inline with reading text, never as a required interactive widget that blocks task completion.

### Layout Continuity
- Same container widths, same breakpoints, same spacing tokens.
- Course pages use a **compact, borderless, course-specific scientific hero** (`.course-hero`) that blends into the dark page background (breadcrumb → course title and useful summary alongside a scientifically accurate visualization → immediately accessible resources). The legacy `.library-intro` card is preserved exclusively on the bare `/library.html` catalog route, not used as a frame for course heroes. The homepage keeps its larger signature dipole hero; course heroes remain shorter (min-height 440px desktop, 290px–350px mobile) so students can reach files quickly.
- Course hero scenes are optional enhancements: if WebGL fails or motion is reduced, title, metadata, resource filters, and downloads remain fully usable.

---

## Appendix B: Anti-AI-Slop Design Rules

These rules exist to prevent the common failure modes of AI-generated UI, which tend toward homogeneous, over-decorated, under-considered output.

1. **No icon-heading-text cards as page structure.** This project's collection grid earns its card layout because each tile represents a navigable course with real metadata. Do not replicate this pattern for features, benefits, steps, or any content that could be a list, a table, or prose.

2. **No decorative section numbers** (01 / 02 / 03). Row numbers in the report table exist because they indicate sequence in a real list. Numbering sections of a landing page is a costume.

3. **No "hero metrics" pattern** (big number, small label, grid of stats). Resource counts appear in their natural context (badge, total, heading) — never as standalone metric cards.

4. **No stock gradient backgrounds.** Every gradient in this system has a specific justification: the hero background gradient simulates observatory lighting; the collection tile gradient provides material warmth; the library-intro gradient creates depth for the SVG watermark. Do not add mesh gradients, conic gradients, or multi-stop decorative gradients.

5. **No decorative illustrations, Lottie animations, or generic SVG "hero images."** The only ambient illustration in this system is `instrument-fragments.svg`, which serves a specific material-identity purpose. Course hero visuals are either a scientific Three.js visualization of real curriculum physics or a restrained, accessible static SVG diagram acting as a functional fallback when WebGL is unavailable—never generic stock illustrations.

6. **No light mode.** This is a dark interface by conviction (the `color-scheme: dark` declaration), not by toggle. The dark canvas is integral to the observatory aesthetic and to the 3D hero's visual integration. Do not add a theme switcher.

7. **No lorem ipsum in committed code.** All text is real Persian academic content. Placeholder text in development must use real course names, real resource titles, and real Persian academic vocabulary.

8. **No hover-only information.** Every piece of information visible on hover must be accessible via other means (title attribute, visible label, focus state). Touch devices never see hover states.

9. **One entrance animation per element, once.** Elements fade in on first appearance and stay. No scroll-triggered re-animations, no parallax, no elements that animate every time they enter the viewport.

10. **Committed world over category defaults.** When choosing between what is conventional for "academic websites" and what is committed in this system, choose the committed system. This is not a generic university portal — it is a precision instrument archive with its own material language.

---

## Appendix C: Desktop and Mobile Design Constraints

### Desktop (>700px)
- Side-by-side hero composition: text left (RTL: right), 3D canvas right (RTL: left)
- Full horizontal navigation bar with desktop-nav and archive-link
- Report table shows 4-column grid with visible table heading
- Collection grid scales from 2 to 4 columns based on width
- Hover states provide lift, glow, and directional icon animations
- Container padding: 40px per side at >1050px, 24px at 700–1050px

### Mobile (<700px)
- Stacked hero: centered text over fullbleed 3D canvas with fog backing
- Hamburger navigation with slide-down panel
- Report table collapses to 3-column grid, table heading hidden
- Collection grid: single column at <360px, 2 columns at 360–767px
- No hover animations — interaction feedback via `:active` only
- Download feedback becomes fixed-position toast at bottom of viewport
- Search input at 16px to prevent iOS auto-zoom
- Course pills and category filters become horizontally scrollable
- Container padding: 16px per side
- Homepage hero min-height: 480px to ensure 3D canvas has vertical presence (course heroes are more compact: 290px–350px on mobile to ensure immediate catalog visibility)
- Touch targets: all interactive elements ≥44px in both dimensions

### Tablet (700–1050px)
- Transitional layout: desktop navigation, mobile-density content
- Container padding: 24px per side
- Collection grid: 3 columns at 768px+
- Tighter report table grid with reduced gap and padding

### RTL-Specific Constraints
- `dir="rtl"` is set on `<html>`, not per-element
- Arrow icons in the hero and navigation point left (toward content in RTL)
- Breadcrumb separators use `‹` (left-pointing) which reads as forward-progression in RTL
- Scroll hint gradients on course pills fade from left (the overflow direction in RTL)
- File names are wrapped in `<bdi dir="ltr">` to preserve Latin filename rendering within RTL flow
- The hero-stage container has `direction: ltr` to keep Three.js camera coordinates consistent regardless of document direction
