# Arcade Studio

A touch-first, installable web arcade with 29 games. The app runs entirely
in the browser and caches its assets for offline use after the first visit.

## Run locally

From this directory, run `python -m http.server 8765` and open
`http://localhost:8765` on the same computer.

## Android

Serve this directory over HTTPS, then open it in Chrome and use the browser's
install option. Microphone recording requires a secure context and microphone
permission. A plain HTTP LAN address generally cannot record on a phone.
Recordings and imported audio are processed locally.

## Controls

Hold the gray tab at the top right for half a second to pause. The pause panel
contains a short guide, volume slider, theme choices, and restart control.
Reverse Studio also puts import and WAV export controls in this panel.
The home icon returns to the collection.

Use swipes or arrow keys/WASD in movement games. Tap directly in timing games.
Word Guess has an on-screen keyboard. Each game has its own instructions in
the pause panel.

## Checks

Run these dependency-free tests with Node.js

```sh
node tests/smoke.cjs
node tests/behavior.cjs
node tests/audio.cjs
node tests/assets.cjs
node tests/sand.cjs
node tests/sound.cjs
node tests/worker.cjs
```

The tests use simulated DOM, time, and audio devices. They do not replace
testing touch, rendering, and microphone permissions on an Android device.

Fredoka is distributed under the SIL Open Font License. See
`Fredoka-OFL.txt` for the license.

The local Foley and interface clips are from Kenney’s
[Impact Sounds](https://kenney.nl/assets/impact-sounds) and
[Interface Sounds](https://kenney.nl/assets/interface-sounds), released
under CC0. License notices are in `audio/`. Sound effects use the pause
menu’s volume slider and are cached for offline play.
