# Overtone source code

Private source for the Overtone app.

| File in `src` | What it is |
| --- | --- |
| `engine.js` | Sound: instruments, effects, playback, rendering, WAV and MIDI files |
| `music.js` | Presets, loops, the drummer, the demo song and tracker playback logic |
| `ui.js` | Studio: timeline, piano roll, audio editor, mixer, recording |
| `tracker.js` | Tracker screen and Send to studio |
| `main.js` | Commands, shortcuts, export and start-up |
| `style.css`, `body.html` | Look and page layout |
| `main.swift` | Mac window, menus, Touch Bar, MIDI keyboards, save dialogs |
| `installer.head` | The installer script, without the app packed inside |
| `build.py` | Joins the web files into `overtone.html` |
| `pack.py` | Runs `build.py`, then makes `install_overtone.sh` |
| `icon.py`, `icon.icns`, `icon.png` | App icon |

## Build it

You need Python 3, which comes with Apple's Command Line Tools.

    cd src
    python3 pack.py
    bash ../install_overtone.sh

For quick changes, run `python3 build.py` and open `overtone.html` in a browser.
