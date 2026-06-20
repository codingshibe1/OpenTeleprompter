# Open Teleprompter

**The teleprompter that lives on your screen.** A transparent, always-on-top overlay that floats over your video calls, recordings, and presentations so you can read your script while looking straight into the camera. No external hardware, no glass rigs, no second monitor. Just your words, floating exactly where you need them.

Open Teleprompter is free, open source, and runs entirely on your computer. Load your own scripts, never send a single word to a server.

---

## Why this exists

Every other teleprompter falls into one of two camps. Either it is a physical contraption that clamps to your camera and costs real money, or it is a website that runs in a browser tab you have to alt-tab away from, breaking eye contact every time you check your place.

Open Teleprompter is different. It is the only teleprompter built to overlay directly on your computer screen. It sits on top of whatever you are already doing, with a transparent background so you can see your call, your slides, or your recording software right through the text. Turn on click-through mode and your mouse passes straight through the words to the app behind them, so the teleprompter is visible to you but completely out of the way of your work.

Place it right next to your webcam and you read while you look into the lens. Your audience sees presence and eye contact. You see your script.

---

## Features

- **Floats over everything.** Always-on-top window that stays visible across full-screen apps and every desktop space, so it never disappears behind your meeting.
- **See-through background.** Adjustable opacity lets the screen behind the text show through, from nearly invisible to solid, whatever reads best for you.
- **Click-through mode.** Press one shortcut and your clicks pass through the teleprompter to the app underneath. Perfect for live calls and screen recordings where the window must not get in the way.
- **Bring your own scripts.** Drag and drop a `.txt`, `.md`, or `.pdf` file onto the window, or import it from the toolbar. Nothing is preloaded and nothing is hardcoded. Your content is yours.
- **Edit in place.** Type or paste a script directly into the window and start reading immediately.
- **Smooth, controllable scroll.** Adjustable speed from a slow crawl to a fast read, with play, pause, rewind, and restart, all on the keyboard.
- **Tune the reading experience.** Live controls for font size, line height, and background opacity so the text feels right for your eyes and your distance from the screen.
- **Mirror mode.** Flip the text horizontally for use with a physical beam-splitter glass rig if you have one.
- **Reading focus line.** A subtle marker shows you exactly where to be as the text moves.
- **Remembers your setup.** Your last script, scroll position, and all your settings are saved locally between sessions.
- **Fully private.** Everything runs on your machine. No accounts, no cloud, no telemetry.

---

## Perfect for

- Video calls where you want to look into the camera instead of reading off to the side
- YouTube videos, course content, and tutorials recorded straight to camera
- Webinars, livestreams, and online presentations
- Practicing speeches, pitches, and interviews
- Voiceover and narration work
- Anyone who wants to sound prepared without sounding scripted

---

## Getting started

You need [Node.js](https://nodejs.org) installed.

```bash
git clone https://github.com/codingshibe1/OpenTeleprompter.git
cd OpenTeleprompter
npm install
npm start
```

That launches the app. Drop a script onto the window or click **Import**, and press **Space** to start scrolling.

### Building a standalone app

To package a distributable app for your platform:

```bash
npm run build        # macOS (.dmg and .zip)
npm run build:win    # Windows
npm run build:linux  # Linux
```

The output lands in the `dist` folder.

---

## How to use it

1. **Load your script.** Drag a `.txt`, `.md`, or `.pdf` file anywhere onto the window, or click **Import**. You can also click **Edit** (or press `E`) to paste and type directly.
2. **Position the window.** Drag anywhere on the text to move it. Place it right under or beside your webcam so your eyeline stays on the camera.
3. **Set your background.** Lower the opacity until you can comfortably see both your text and whatever is behind it.
4. **Press Space** to start scrolling, and adjust the speed with the arrow keys until it matches your natural pace.
5. **Turn on click-through** with `Cmd/Ctrl + Shift + T` when you are on a live call, so your clicks reach the app behind the teleprompter. Move your mouse over the toolbar at any time to regain control of the window.

---

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / pause scrolling |
| `Up` / `Down` (or `W` / `S`) | Increase / decrease scroll speed |
| `Left` / `Right` (or `A` / `D`) | Jump backward / forward |
| `+` / `-` | Increase / decrease font size |
| `]` / `[` | Increase / decrease line height |
| `O` | Cycle background opacity |
| `M` | Mirror (flip text horizontally) |
| `E` | Toggle edit mode |
| `R` | Restart to the top |
| `H` | Hide / show the toolbar |
| `0` to `9` | Play / pause |
| `Cmd/Ctrl + O` | Open a script file |
| `Cmd/Ctrl + Shift + T` | Toggle click-through mode |
| `Cmd/Ctrl + Shift + Space` | Play / pause from anywhere, even when another app is focused |

---

## Built with

[Electron](https://www.electronjs.org). PDF scripts are parsed with [pdf-parse](https://www.npmjs.com/package/pdf-parse). No frameworks, no build step for the app itself, just clean HTML, CSS, and JavaScript.

---

## Contributing

Contributions are welcome. Open an issue to report a bug or suggest a feature, or send a pull request. This project is meant to be a simple, fast, private teleprompter that anyone can use and improve.

---

## License

MIT. Use it, fork it, ship it.
