# Design notes

The brief asks for a "modern, professional" UI. Most generated dashboards now look identical: purple-to-blue gradients, Inter everywhere, rounded cards with soft shadows, three equal feature cards, gradient headline text, glassy panels, emoji icons. I wanted Gatepass to look like it was made for events, not from a template, so the look borrows from printed event material: posters, programs and ticket stubs.

## Choices

- **Type.** Archivo with its width axis pulled to 65-80% for headings, so titles read like a poster. IBM Plex Sans for body text, IBM Plex Mono for labels, codes and numbers (registration codes and seat counts line up). IBM Plex Serif is an option for event pages.
- **Colour.** Warm off-white paper (`#F2EFE8`), near-black ink (`#151412`), one signal red (`#D23A1F`) for actions and "attention". Green only means "live", amber only means "draft". No gradients.
- **Shape.** Square corners (2px at most), 1px ink borders and hairline rules instead of shadows and cards. Stats are big numerals separated by rules, like a ledger.
- **Ticket stubs.** Ticket categories and the confirmation ticket use a perforated edge with punched notches, the one decorative element in the app.
- **Layout.** Left-aligned, asymmetric 12-column grids. Lists are rows, not card grids.
- **Organizer pages are themeable, not generic.** The public page offers two layouts (Poster, Program), six accents plus a custom colour, three backgrounds and three heading styles. Every combination still follows the same rules above.

## Rules followed

- No purple/indigo defaults, no gradient text, no glassmorphism, no emoji as icons.
- Every input has a visible label; errors show next to the field and in an alert region.
- Focus is a 2px red outline, visible on every control.
- Empty states say what to do next instead of showing an illustration.
