# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Electron desktop app (macOS and Windows) with a React renderer. Four windows: onboarding (fixed 1160 px wide, not resizable), the main window (sidebar, notes, history, settings), the floating recording widget, and the notes widget.

## Users

Everyday, non-technical people who want to talk instead of type. Most have never heard of OpenRouter, an API key or a "local model", so setup has to explain each of those in plain words before asking for anything. They arrive from the README or a download link, run setup once, and after that mostly meet Mumble as a small widget that appears while they hold a key.

## Product Purpose

Mumble is free, open-source dictation. Hold a key, speak, and the words are typed into whatever app is in front. A second shortcut, Draft, turns a spoken instruction into a written message. It can run fully on the device (Local) or through OpenRouter with a key (Cloud). Success is a new user dictating their first sentence within a couple of minutes of opening the app.

## Positioning

A personal, open replacement for paid dictation tools. Nothing is sold in the app. The one real choice a user makes is Local or Cloud, and either can be changed later in Settings.

## Operating Context

- Setup happens once, at a desk, with the microphone and keyboard to hand. Two system permissions (microphone, and accessibility on macOS) interrupt it.
- Day to day the main window is opened occasionally to read history, edit notes or change a setting. It should be calm and quick to scan.
- The recording widget floats over other apps and is always dark.
- Light and dark themes both ship and follow the system by default.
- Six interface languages: English, German, Spanish, Japanese, Korean and Traditional Chinese. Copy lengths vary a lot between them.

## Capabilities and Constraints

- Tailwind v4 with CSS-variable tokens in `src/styles/globals.css`; shadcn/ui primitives in `src/components/ui`.
- Fonts are bundled (no network at run time): Inter for interface text, Bricolage Grotesque for headings.
- The macOS main window uses vibrancy, so the sidebar tint is translucent.
- The onboarding window cannot be resized; every screen must fit 1160 x 928 and shorter displays.
- Every string goes through i18next and must exist in all six locale files.
- Try-it screens run the real dictation pipeline and paste into a real text field; that field must keep focus.

## Brand Commitments

Taken from the README artwork, which is the source of truth:

- Sunshine yellow `#FFC530`, warm ink `#17130F`, tomato red `#E13B24`, cream paper `#FCEEDE`, clay `#B86C44`.
- Heavy, tightly set grotesque lettering (Bricolage Grotesque ExtraBold): "Mumble it. It comes out typed."
- The squiggle "m" of the logo, which runs on into a long straight line: speech becoming a line of text.
- Flat illustration with no gradients, glows or glass.
- Light = yellow field with ink type. Dark = ink field with cream type and yellow marks.
- Bold setup, calm app: onboarding uses full yellow fields, illustration and big headlines. Working screens are paper and ink, with yellow only on primary actions and the current selection.

## Evidence on Hand

- README header images (light and dark) and three illustrations in `apps/www/public`.
- The logo SVG in `apps/desktop/assets/logo.svg`.
- No user research or analytics were available for this redesign.

## Product Principles

1. First words fast. Every setup step either unblocks dictation or is moved after it.
2. Say it plainly. No jargon without a one-line explanation.
3. One choice at a time, with a sensible default already picked.
4. Show, then ask. Each test screen proves a thing works by letting the user see it work.
5. No surveys. Setup never asks who the user is or where they came from.

## Accessibility & Inclusion

- Body text at least 4.5:1 and large text at least 3:1 against its surface, in both themes. Yellow never carries text on paper.
- Visible focus rings (ink on light, yellow on dark).
- Motion is short (150 to 250 ms) and removed under `prefers-reduced-motion`.
- State is never shown by colour alone: granted, selected and recording states also change an icon or label.
