# Pockets 🎁

**Interactive surprise cards you step into.** Like an old pop-up birthday card, made into a tiny game.

You open the gift. You play 2–5 small tasks: catch the lights, turn the rings, echo a melody, solve a riddle, rub the frost, join the dots. After each task the painted scene gets brighter. At the end it turns into a second scene, and a handwritten note appears.

<p align="center">
  <a href="https://kavyaspatil-mankum.github.io/pockets/"><b>▶ Open the Pocket Shelf</b></a> &nbsp;·&nbsp; <a href="https://kavyaspatil-mankum.github.io/pockets/studio/"><b>✎ Make your own in Pocket Studio</b></a>
</p>

[![Pocket Shelf](thumb.jpg)](https://kavyaspatil-mankum.github.io/pockets/)

## The 10 Pockets

Tap a picture to play. Each one works on any phone, with no app and no sign-in. Best with sound on.

### Indian

<table>
<tr><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/holi/"><img src="holi/cover.jpg" alt="Colours of Holi" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/holi/"><b>Colours of Holi</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/holi/">Play ▶</a></td><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/marine/"><img src="marine/cover.jpg" alt="Rain on Marine Drive" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/marine/"><b>Rain on Marine Drive</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/marine/">Play ▶</a></td></tr>
<tr><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/himalaya/"><img src="himalaya/cover.jpg" alt="Himalayan Dawn" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/himalaya/"><b>Himalayan Dawn</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/himalaya/">Play ▶</a></td><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/thar/"><img src="thar/cover.jpg" alt="A Night in the Thar" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/thar/"><b>A Night in the Thar</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/thar/">Play ▶</a></td></tr>
<tr><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/cricket/"><img src="cricket/cover.jpg" alt="Last Ball Six" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/cricket/"><b>Last Ball Six</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/cricket/">Play ▶</a></td><td width="50%"></td></tr>
</table>

### International

<table>
<tr><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/neon/"><img src="neon/cover.jpg" alt="Neon Rain" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/neon/"><b>Neon Rain</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/neon/">Play ▶</a></td><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/dragon/"><img src="dragon/cover.jpg" alt="The Dragon's Library" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/dragon/"><b>The Dragon's Library</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/dragon/">Play ▶</a></td></tr>
<tr><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/ocean/"><img src="ocean/cover.jpg" alt="Bioluminescent Bay" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/ocean/"><b>Bioluminescent Bay</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/ocean/">Play ▶</a></td><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/noir/"><img src="noir/cover.jpg" alt="The Case of You" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/noir/"><b>The Case of You</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/noir/">Play ▶</a></td></tr>
<tr><td width="50%" align="center"><a href="https://kavyaspatil-mankum.github.io/pockets/saturn/"><img src="saturn/cover.jpg" alt="Window to Saturn" width="100%"></a><br><a href="https://kavyaspatil-mankum.github.io/pockets/saturn/"><b>Window to Saturn</b></a> · <a href="https://kavyaspatil-mankum.github.io/pockets/saturn/">Play ▶</a></td><td width="50%"></td></tr>
</table>

## Send one on WhatsApp

1. Copy the link of a Pocket, for example `https://kavyaspatil-mankum.github.io/pockets/holi/`.
2. Paste it into the chat. WhatsApp shows the cover picture and the title.
3. The other person taps it. The Pocket opens in their browser.

## Make your own

1. Open **[Pocket Studio](https://kavyaspatil-mankum.github.io/pockets/studio/)**.
2. Pick a starting idea, or start empty.
3. Type who it is for, pick a wrapper (gift box, letter or cloth pocket) and a picture world.
4. Pick 2 to 5 tasks and write your note.
5. Press Play to test it. Then share the link.

Your Pocket saves in your own browser.

## How it is built

- One small engine (`engine.js`, no libraries): wrappers, drawn worlds, seven task types, WebAudio chimes, a painted-scene layer that brightens with progress and crossfades to the reveal.
- Each Pocket is a plain recipe (JSON): who it is for, wrapper, tasks, note, scene.
- Each Pocket folder has three pictures: `cover.jpg` (16:9 link preview), `bg.jpg` (the dim scene) and `reveal.jpg` (the final scene).
- Scenes painted with Nano Banana 3 (Google Gemini). Built with Claude.

Names in the notes are made up.

## Also by me

- [claude-skills](https://github.com/kavyaspatil-mankum/claude-skills): Claude skills for planning builds, ICU teaching and seminars.

— Kavya Patil
