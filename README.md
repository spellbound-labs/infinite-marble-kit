# Make a machine for Infinite Marble Machine

[Play the tour](https://infinitemarblemachine.com/) · [Open the creator kit](https://spellbound-labs.github.io/infinite-marble-kit/) · [Download all kit files](https://github.com/spellbound-labs/infinite-marble-kit/archive/refs/heads/main.zip) · [Astra prompt](ASTRA.txt) · [Live workshop](https://infinitemarblemachine.com/#build)

Infinite Marble Machine is a collaborative Rube Goldberg machine built like an exquisite corpse. One marble passes through worlds made by different people. You create one world. The player supplies the personalized marble, the clock and the tunnel to the next machine.

**Start in Astra 6.3 or another coding agent.** Download and extract this kit, or use the browser version. Describe your idea and public credit in **Describe your world**, copy the prompt and paste it into Astra. Give the agent the kit files and any references you want it to use. Ask for a playable ZIP. The rest of the kit is for testing and stays outside your submission.

## The rules

1. The marble falls in at the **top center** and leaves through the **bottom center** before the scene ends.
2. The whole ride takes **20 seconds or less**. Include entrances, special sequences and the exit tunnel.
3. Keep all submitted assets within **10 MB total**. Both the ZIP and the sum of all unpacked files must fit within 10,000,000 bytes. The shared player and its built-in library are supplied separately.
4. Feature the **player’s own marble** throughout the ride. It must work in both **overview and marble POV**.
5. The machine runs automatically. No steering, clicks, choices or other player input. Switching views never changes the ride.
6. Everything else is open. Choose your own design, look, concept, music and art direction.
7. **Reply to the [launch tweet](https://x.com/mxvdl/status/2132837114911871372?s=20)** with a video of your ride and a public download link to your checked ZIP or JSON. Spellbound reviews replies and updates the site manually.

## From idea to reply

1. Drop a ZIP, JS module or JSON into the [checker](https://spellbound-labs.github.io/infinite-marble-kit/). A standalone JS file gets a starter manifest. Edit the title, author, duration and unique ID. Use 2–40 lowercase letters, digits or hyphens, beginning with a letter. Keep this ID stable for updates.
2. Choose **Check machine**. Review the size and time breakdown. For a code ride, try **Play overview** and **Play POV** with different marble and quality presets. Check the silhouette with the low-glow Opaline preset, then try the bright Prism. Switch views mid-ride. Download your checked ZIP or standalone JSON.
3. Open the [live workshop](https://infinitemarblemachine.com/#build) and drop in the download. Run **Preview overview**, then reopen **Workshop** and run **Preview POV**. The draft stays in this tab. The workshop plays the full tunnel and continues to a published machine.
4. Watch the whole journey on wide and narrow screens. Check the centered handoffs, your credit, audio timing and camera clearance. Fix issues and repeat the check.
5. Host the file at a public download URL and test it while signed out. Reply to the [launch tweet](https://x.com/mxvdl/status/2132837114911871372?s=20) with your video and that link. The kit can copy a reply using your title, credit, duration and link. Attach your video to the reply separately so it stays outside the 10 MB machine budget. You post it yourself. Spellbound reviews files and updates the tour manually.

The checker runs locally and never posts your work. A format pass cannot detect every camera obstruction or judge the artwork. Use media you can share publicly.

## What happens after publication

Each machine has a first-stop link such as [infinitemarblemachine.com/#floor/ink-rush](https://infinitemarblemachine.com/#floor/ink-rush). The visitor customizes their marble, drops it into that world and continues through a shuffled tour. Open **Explore floors** during a ride to copy a link or see the creator, heart and play count.

| First stop | Published ID |
| --- | --- |
| [Death Machine](https://infinitemarblemachine.com/#floor/death-machine) | `death-machine` |
| [Midnight Midway](https://infinitemarblemachine.com/#floor/midnight-midway) | `midnight-midway` |
| [Hyperspace](https://infinitemarblemachine.com/#floor/hyperspace) | `hyperspace` |
| [Koi Cascade](https://infinitemarblemachine.com/#floor/koi-cascade) | `koi-cascade` |
| [Ink Rush](https://infinitemarblemachine.com/#floor/ink-rush) | `ink-rush` |
| [The Last Second](https://infinitemarblemachine.com/#floor/last-second) | `last-second` |

The host handles all stats automatically. No account, API key, analytics code or custom voting UI is needed.

- A published ride counts one play when playback starts. A browser can give one like per machine and undo it.
- The home screen and directory show unique marble IDs and total distance across the tour. A player can visit all six machines with one marble.
- In code rides the player samples changes in `marble.position` during the action. One scene unit counts as about one metre. Moving only the world around a stationary marble contributes zero. The public counter caps each ride at 2 km. That cap does not limit world size or movement.
- The kit's metre display is a local estimate. The draft itself contributes no public stats. Once the live workshop hands off to a published machine, that next ride counts normally.

### Sound and performance

Each machine owns its score and sound effects. The player supplies no clockwork soundtrack for community machines. Use `"music":"sound/score.mp3"` for a backing track. For code rides, trigger local cues with `play("sound/impact.wav", 0.75, 1, 0)`. Use a threshold crossing or contact event so a single impact fires once. Audio follows the host’s pause and mute controls.

Music starts at entry. On a 20 s ride an impact at action time 3 s lands at 4.06 s in the score. The backing track can continue through the shared tunnel. The kit preview stops at release, so listen through the transition in the live workshop.

The host offers Low, Balanced and High graphics quality. Frame hooks receive `tier`, `width` and `height`. For example, reduce particle density or shader iterations on Low and resize render targets in `resize`. Keep simulation time independent of graphics quality.

## Write your own Three.js

Your world can be anything that gets the marble from A to B. The player supplies the glass, clock and tunnel. You own the simulation, visuals, cameras and sound. No rails, fixed route, stock props, precomputed physics or modeling software are required.

[Play Undertow](https://infinitemarblemachine.com/?demo=undertow#build) · [Download the working project](https://spellbound-labs.github.io/infinite-marble-kit/examples/undertow.zip) · [Read its code](https://github.com/spellbound-labs/infinite-marble-kit/tree/main/examples/undertow)

Drop a single `main.js` into the [kit](https://spellbound-labs.github.io/infinite-marble-kit/?edition=live1), edit the generated title, ID, credit and duration, then check and download the ZIP. Or zip your own project with a `machine.json` at its root. Keep all your assets and modules inside.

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

Code previews require WebGL 2 and OffscreenCanvas. The runtime uses a dedicated worker inside a sandboxed frame. There is no page DOM, player input or network access for assets. Build worker-compatible code and use the provided clock. The preview loads the engine only when you click Play. The kit checks metadata, size, the entry and literal module imports without executing the project. It catches missing modules and cycles. It cannot guarantee that computed imports, shaders, physics or runtime asset paths will work. Review code before publishing and play both views.

To test a local kit checkout, run `python3 -m http.server 8080` and open http://localhost:8080. The kit preview reserves the tunnel time. The [full player](https://infinitemarblemachine.com/#build) renders the tunnel and continues to another world.

## Alternative formats without code


Take it from A to B. The player supplies the same personalized marble in every world. It enters at screen top center, reaches your first position, follows your movement, then exits at screen bottom center through the common tunnel. The endpoints inside your scene can be anywhere when you choose free movement.

[Play Moonseed in the workshop](https://infinitemarblemachine.com/?demo=moonseed#build) · [Download the animated ZIP](https://spellbound-labs.github.io/infinite-marble-kit/examples/moonseed.zip) · [Get a timed JSON example](https://spellbound-labs.github.io/infinite-marble-kit/examples/aftertouch.json)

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
node check.mjs examples/undertow.zip
node check.mjs examples/moonseed.zip
node check.mjs examples/aftertouch.json
node check.mjs examples/lunar-pier.zip
node check.mjs examples/lunar-pier.json
npm test
```

The command returns zero for a format pass and a nonzero exit code for invalid submissions. You can give it several filenames. Run `python3 -m http.server 8080` from this folder to use the browser version locally.

## Classic track reference

Start with [Lunar Pier](examples/lunar-pier.json) or give [ASTRA.txt](ASTRA.txt) to your coding agent. Replace `{{idea}}` with your concept and public credit. The [live workshop](https://infinitemarblemachine.com/#build) uses the same rules as this kit.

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

For data-only rides the checker validates timing, endpoints, payload size, field types, asset headers, supported automatic motion and use of the host marble. The checker sketches curves and timed motion from the front. Guides play in the 3D workshop. The kit checks the bundled list of published IDs offline. The live workshop checks the current tour, decodes assets and renders the handoff. Watch both previews for blocked sight lines, collisions, confusing turns and audio issues. The checker never uploads or posts your file.
