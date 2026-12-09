---
name: Mumble
description: Free, open-source dictation. Bold setup, calm app.
colors:
  sun: "#ffc530"
  ink: "#17130f"
  tomato: "#e13b24"
  cream: "#fceede"
  clay: "#b86c44"
  paper: "#fffaf1"
  card: "#fffdf8"
  muted: "#f6ecdc"
  accent: "#f2e6d3"
  sidebar: "#f8eddc"
  border: "#e8dbc6"
  input: "#9e8b73"
  muted-foreground: "#6a5d50"
  brand-strong: "#8a5a00"
  destructive: "#cf2f1a"
  success: "oklch(0.5 0.12 152)"
  warn: "oklch(0.56 0.13 62)"
  info: "oklch(0.5 0.12 250)"
  dark-foreground: "#fff4e4"
  dark-card: "#1f1a15"
  dark-popover: "#241e18"
  dark-muted: "#2b241d"
  dark-accent: "#30281f"
  dark-sidebar: "#1c1712"
  dark-border: "#3a3128"
  dark-input: "#75675a"
  dark-muted-foreground: "#b9ac9b"
  dark-destructive: "#e8472f"
  widget-control: "#fff4e4"
  widget-control-muted: "#5a4e42"
typography:
  display:
    fontFamily: "Bricolage Grotesque Variable, Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "68px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Bricolage Grotesque Variable, Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Bricolage Grotesque Variable, Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.375
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
  widget: "24px"
spacing:
  row-gap: "10px"
  control-gap: "12px"
  card-padding: "20px"
  card-padding-lg: "24px"
  content-padding: "32px"
  field-padding-x: "40px"
  stage-padding-x: "48px"
  field-width: "400px"
  sidebar-width: "256px"
  content-max-width: "1200px"
components:
  button-primary:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
    height: "36px"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
    height: "36px"
  button-secondary:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
    height: "36px"
  button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
    height: "36px"
  button-ghost-hover:
    backgroundColor: "{colors.accent}"
  button-destructive:
    backgroundColor: "{colors.destructive}"
    textColor: "#ffffff"
    rounded: "{rounded.full}"
    padding: "8px 16px"
    height: "36px"
  setup-button-primary:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "12px 22px"
  setup-button-field:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sun}"
    rounded: "{rounded.full}"
    padding: "12px 22px"
  setup-button-ghost:
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.full}"
    padding: "12px 12px"
  skip-pill:
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "9px 16px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "24px"
  choice-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "20px"
  info-row:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
  done-mark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    size: "24px"
  input:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
  nav-item:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px"
    height: "32px"
  nav-item-active:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  keycap:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "12px 14px"
    height: "78px"
  keycap-active:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
  coach-bubble:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.xl}"
    padding: "12px 16px"
  coach-bubble-recording:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
---

# Design System: Mumble

## Overview

**Creative North Star: "Bold Setup, Calm App"**

Mumble has two registers drawn from one source, the README artwork. Setup is the poster: a full sunshine-yellow field (ink in dark), a flat illustrated figure, heavy Bricolage Grotesque lettering, and the logo's squiggle "m" running on into a long straight rule. The working app is the page that poster is printed on: warm paper, ink type, a cream sidebar, and yellow held back for the primary action, the active nav item, switches that are on, and the current selection.

The people using it are everyday, non-technical users. So the system is plain and physical rather than technical: one control per setup step, big readable type, a key drawn like a key, a check drawn as an ink disc. Nothing glows, nothing is glassy inside the app windows, and no state is carried by colour alone.

Light is a yellow field with ink type. Dark is an ink field with cream type and yellow marks. Every surface is tinted warm: there is no neutral grey anywhere in the token set.

**Key Characteristics:**

- Two registers, one palette: yellow fields and display type in onboarding, paper and ink in working screens.
- Yellow is a fill, never a text colour on paper; it always carries ink text.
- Flat surfaces with 1px warm borders and 16px corners; pills for every button.
- The squiggle-into-rule is the one brand motif, and it doubles as the setup progress bar.
- Continue and Back sit in one fixed footer on every setup step.
- Warm-tinted neutrals throughout; no cool greys.

## Colors

A poster palette of five README colours (sun, ink, tomato, cream, clay) plus a set of paper tints derived from them.

### Primary

- **Sunshine Yellow** (`sun`): the onboarding field in light, and in working screens the fill of primary buttons, the active sidebar item, checked switches/checkboxes/radios, the slider range, an active keycap and the coach bubble while recording. Always with ink on it. In dark it is also the mark colour (squiggle, progress fill, focus ring, mic bars).
- **Warm Ink** (`ink`): all text in light, the onboarding field in dark, done/check discs, tooltips, progress fill and selected-card outlines in light, the idle coach bubble, and the primary button when it sits on the yellow field.

### Secondary

- **Tomato Red** (`tomato`): illustration colour and first chart colour. The darker `destructive` is its text-safe and button-safe relative for destructive actions and errors.
- **Clay** (`clay`): illustration colour and third chart colour.

### Tertiary

- **Deep Amber** (`brand-strong`): the text-safe accent. Used wherever accent-coloured text or an accent icon must sit on paper. In dark it resolves to Sunshine Yellow itself.
- **Status tints** (`success`, `warn`, `info`): muted OKLCH status colours for the working app only (connection dots, confirmations, notices), each with a paper or ink foreground.

### Neutral

- **Paper** (`paper`): the working background and the onboarding stage in light.
- **Card Paper** (`card`): cards, popovers, the compose sheet; one step lighter than paper.
- **Cream** (`cream`): the README's cream. Kept as a brand token for illustration and artwork; the app's own working surface is the lighter Paper.
- **Sidebar Cream** (`sidebar`): the sidebar tint (translucent over macOS vibrancy).
- **Oat** (`muted`) and **Deeper Oat** (`accent`): icon tiles, secondary buttons, hover fills.
- **Warm Border** (`border`): the 1px line on every card and divider. **Field Stroke** (`input`) is the darker stroke on inputs, unchecked switches and unchecked radios.
- **Paper-Tinted Grey** (`muted-foreground`): secondary text, tinted from the paper rather than neutral.
- **Dark set** (`dark-*`): ink background, `dark-foreground` cream text, `dark-card`, `dark-popover`, `dark-muted`, `dark-accent`, `dark-sidebar`, `dark-border`, `dark-input`, `dark-muted-foreground`.
- **Widget controls** (`widget-control`, `widget-control-muted`): fixed light and dim buttons on the always-dark recording widget; deliberately not themed.

### Named Rules

**The Yellow Carries Ink Rule.** Yellow is a fill. It never sets text or thin icons on paper. Accent text on paper uses `brand-strong`; text links are ink with an underline.

**The Calm App Rule.** On working screens yellow appears only on the primary action, the active nav item, on-state switches and checks, and the current selection. Full yellow fields belong to onboarding.

**The No Green Tick Rule.** In onboarding, done and granted are an ink check disc (cream disc in dark), never green. Status green exists only as a small working-app signal beside a label.

## Typography

**Display Font:** Bricolage Grotesque Variable (optical-size axis; falls back to Inter Variable, system sans)
**Body Font:** Inter Variable (falls back to ui-sans-serif, system-ui)
**Label/Mono Font:** Inter for labels; the platform monospace only inside inline key chips.

**Character:** Heavy, tightly set grotesque lettering for anything that is a headline, and a quiet neutral sans for everything a person operates. Both fonts are bundled; nothing loads from the network.

### Hierarchy

- **Display** (800, 68px, line-height 1, -0.035em, balanced wrap): the two-line welcome headline only.
- **Headline** (800, 40px, line-height 1, -0.035em, auto-hyphenated): the step headline on the onboarding field.
- **Title** (700, 26px, line-height 1.15, -0.02em): page titles in the main app. The same heading style steps down to 22px for the lockup wordmark, 20px for choice-card titles and 17px for the sidebar brand and "Settings" heading.
- **Body** (400, 14px): interface text, settings rows, descriptions. Onboarding field copy runs larger: 17px on the welcome poster, 15px with relaxed leading under step headlines.
- **Label** (600, 13–14px): buttons (14px semibold), pill actions, progress-list rows and helper lines (13px).

### Named Rules

**The Headings Only Rule.** Bricolage Grotesque is for headings. Labels, buttons, data, inputs and navigation are always Inter.

## Layout

**Onboarding** is a fixed, non-resizable window (1160px wide). The welcome screen is one full field with the figure bleeding off the left edge and the squiggle starting at her hand. Every later step is two panes: a 400px field on the left (40px side padding, 68px top) holding the lockup, headline, one line of help, an optional hint under a hairline, and the labelled progress list at its foot; and the stage on the right (48px side padding) with the step's single control centred vertically, capped at 560px for passive steps. The footer row is pinned to the bottom of the stage: Back on the left, Skip and Continue on the right, in the same position on every step.

**The main app** is a 256px sidebar beside an inset content card (16px corners, 8px margin). Content uses 32px padding and a 1200px maximum width, under a 48px header and a 40px draggable titlebar. Settings pages are a title, a muted one-line description, then one bordered card whose rows are separated by hairlines; nested option groups are bordered cards inside it.

Rhythm is tight and regular: 8–12px between controls, 10px between list rows, 20–24px inside cards.

**The One Footer Rule.** Continue and Back live in the stage footer on every setup step. An instrument on the stage holds only its own "change" action and never its own advance button.

## Elevation & Depth

Flat. Depth comes from tonal steps (paper, card paper, oat) and 1px warm borders, not from shadows. Cards, choice cards, info rows and settings groups carry no shadow at all.

### Shadow Vocabulary

- **Compose sheet** (`box-shadow: 0 28px 60px -36px rgba(23,19,15,0.55)`): the one deliberate drop shadow, under the try-it sheet in onboarding, so it reads as a document lying on the stage.
- **Overlay lift** (shadcn `shadow-md` / `shadow-lg`): popovers, menus, selects and dialogs that float above the page.
- **Widget halo** (`box-shadow: 0 0 15px rgba(0,0,0,0.40)`): the recording widget and its cards, which float over other apps.

### Named Rules

**The Flat Card Rule.** A surface that sits in the page is flat with a 1px border. Only things that genuinely float (menus, dialogs, the compose sheet, the widget) cast a shadow.

## Shapes

Two shapes do nearly all the work. Buttons, switches, radios, badges on setup cards, progress bars and meter bars are full pills. Cards, choice cards, info rows, icon tiles, keycaps and the coach bubble use generously rounded corners (16px). Inputs and sidebar items are a smaller 10px; checkboxes 4px; the logo tile is a rounded square (29/128 corner). The recording widget is a 24px-radius dark pill.

Borders are 1px and warm. A selected choice card swaps its border to ink (yellow in dark) and gains a pale yellow wash. Text links are underlined with a thin, partly transparent ink line that darkens on hover. The squiggle is a round-capped 16-unit stroke that keeps its shape while its rule stretches to any width.

## Components

### Buttons

Friendly and definite: every button is a pill with semibold Inter.

- **Shape:** full pill (9999px).
- **Primary:** Sunshine Yellow with ink text (36px high, 16px side padding in the app; 12px by 22px in onboarding). Hover dims slightly (85% fill in the app, 0.94 brightness in onboarding); onboarding buttons press down 1px.
- **On a field:** when the primary action sits on the yellow field itself it inverts to ink with yellow text (cream with ink text in dark).
- **Outline / soft:** paper or card fill with a 1px ink-tinted border; hover fills with Deeper Oat.
- **Secondary:** Oat fill. **Ghost:** no fill until hover; onboarding's Back is a ghost in muted text. **Destructive:** deep tomato with white text.
- **Link:** ink text, underlined (4px offset, 35% ink decoration, full ink on hover). Never yellow.
- **Focus:** onboarding uses a solid 2px outline at 2px offset (ink in light, yellow in dark); app primitives use a 3px ring in the same colour at half strength.
- **Skip pill:** a small outlined pill (13px semibold, 9px by 16px) for skip, retry and grant; filled yellow when it is the row's main action.

### Cards / Containers

- **Corner Style:** 16px.
- **Background:** Card Paper on Paper.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1px Warm Border.
- **Internal Padding:** 24px for app cards, 20px for choice cards, about 14–19px for compact info rows.
- **Choice card:** a whole-card radio. Selected adds an ink border, a 20% yellow wash and a filled ink check disc (yellow in dark); unselected shows an empty ring.
- **Info row:** icon tile (Oat, 16px corners) + semibold title + muted description + a trailing status or action.

### Inputs / Fields

- **Text input:** transparent fill, 1px Field Stroke, 10px corners, 36px high. Select triggers and pickers are pills.
- **Focus:** border turns ink (yellow in dark) with a 3px half-strength ring.
- **Switch:** pill track, Field Stroke grey when off, yellow with a dark outline and ink thumb when on.
- **Checkbox / radio:** yellow fill with an ink border and ink mark when checked.
- **Slider:** Oat track, yellow range, paper thumb with an ink border.
- **Progress:** 8px pill track at 10% ink; fill is ink in light, yellow in dark.

### Navigation

A cream sidebar of 32px rows (14px Inter, 16px icons, 10px corners). Hover is a 6% ink wash. The active item is a solid yellow fill with semibold ink text. The brand and section heading at the top use the heading face at 17px. Tooltips are ink with paper text (inverted in dark), 12px, with a small arrow.

### Squiggle Rule (signature)

The logo's squiggle "m" running into a straight line. On the welcome screen it draws itself once (0.9s) and the rule extends after it. On every later step it sits at the foot of the field as the progress bar: the solid part grows with overall progress over a 20% track. Below it, the phases are listed by name: a filled check disc for done, a ring with a dot for current (semibold), an empty ring for upcoming. No numeric step count.

### Done Mark

A 24px ink disc with a paper check (cream disc with ink check in dark). The same mark as the progress list, used for granted permissions and the completion summary.

### KeyCap

A drawn physical key: 78px square minimum, 16px corners, paper fill, 1px border, with a 4px bottom edge drawn as an inset shadow so it follows the rounded corners. While the real key is held it turns yellow with an ink border, the bottom edge thins to 2px and the cap drops 2px. The bottom edge is depiction, not decoration.

### Coach Bubble and Mic Meter

The coach bubble is an ink bubble (16px corners, 13.5px bold) carrying the instruction with the user's real shortcut as inline key chips; it turns yellow with ink text while recording. The mic meter is twelve pill bars rising left to right, lit ink on paper and yellow on ink.

### Recording Widget

Always dark in both themes: a 24px-radius dark pill floating over other apps, with yellow marks (the draft pen, activity dots) and fixed light controls for stop and dismiss.

## Do's and Don'ts

### Do:

- **Do** keep full yellow fields, illustration and display type to onboarding, and keep working screens paper and ink.
- **Do** put ink on yellow, always. For accent-coloured text on paper use `brand-strong`.
- **Do** make every button a pill and every in-page card flat with a 1px warm border and 16px corners.
- **Do** keep Continue and Back in the fixed stage footer on every setup step.
- **Do** show done and granted as the ink check disc in onboarding.
- **Do** underline text links in ink.
- **Do** pair every colour state with an icon or label change (check disc, ring-and-dot, semibold weight).
- **Do** use the squiggle-into-rule as the brand motif and the setup progress bar.
- **Do** keep tooltips ink and the recording widget dark with yellow marks in both themes.
- **Do** draw keys with the inset bottom edge wherever a physical key is depicted.
- **Do** remove entrance and draw animations under `prefers-reduced-motion`.

### Don't:

- **Don't** set yellow text or yellow line icons on paper.
- **Don't** use green for success in onboarding.
- **Don't** add gradients, glows or glass to app surfaces, or drop shadows to in-page cards.
- **Don't** use Bricolage Grotesque for labels, buttons, inputs or data.
- **Don't** introduce neutral greys; tint every neutral toward the paper.
- **Don't** put an advance button inside a setup instrument or move the footer between steps.
- **Don't** spread yellow across a working screen beyond the primary action, active nav item, on-state controls and current selection.
- **Don't** add a numeric step counter to setup.
