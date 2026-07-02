# KIT FILM — Cinematic Jersey Ad Engine

A production-quality, real-time 3D experience for screen-recording into paid
sportswear ads (Meta / TikTok / Instagram). A rigged athletic soccer player
wears your kit, lit like a Nike / adidas / EA FC commercial, driven by 10
cinematic camera moves across three moody environments.

```bash
npm install
npm run dev      # open the printed localhost URL
```

Build: `npm run build` → static bundle in `dist/` (deploy anywhere).

---

## Controls (director's keyboard)

| Key | Action | Key | Action |
|----|--------|----|--------|
| **1** | Hero Orbit | **6** | Studio environment |
| **2** | Walk Cycle (tracking) | **7** | Tunnel environment |
| **3** | Chest Close-Up | **8** | Slow-Motion toggle |
| **4** | Crest / Logo Focus | **9** | Back-Name shot |
| **5** | Stadium environment | **0** | Restart animation |
| **C** | Next camera shot | **J** | Next jersey |
| **B** | Toggle letterbox bars | **H** | Hide / show UI |

There are **10 camera paths** (`src/camera/shots.js`): Hero Orbit, Chest
Close-Up, Crest Focus, Sleeve Detail, Back Name, Wide Cinematic, Low-Angle
Hero, Walk-Tracking, Walk-Orbit, Dramatic Push-In. Cycle them all with **C**;
`1`–`4`/`9` jump to the marquee ones. Every move is eased and cross-blended so
you can record continuously and cut in your editor.

**Recording tip:** press **H** to hide the UI (keep **B** letterbox on for the
cinematic frame), pick a shot, and screen-record. Press **8** for slow-motion
beauty passes.

---

## An honest note on "my exact jersey from one image"

Reconstructing a *photorealistic, physically accurate* 3D garment from a single
casual photo (with folds, an arm across it, perspective, and a person inside)
is **not** something that can be done faithfully and automatically in-browser —
that needs multi-view capture or manual retopo/bake work in Blender/Marvelous
Designer. I did not fake that.

What this project does instead — the best practical approach:

1. **The three kits you shared (Argentina, Portugal, Spain) are rebuilt as
   crisp 2048² procedural textures** in `src/jerseys/`. Every element is
   re-authored as vectors so it stays razor-sharp at any camera distance:
   the vertical sky/white stripes + gold pinstripes, the **AFA / FPF-armillary /
   RFEF crowned** crests, the brand marks (three-bar & swoosh), the
   **ARGENTINA / PORTUGAL / SPAIN** chest wordmarks, black/green/navy collar &
   cuff trims, shoulder taping, and the back **name + number**. They're mapped
   onto the garment through a UV atlas (`src/jerseys/atlas.js`) with a real
   cloth normal map (`src/jerseys/fabricNormal.js`) for knit + wrinkle relief.

2. **Drop-in your own kit:** put a flat, front-on photo/scan at
   `public/jerseys/custom/front.png`. On load it's cover-fit onto the jersey's
   front panel and added as an extra kit (cycle to it with **J**). This is the
   most accurate route for a brand-new design — a clean flat lay reads far
   better than a worn photo.

3. **Want a hyper-real player** instead of the built-in procedural athlete?
   See *Going further* below — swap in a Mixamo character in ~15 minutes.

Everything runs **offline with zero external asset downloads** — the player,
rig, animations, environments, crests and fonts are all generated or bundled.

---

## What's under the hood

- **React + Vite + Three.js + React Three Fiber + drei** — the requested stack.
- **Procedural rigged player** (`src/player/`): a lofted body, 22-bone
  skeleton, a custom gaussian skin-weight solver, and soccer **shorts, socks,
  and studded cleats** — no GLTF fetch required, so it always loads.
- **Layered procedural animation** (`src/player/animation.js`): idle breathing,
  weight-shifting, natural look-around, slow turn-in-place, and a slow walk
  cycle — all additively blended and cross-faded with **GSAP**.
- **Cinematic post** (`@react-three/postprocessing`): **Bloom, N8AO ambient
  occlusion, Depth-of-Field** (focus tracks the camera's look-at), vignette,
  subtle chromatic aberration, film grain, SMAA.
- **HDR lighting** via drei `Environment` lightformers, **soft contact
  shadows**, **light fog**, faux **volumetric light cones**, and **floating
  dust** in every scene.
- **Three environments** (`src/scenes/`): dark premium **Studio** (reflective
  floor), floodlit **Stadium** (procedural crowd + pitch + towers), and a
  concrete **Tunnel** entrance with strip lighting and a glowing mouth.

---

## Going further — swap in a Mixamo player (optional, higher realism)

The procedural athlete is intentionally dependency-free. For maximum realism:

1. Grab a free rigged character + a "Soccer Idle" / "Walking" clip from
   [mixamo.com](https://www.mixamo.com) (free Adobe account). Download as
   **glTF (.glb)** or FBX→glTF.
2. Drop it in `public/models/player.glb`.
3. In `src/player/Player.jsx`, load it with drei's `useGLTF` + `useAnimations`,
   and apply the jersey texture built by `buildJerseyTexture()` to the shirt
   material's `map` (match its UVs; you may need to re-bake the atlas layout in
   `src/jerseys/atlas.js` to the model's UV islands).
4. Point the crest/wordmark placement at the model's chest UV region.

The camera director, environments, post stack, and kit textures all keep
working unchanged.

---

## Project map

```
src/
  App.jsx                 scene assembly, renderer, kit loading
  store.js                tiny pub/sub state (shot, env, jersey, slowmo…)
  Effects.jsx             postprocessing stack
  jerseys/                UV atlas + procedural kit painters + crests + cloth normal
  player/                 rig, skinning, body, garments, procedural animation
  scenes/                 Studio / Stadium / Tunnel + atmosphere (dust, light cones)
  camera/                 10 cinematic shots + the camera director
  ui/                     HUD overlay + keyboard controls
scripts/                  headless-Chromium screenshot / storyboard dev tools
public/
  fonts/                  self-hosted display fonts (offline)
  jerseys/custom/         drop front.png here for your own kit
```
