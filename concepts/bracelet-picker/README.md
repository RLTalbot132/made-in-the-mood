# Bracelet picker (concept)

A full-screen "choose your mood" bracelet picker. It is a concept and is not published: the site build does not read this folder.

- Open `index.html` in a browser to see it.
- Edit `template.html` (layout, animation, bracelet list) or `themes.json` (colors), then run `node concepts/bracelet-picker/build.mjs`.
- `glints.json` holds each bracelet's highlight points (x, y, brightness) for the sparkle.
- Real shop pieces: Sunflower Skies, Daisy Daydream, Celestial Bond (cut out of the photos in `media/uploads`).
- The other nine are concept designs with sample names and prices, rendered by `render/beads.py`.
- The demo bag only increments a counter. It does not take orders.
- The current design supersedes the game interface in the original PROMPT.md. The name rises before the bracelet drops. Pause motion is available to everyone. Arrow keys, thumbnails, swipes and desktop wheel gestures change the selection.
