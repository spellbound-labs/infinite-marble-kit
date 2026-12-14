# Make a machine for Infinite Marble Machine

[Open the creator kit](https://spellbound-labs.github.io/infinite-marble-kit/) · [Copy the Astra prompt](ASTRA.txt) · [Try the animated example](examples/moonseed.zip) · [Test both views](https://spellbound-labs.github.io/eternalmarchine/?edition=code#build)

## The rules

1. The marble falls in at the **top center** and leaves through the **bottom center** before the scene ends.
2. The whole ride takes **20 seconds or less**. Include entrances, special sequences and the exit tunnel.
3. Keep all submitted assets within **10 MB total**. Both the ZIP and the sum of all unpacked files must fit within 10,000,000 bytes. The shared player and its built-in library are supplied separately.
4. Feature the **player’s own marble** throughout the ride. It must work in both **overview and marble POV**.
5. The machine runs automatically. No steering, clicks, choices or other player input. Switching views never changes the ride.
6. Everything else is open. Choose your own design, look, concept, music and art direction.
7. **Reply to the announcement tweet** with a public download link to your machine file. A clip or screenshots are welcome. Spellbound reviews replies and updates the site manually.

## From idea to reply

- Describe your world in the creator kit and copy the prompt into Astra. Add a reference if you like. Include the name you want in the credits.
- Drop your JS, ZIP or JSON into the checker. You can also paste JSON and attach a GLB or soundtrack to create a ZIP. Fix any issues and download the checked file.
- Open the [player workshop](https://spellbound-labs.github.io/eternalmarchine/?edition=code#build) and choose your file. Run **Preview floor** and **Preview POV** separately. After one run, reopen **Build a floor** to try the other view. Your draft stays in the tab.
- Watch the entire journey without touching the controls. Check the center handoffs, timing, credit, audio and camera clearance. Fix any issue and check again before replying.

The checker runs locally and never posts your work. A format pass cannot detect every camera obstruction or judge the artwork. Use media you can share publicly.

## Write your own Three.js

Your world can be anything that gets the marble from A to B. The player supplies the glass, clock and tunnel. You own the simulation, visuals, cameras and sound. No rails, fixed route, stock props, precomputed physics or modeling software are required.

[Play Undertow](https://spellbound-labs.github.io/eternalmarchine/?demo=undertow#build) · [Download the working project](https://spellbound-labs.github.io/infinite-marble-kit/examples/undertow.zip) · [Read its code](https://github.com/spellbound-labs/infinite-marble-kit/tree/main/examples/undertow)

Drop a single `main.js` into the [kit](https://spellbound-labs.github.io/infinite-marble-kit/?edition=code), edit the generated title, ID, credit and duration, then check and download the ZIP. Or zip your own project with a `machine.json` at its root. Keep all your assets and modules inside.

```json
{"id":"my-world","title":"My World","author":"Anonymous","seconds":20,"entry":"main.js"}
```

This small gravity example works as a standalone JS file. The world is yours to replace.

```js
export default function create({ THREE, scene, marble, radius }) {
  scene.background = new THREE.Color(0x190d32)
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(3, 2, 0.3, 64),
    new THREE.MeshNormalMaterial()
  )
  drum.position.y = 1
  scene.add(drum)
  marble.position.set(0, 8, 0)
  let velocity = 0
  return ({ dt, u }) => {
    // Drop the drum out of the way before the host takes over.
    drum.position.x = 8 * THREE.MathUtils.smoothstep(u, 0.91, 1)
    velocity -= 12 * dt
    marble.position.y += velocity * dt
    if (marble.position.y < 1.15 + radius) {
      marble.position.y = 1.15 + radius
      velocity = 12
    }
  }
}
```

### Author API

Export a default function or a named `create` function from the entry module. Setup can be async. Return an update function or an object containing whichever hooks you need. The host calls them for you. Use synchronous frame hooks. You can use additional data in the manifest, for example a `config` object.

| Available in setup and frame hooks | Use |
| --- | --- |
| `THREE`, `scene`, `renderer` | Three.js r176, your scene and WebGLRenderer. Own the lights, shaders, effects and render targets. |
| `marble`, `profile`, `radius` | The personalized glass mesh, its profile and world radius of 0.165. Move the mesh in world space. Keep its material, ID and attached effects. Set `autoRoll: false` on your hooks for full rotation control. |
| `camera`, `anchor` | Perspective overview aimed down −Z at [0,5,0]. Move the lens and choose the orbit target freely. The player handles aspect and drag. |
| `manifest`, `arrival`, `duration`, `release`, `tunnel` | Project metadata and actual times in seconds. Use `duration` for the action. At 20 s total the split is 1.06, 17.193, 0.397 and 1.35. Short rides automatically scale the transitions. |
| `bytes(path)`, `text(path)`, `asset(path)` | Read a local Uint8Array, UTF-8 string or blob URL. Paths are relative to machine.json. |
| `await glb(path)`, `await texture(path)` | Load a self-contained GLB or color texture. Use custom loaders for other formats. |
| `play(path, volume=1, rate=1, pan=0)` | Play a local audio cue. Set `music` to an MP3, WAV or Ogg path in the manifest for a backing track. |

| Optional hook | Use |
| --- | --- |
| `update({t, dt, u})` | Advance your simulation once per action frame. First call is zero. Times are seconds, u is normalized progress. The host projects the arrival and release through your wide camera. |
| `camera({camera, t, u, width, height})` | Direct the overview after each simulation step. Keep the marble in frame, including on phones. |
| `pov({view, t, u})` | Adjust the chase camera after automatic positioning. Keep part of the marble visible. |
| `render({renderer, scene, view, pov, time, delta})` | Optional custom pipeline. Draw with the selected view and finish on screen. time and delta include the handoffs before the tunnel. The default renders scene with view. |
| `resize(width, height)` | Resize your buffers on drawing-buffer changes. Use renderer.getSize during setup. |

### Modules and preview

Import `three`, `three/addons/loaders/GLTFLoader.js` and relative ES modules directly. For npm libraries, circular imports or other addons, bundle your entry locally. For example, run `npx esbuild src/level.js --bundle --format=esm --external:three --outfile=main.js` with Three.js shared. Include any WASM and local dependencies in the ZIP.

Code previews require WebGL 2 and OffscreenCanvas. The runtime uses a dedicated worker inside a sandboxed frame. There is no page DOM, player input or network access for assets. Build worker-compatible code and use the provided clock. The preview loads the engine only when you click Play. A code package check verifies metadata, entry presence and size without executing the project. It cannot certify visuals, safety, timing under load or behavior. Review code before publishing. Test both views in the workshop with a customized marble and confirm the actual handoff.

To test a local kit checkout, run `python3 -m http.server 8080` and open http://localhost:8080. The kit preview reserves the tunnel time. The [full player](https://spellbound-labs.github.io/eternalmarchine/?edition=code#build) renders the tunnel and continues to another world.

## Alternative formats without code


Take it from A to B. The player supplies the same personalized marble in every world. It enters at screen top center, reaches your first position, follows your movement, then exits at screen bottom center through the common tunnel. The endpoints inside your scene can be anywhere when you choose free movement.

[Play Moonseed in the workshop](https://spellbound-labs.github.io/eternalmarchine/?demo=moonseed#build) · [Download the animated ZIP](https://spellbound-labs.github.io/infinite-marble-kit/examples/moonseed.zip) · [Get a timed JSON example](https://spellbound-labs.github.io/infinite-marble-kit/examples/aftertouch.json)

Choose **one** of these movement formats.

### Animate a guide in Blender

In Moonseed, each flower cushions the marble, then sends it flying to the next bloom. The ZIP includes an original score and a GLB with a moving empty called `Seed`. Its world position controls the marble, so no JSON path is needed.

```json
{
  "id": "moonseed",
  "title": "Moonseed",
  "author": "Spellbound",
  "seconds": 16,
  "guide": "Seed",
  "model": "art/garden.glb",
  "music": "sound/dew.wav"
}
```

1. Animate an empty at the center of the marble. You can parent it to a crane, animate the parent, or bake the result of a physics simulation. Give the empty a unique name. Include it in the active exported scene with the visible geometry.
2. Export a GLB or glTF 2.0 with animation enabled. Bake constraints. Leave the actual marble and cameras to the player. The longest clip in each freeform model plays once across the action. Shorter clips hold their last pose.
3. Put the empty's exact name in `guide`. The checker checks the named node and its animation hierarchy. The workshop decodes the scene and checks that the guide moves. Watch the real transfer points in both camera views.

### Write timed beats in JSON

Use `motion` for choreography, individual impacts or dense samples. A beat has the form `[u,x,y,z,arrival]`. The first four values are required. Increase u from 0 to 1 over the action. Repeat a position at a later time to hold. The optional arrival value controls the segment leading into the beat.

```json
{
  "id": "skip",
  "title": "Skipping Stone",
  "author": "Anonymous",
  "seconds": 9,
  "motion": [[0,0,8,0],[0.35,-3,4,0,"in"],[0.75,3,3,1,2.4],[1,0,1,2,"smooth"]]
}
```

| Arrival | Result |
| --- | --- |
| Omitted or `"linear"` | Constant velocity |
| `"smooth"` | Ease into and out of a segment |
| `"in"` or `"out"` | Accelerate or brake |
| Number | Add this vertical offset at the midpoint of a parabolic arc |

### Use a curve with optional rails

A `path` with `"rails": false` follows a smooth invisible curve through 2–4,096 XYZ points. Use `motion` for exact timing. Leave out `rails` on a classic track to keep the generated rails, lights and hatch from Lunar Pier. Only that classic format requires fixed track endpoints.

### Timing and scale

Include `id`, `title`, `author`, `seconds` and your chosen movement field. Colors, props and music are optional for free movement. A ride lasts more than 2.807 seconds and at most 20. The action starts at 1.06 seconds and lasts `seconds - 2.807`. The final 0.397 seconds of release and 1.35 seconds of tunnel belong to the host. Sound starts on entry. X points right, Y up, Z toward the viewer. The marble radius is about 0.165. Start near a 12 by 10 unit stage around [0,5,0] for legible close-ups.

## Pack a project

[Download Lunar Pier](https://spellbound-labs.github.io/infinite-marble-kit/examples/lunar-pier.zip) to try a complete example. Compress your project folder or select the files inside it and make a standard, unencrypted ZIP. Include one `machine.json`. If the archive contains just one JSON file, it can have any name.

```text
Lunar Pier/
  machine.json
  scene/stars.gltf
  scene/stars.bin
  textures/glaze.png
  sound/chimes.wav
  credits.txt
```

Use `"model": "scene/stars.gltf"` and `"music": "sound/chimes.wav"` in the ride JSON. Both paths are optional and relative to the JSON. List multiple scenes with `"model": ["art/tower.glb", "scene/stars.gltf"]`. Use forward slashes and match capitalization.

- Use packed GLB or standard glTF 2.0. Include local buffers and PNG, JPEG or WebP textures. In this example the glTF references `stars.bin` and `../textures/glaze.png`.
- Use MP3, WAV or Ogg audio that your browser can decode.
- Source files, credits and other extras travel with the ZIP. The player reads the ride and its referenced media only. For a code ride, the selected entry and its imports run in the isolated preview. Remove private files before sharing.
- Use up to 4,096 entries. Avoid symbolic links, absolute paths and remote dependencies. The checker ignores macOS metadata when it rebuilds a ZIP.

## Check locally

The [browser checker](https://spellbound-labs.github.io/infinite-marble-kit/) runs without installation. For a terminal or coding agent, use Node.js 22 or later. No dependencies or API keys are needed.

```sh
node check.mjs examples/moonseed.zip
node check.mjs examples/aftertouch.json
node check.mjs examples/lunar-pier.zip
node check.mjs examples/lunar-pier.json
node check.mjs machine.json
node test.mjs
```

The command returns zero for a format pass and a nonzero exit code for invalid submissions. You can give it several filenames. Run `python3 -m http.server 8080` from this folder to use the browser version locally.

## Classic track reference

Start with [Lunar Pier](examples/lunar-pier.json) or give [ASTRA.txt](ASTRA.txt) to your coding agent. Replace `{{idea}}` with your concept and public credit. The [live workshop](https://spellbound-labs.github.io/eternalmarchine/?edition=code#build) uses the same rules as this kit.

| Field | How the player uses it |
| --- | --- |
| id, title, author | Unique lowercase slug, display title and public name |
| sky, mist, rail, light | Six-digit hex colors |
| seconds | Total duration, including 1.06 s for entry, 0.397 s for the hatch and 1.35 s for the tunnel. Choose more than 2.807 and at most 20. |
| marbles | Always 1. The host supplies the player’s actual glass, ID, tint, wear, glow and trail. |
| path | 2–128 points. Begin at [0, y, z] with y at least 6. Finish at [0, 1.42, 2.46]. The host completes the centered drop and exit. |
| props | Automatic mechanisms and scenery. See rules.js for built-in prop names and dimensions. Use an empty array for custom scenery alone. |
| model, music | Optional local paths in a ZIP. Standalone JSON still supports embedded GLB and MP3 data. |

### Custom scene and soundtrack

Build the scene in the same coordinates as the movement. X points right, Y points up and positive Z comes toward the viewer. Use the GLB coordinate system after export. Pack textures in the GLB or include them alongside a glTF scene. Embedded animation begins after the opening drop. Leave the host marble, rails and cameras out of your model. Your soundtrack replaces the backing score for this floor. Sound follows the player’s mute setting.

### What a pass means

For data-only rides the checker validates timing, endpoints, payload size, field types, asset headers, supported automatic motion and use of the host marble. The host creates both cameras and supplies fixed entry and exit animations. The checker sketches curves and timed motion from the front. Guides play in the 3D workshop. Only the player renders the smoothed track, decodes assets and checks whether an id is already published. Watch both previews yourself for blocked sight lines, collisions, confusing turns and audio issues. The checker never uploads or posts your file.
