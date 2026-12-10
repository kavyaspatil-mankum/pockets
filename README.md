# Pockets 🎁

**Interactive surprise cards you step into.** Like an old pop-up birthday card, made into a tiny game.

You open the gift. You play 2–5 small tasks: catch the lights, turn the rings, echo a melody, solve a riddle, rub the frost, join the dots. After each task the painted scene gets brighter. At the end it turns into a second scene, and a handwritten note appears.

![Pocket Shelf](thumb.jpg)

## Play

- **[Pocket Shelf](https://kavyaspatil-mankum.github.io/pockets/)**: all ten in one place
- **[Pocket Studio](https://kavyaspatil-mankum.github.io/pockets/studio/)**: make your own

| Indian | International |
|---|---|
| [Colours of Holi](https://kavyaspatil-mankum.github.io/pockets/holi/) | [Neon Rain](https://kavyaspatil-mankum.github.io/pockets/neon/) |
| [Rain on Marine Drive](https://kavyaspatil-mankum.github.io/pockets/marine/) | [The Dragon's Library](https://kavyaspatil-mankum.github.io/pockets/dragon/) |
| [Himalayan Dawn](https://kavyaspatil-mankum.github.io/pockets/himalaya/) | [Bioluminescent Bay](https://kavyaspatil-mankum.github.io/pockets/ocean/) |
| [A Night in the Thar](https://kavyaspatil-mankum.github.io/pockets/thar/) | [The Case of You](https://kavyaspatil-mankum.github.io/pockets/noir/) |
| [Last Ball Six](https://kavyaspatil-mankum.github.io/pockets/cricket/) | [Window to Saturn](https://kavyaspatil-mankum.github.io/pockets/saturn/) |

## How it is built

- One small engine (`engine.js`, no libraries): wrappers, drawn worlds, seven task types, WebAudio chimes, a painted-scene layer that brightens with progress and crossfades to the reveal.
- Each Pocket is a plain recipe (JSON): who it is for, wrapper, tasks, note, scene.
- Scenes painted with Nano Banana 3 (Google Gemini). Built with Claude.

Names in the notes are made up. Best with sound on.

— Kavya Patil
