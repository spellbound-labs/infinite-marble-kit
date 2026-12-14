# Make a machine for Infinite Marble Machine

[Open the creator kit](https://spellbound-labs.github.io/infinite-marble-kit/) · [Copy the Astra prompt](ASTRA.txt) · [See the example](examples/lunar-pier.json) · [Test both views](https://spellbound-labs.github.io/eternalmarchine/?edition=kit#build)

## The rules

1. The marble falls in at the **top center** and leaves through the **bottom center** before the scene ends.
2. The whole ride takes **20 seconds or less**. Include entrances, special sequences and the exit tunnel.
3. Keep all submitted assets within **10 MB total**. The kit measures the complete portable file in bytes, including any embedded scenery and music. The shared player and its built-in library are supplied separately.
4. Feature the **player’s own marble** throughout the ride. It must work in both **overview and marble POV**.
5. The machine runs automatically. No steering, clicks, choices or other player input. Switching views never changes the ride.
6. Everything else is open. Choose your own design, look, concept, music and art direction.
7. **Reply to the announcement tweet** with a public download link to your machine file. A clip or screenshots are welcome. Spellbound reviews replies and updates the site manually.

## From idea to reply

- Describe your world in the creator kit and copy the prompt into Astra. Add a reference if you like. Include the name you want in the credits.
- Paste the result into the checker. Attach a self-contained GLB scene or MP3 if you like. Save the checked JSON.
- Open the [player workshop](https://spellbound-labs.github.io/eternalmarchine/?edition=kit#build) and choose your file. Run **Preview floor** and **Preview POV** separately. After one run, reopen **Build a floor** to try the other view. Your draft stays in the tab.
- Watch the entire journey without touching the controls. Check the center handoffs, timing, credit, audio and camera clearance. Fix any issue and check again before replying.

The checker runs locally and never posts your work. A format pass cannot detect every camera obstruction or judge the artwork. Use media you can share publicly.

## Check locally

The [browser checker](https://spellbound-labs.github.io/infinite-marble-kit/) runs without installation. For a terminal or coding agent, use Node.js 22 or later. No dependencies or API keys are needed.

```sh
node check.mjs examples/lunar-pier.json
node check.mjs machine.json
node test.mjs
```

The command returns zero for a format pass and a nonzero exit code for invalid submissions. You can give it several filenames. Run `python3 -m http.server 8080` from this folder to use the browser version locally.

## What to build

Start with [Lunar Pier](examples/lunar-pier.json) or give [ASTRA.txt](ASTRA.txt) to your coding agent. Replace `{{idea}}` with your concept and public credit. The [live workshop](https://spellbound-labs.github.io/eternalmarchine/?edition=kit#build) uses the same rules as this kit.

| Field | How the player uses it |
| --- | --- |
| id, title, author | Unique lowercase slug, display title and public name |
| sky, mist, rail, light | Six-digit hex colors |
| seconds | Total duration, including 1.06 s for entry, 0.397 s for the hatch and 1.35 s for the tunnel. Choose more than 2.807 and at most 20. |
| marbles | Always 1. The host supplies the player’s actual glass, ID, tint, wear, glow and trail. |
| path | 2–128 points. Begin at [0, y, z] with y at least 6. Finish at [0, 1.42, 2.46]. The host completes the centered drop and exit. |
| props | Automatic mechanisms and scenery. The prompt lists all built-in types, motions and dimensions. Use an empty array for custom scenery alone. |
| model, music | Optional embedded GLB 2.0 and MP3. The web checker packs local files into these fields. |

### Custom scene and soundtrack

Build the scene in the same coordinates as the path. X points right, Y points up and positive Z comes toward the viewer. Use the GLB coordinate system after export. Pack textures inside the file. The player starts embedded animation clips when the marble reaches the rail. Leave the host marble, rails and cameras out of your model. The MP3 replaces the backing score for this floor. Sound follows the player’s mute setting.

The web checker embeds files as base64 data URLs using `model/gltf-binary` and `audio/mpeg`. The size meter includes encoding overhead. A raw asset may grow by about a third when packed. Keep the **saved JSON** at or below 10,000,000 bytes. Keep files self-contained so other people can play them without your computer or an external server.

### What a pass means

The checker validates timing, endpoints, payload size, field types, asset headers, supported automatic motion and use of the host marble. The host creates both cameras and supplies fixed entry and exit animations. The route drawing is a front projection of control points. Only the player renders the smoothed track, decodes assets and checks whether an id is already published. Watch both previews yourself for blocked sight lines, collisions, confusing turns and audio issues. The checker never uploads or posts your file.
