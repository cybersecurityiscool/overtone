# Overtone tutorial

Overtone is a music studio and a step tracker in one app. You arrange and mix in the **Studio**, write patterns in the **Tracker**, and send tracker music into the studio when you like it.

## Install and open

You need macOS 12 or later, on an Intel or Apple silicon Mac.

```
bash ~/Downloads/install_overtone.sh
```

If macOS offers Apple's Command Line Tools, click **Install** and leave Terminal open. The script carries on by itself.

| Option | What it does |
| --- | --- |
| `--dmg` | Also makes `Overtone.dmg` on your Desktop |
| `--browser` | Skips the build, so the app opens in your web browser |
| `--uninstall` | Moves the app to the Trash |

The first time you open Overtone, it loads a demo song. Press **Space** to play it. To start fresh, open the menu at the top left and choose **New project**.

## Make your first song

1. Press **⌘N** for a new project, then set the tempo and key in the display at the top.
2. In the **Loops** panel on the right, click **+** beside "House beat". It lands at the playhead with its own track.
3. Press **L** to loop the region so that it fills more bars.
4. Click **Add track**, then **Software instrument**, and pick a sound from the library on the left.
5. Double-click the empty lane beside the new track. This makes a region and opens the piano roll.
6. Click in the piano roll to add notes. Drag sideways as you click to make them longer.
7. Press **Space** to listen.
8. Press **⌘S** to save. Overtone also restores your last session when you reopen it.

## The studio

### Regions on the timeline

| To do this | Do this |
| --- | --- |
| Move a region | Drag it |
| Copy a region | Hold **Option** while you drag |
| Make it longer or shorter | Drag its left or right edge |
| Select several | Drag a box around them, or **Shift**-click |
| Split at the playhead | **⌘T** |
| Repeat part of the song | Drag along the thin strip above the bar numbers, then press **C** |
| Add a marker | Right-click the bar numbers |
| Zoom | Hold **⌘** and scroll |

### Piano roll and steps

Select a note region and open the **Editor** tab.

- Double-click a note to delete it. Drag its right edge to change its length.
- Hold **Shift** and drag to select several notes.
- Drag in the strip at the bottom to change how hard notes are played.
- **Quantize** tidies timing, **Chords** builds a chord on each note, and **Arpeggiate** turns chords into a running pattern.
- **Steps** switches to a grid, which is handy for drums.

### Drummer

Choose **Add track**, then **Drummer (plays itself)**. In the editor, pick a style and adjust complexity, energy, fills and swing. **New take** gives you a different performance.

### Use your own audio

Click **Upload audio**, or drag a file onto the timeline. WAV and MP3 are safe choices. MIDI files work too, if you drag them in or press **⌘I**.

Select an audio region to reach these tools in the editor:

- **Normalize**, **Reverse** and **Pitch** change the sound.
- **Fit to** stretches it to a number of bars.
- **Slice at hits** cuts it at each beat.
- **To sampler** turns it into an instrument you can play.
- **Send to tracker** makes it a tracker instrument.
- The dots in the top corners set the fades.

### Record

1. Click **R** on a track to arm it.
2. Put the playhead where you want to start.
3. Press **R** on your keyboard. You hear one bar of clicks first.
4. Press **R** again to stop.

On an audio track this records your microphone, and macOS asks for permission the first time. Use headphones, so that the speakers don't leak into the recording. On an instrument track it records the notes you play.

### Play with your computer keys

Press **⌘K**. The row from **A** to **L** plays white keys, and the row above plays black keys. **Z** and **X** change the octave. Press **⌘K** again when you finish, because most letter shortcuts are off while it is open.

### Sound, effects and mixing

- **Sound** tab: shape the instrument and add effects. Drag a knob up or down, and double-click it to reset.
- **Mixer** tab: set levels, pan, and the sends to the shared reverb and echo.
- **Automation** (press **A**): click on a track to add points that change volume, pan or reverb over time. Double-click a point to remove it.
- **Bounce in place**: right-click a track to turn it into audio. This lightens the load on your Mac.

## The tracker

Press **⌘2** to open it, and **⌘1** to go back.

### How it fits together

- A **phrase** is 16 steps, and each step can hold a note.
- A **chain** is a list of phrases played in order.
- The **song** has 8 tracks, and each track plays a list of chains.

Numbers are in hexadecimal, so they count 0 to 9 and then A to F.

### Write a pattern

1. Pick an instrument on the right.
2. Click the **Note** column in the phrase.
3. Type notes with **Z** to **M** for low notes, and **Q** to **I** for high notes.
4. Press **Space** to hear the phrase.
5. Click the first empty cell in **Chain** and type the phrase number.
6. Click a cell in **Song** and type the chain number.
7. Press **Shift+Space** to play the whole song.

| Key | What it does |
| --- | --- |
| Arrows | Move |
| **Shift** + left or right | Move between song, chain and phrase |
| **Option** + up or down | Change a value by one |
| **[** and **]** | Change octave |
| **1** | Note off |
| **Return** | Repeat the last value |
| **Shift+Return** | New chain or phrase |
| **Delete** | Clear |

### Effect commands

In an **Fx** column, type the first letter of a command. If two commands share that letter, type it again to switch. Then move right and type the value.

| Command | What it does | Value |
| --- | --- | --- |
| ARP | Arpeggio | Two intervals, so `37` is a minor chord |
| CHA | Chance that the note plays | `FF` is always |
| CUT | Filter cutoff | Higher is brighter |
| DEL | Delay the note | Ticks, 6 per step |
| HOP | End the phrase here | Not used |
| KIL | Stop the note | After this many ticks |
| PAN | Left or right | `80` is centre |
| PIT | Slide the pitch | `80` is no change |
| RET | Repeat the note quickly | Every this many ticks |
| SMP | Start point in a sample | `00` is the beginning |
| TSP | Transpose | `80` is no change |
| VOL | Volume | `80` is normal |

### Move it into the studio

1. Click **Send to studio**.
2. Choose the song, the chain or the phrase.
3. Choose **Editable tracks** to keep the notes and instruments, or **One audio track** for a finished recording.
4. Choose where it goes, then click **Send to studio**.

The studio gets a copy, so later changes in the tracker don't alter it. Send it again if you want the new version.

## Export

Press **⌘B** and choose one:

- **Stereo mix**: one WAV file of the finished song.
- **Separate tracks**: a zip with one WAV per track, for mixing in Logic or another app. Shared reverb and echo are included in each track, and master effects are left out.
- **MIDI file**: the notes only.

## Touch Bar

On a MacBook Pro with a Touch Bar, you get start, play, record, cycle, metronome, undo, a studio and tracker switch, and a volume slider.

## Studio shortcuts

| Key | Action | Key | Action |
| --- | --- | --- | --- |
| Space | Play or stop | ⌘Z | Undo |
| Return | Go to start | ⇧⌘Z | Redo |
| R | Record | ⌘D | Duplicate |
| C | Cycle | ⌘T | Split |
| K | Metronome | ⌘J | Join note regions |
| , and . | Move one bar | L | Loop region |
| M and S | Mute or solo track | Q | Quantize |
| E | Editor | X | Mixer |
| B | Sound | O | Loops |
| A | Automation | ? | All shortcuts |

## If something goes wrong

- **No sound:** check the master volume at the top right, and that no track has **S** lit by accident.
- **The microphone doesn't record:** open System Settings, then Privacy and Security, then Microphone, and turn on Overtone.
- **The app opens in a browser:** the Mac window could not be built. Look for `overtone-build-log.txt` on your Desktop.
- **Letter shortcuts don't work:** close the on-screen keyboard with **⌘K**.
- **Playback crackles:** bounce a few busy tracks in place, or turn off some effects.
