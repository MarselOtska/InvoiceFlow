# InvoiceFlow visual system

InvoiceFlow is an editorial case study and a working review desk. The hero poses the discrepancy, the source document supplies evidence, and the receipt closes the story.

Use Source Serif 4 for editorial headings and amounts, DM Sans for controls and prose, and monospace for document metadata. Use tabular numerals for comparisons. The serif italic marks the changing part of the story.

Paper #FFFEFA carries navy #142B47 text. Cobalt #174BC4 links actions to the review task. Amber highlights the field under inspection. Pair every state with text. Keep a single prominent action at each decision.

Use a 1360px maximum canvas, a 5:7 hero and aligned rules. Below 769px, stack chapters and provide a document toggle that preserves the entered amount. Keep feedback under 220ms except for the explicit 450ms comparison. Honor reduced motion.

Before publishing, test the comparison, document toggle, correction, receipt replay and reset at 390px and 1440px. Update the repository cover when the hero changes.

## Interaction implementation

ReviewStory uses normal document scrolling. The printed sheets stay beside their captions and turn when the next caption reaches the viewport midpoint. At compact widths and short heights, the captions and SVG icons carry the entire explanation. The text is authoritative and decorative sheets are hidden from assistive technology.

SecurityPrint draws a fine engraved wave with a WebGL 2 fragment shader. Pointer movement distorts the wave locally. Resize and pointer events share a single pending animation frame. There is no continuous render loop. The fallback is a CSS dot grid. Reduced motion removes the shader and transitions.

Run the motion test with the local API running via `cd apps/web && node motion-check.mjs`. It checks chapter changes, comparison, overflow and navigation. Inspect the saved screenshots in /tmp for typography, contrast and clipping.
