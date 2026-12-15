# Accessibility and devices

*How three.js pages in this folder meet the HTML-Portfolio six rules, rule 5 (works on devices) in particular.*

A canvas is a picture. Screen readers can't see inside it, keyboards can't reach into it, and phones can struggle to draw it. Every 3D page must still make sense and work without the 3D.

## The minimum for every page

1. **Text alternative.** The canvas has `role="img"` and an `aria-label` saying what it shows ("A timber wall frame, 3.6 m long, with a window opening"), or it is `aria-hidden="true"` with the same description in visible HTML nearby. The library viewer shows each shape's name and `about` text in the card beside the canvas.
2. **No WebGL fallback.** If `new WebGLRenderer()` throws, the kit adds `.is-flat` to the host and the page shows a flat backdrop (`mount`) or the card and an error line (`Viewer`). Pages must look intentional in that state, not broken.
3. **Reduced motion.** Under `prefers-reduced-motion: reduce`: one still frame, no auto-rotate, no frame function. The kit and viewer do this; designs must make the still frame look finished.
4. **Every action available outside the canvas.** HTML buttons for every interaction (Turn, Wireframe, Light stage, Reset view in the viewer). Keyboard users can do everything a mouse user can.
5. **Focus visible.** Every control has a visible focus ring.
6. **Touch targets at least 44 × 44 px.**
7. **Contrast.** HTML text over the canvas meets WCAG AA (4.5:1, or 3:1 for large text) against every part of the scene it can sit over. Put a soft gradient scrim behind text over busy scenes. The `build-page` checker's contrast warning skips text over canvases, so check those by eye.
8. **No flashing** more than three times a second (no strobe effects, careful with glitch passes).

## Keyboard

- Orbit views: arrow keys rotate or pan (`controls.listenToKeyEvents(element)` on a focusable element, not `window`, so arrow keys still scroll the page elsewhere), `+`/`-` zoom, a "Reset view" button.
- Picking parts: a list of parts as buttons; selecting in the list highlights in 3D (and the camera can ease to it). Picking in 3D updates the list's `aria-pressed` and a live region.
- Step-through scenes (construction stages): "Previous" and "Next" buttons, the current stage announced in an `aria-live="polite"` region.
- Never trap focus in the canvas.

## Screen readers

- A short live region for changes the scene makes ("Stage 3 of 6: roof frame").
- Keep long descriptions in HTML (a details/summary under the scene: "What you're looking at").
- Don't put essential numbers only in 3D labels; repeat them in HTML.

## Devices

| Device | What to check |
|---|---|
| Phone, portrait (375 × 667 and smaller) | Subject fits the narrow horizontal fov (`02-cameras.md` fit uses the narrower fov); UI doesn't cover the subject; page doesn't scroll sideways; frame time OK |
| Phone, landscape | Short height: UI collapses, canvas still visible |
| Tablet | Touch orbit works; pinch zoom works; no hover-only controls |
| Laptop and desktop | Mouse orbit, wheel zoom, keyboard |
| High-DPI screens | Pixel ratio capped at 2 |
| Low-power devices | Fallback still frame or reduced quality; no overheating (pause off screen) |

Touch rules:

- A full-page background scene never captures touch: the page must scroll.
- An interactive viewer captures touch only inside its box (`touch-action: none` on its canvas). On phones, a "Tap to interact" overlay stops a scrolling thumb from getting stuck rotating a model; or allow vertical scroll and use horizontal drags to turn (`touch-action: pan-y` plus custom handling).
- Pointer events everywhere (mouse, pen, touch in one API).

Viewport height: use `min-height: 100svh` (with a `100vh` fallback first) so the address bar showing and hiding doesn't resize the scene every scroll.

## Performance as accessibility

Slow, hot, battery-draining pages exclude people on older phones. See `11-performance.md`: cap pixel ratio, pause off screen, keep pages under 15 MiB, offer a static image on very low-end devices (check `renderer.capabilities` and frame time, then drop to a still).

## Testing

- `tools/thumbs.py` proves the page renders without errors (desktop size).
- Chrome DevTools device mode at 375, 768 and 1280 px; `Emulation.setDeviceMetricsOverride` over CDP for automated phone-width screenshots (headless windows can't go below about 500 px wide).
- Real phone over USB (`chrome://inspect`) for frame time and heat.
- macOS VoiceOver (Cmd + F5) over the page: does the description make sense without the picture?
- Keyboard only: can you do everything?
- System setting "Reduce motion" on: is the still frame finished?
