# 雾隐森林 · WUYIN FOREST — 纸境书阁 · 第二册

A small three.js pop-up book game built in the handcrafted papercraft style of the installed `papercraft` skill,
based on the **雾隐森林** scene design from `jojo-workshop/game-01`
(`docs/change-request-wuyin-forest.md`, branch `origin/main` / CR-2026-001).

**雾隐森林 is Book II of 纸境书阁, a five-volume pop-up library.** The main menu stacks all five books like a
poker hand: Book I **深渊地牢** (now a playable pop-up dungeon prototype in `abyss.html` / `scene-abyss.js`),
Book II **雾隐森林** (this playable forest scene, selected by default), and Books III–V (`开发中`, in development).
Book II's 3D holographic flowing-quicksand collector card is showcased on the menu's opened-book intro spread.

The whole world is a printed card-stock diorama: layered paper trees, a torn parchment path, a torn-bank teal stream,
folded temple columns, a floating Creation Stone on paper clouds, and the Tree King's ring. Every silhouette has a
cut edge, a layered collage print, a soft world-tinted shadow, and is viewed through a long macro lens with a
tilt-shift focus band.

## Run

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

Everything is local: three.js r187 is vendored under `vendor/`, and the papercraft kit is under `lib/`
(local agent skills live under `.opencode/skills/`, which is gitignored; the runtime uses the vendored `lib/` and `harness.js` directly).

## Controls

| Key | Action |
|---|---|
| `WASD` / arrow keys | Walk SR-7 along the paper path |
| `Space` | Jump; press again in the air for a hover-jet double jump (root spikes can be jumped over) |
| `J` | Swing the hard-light saber — 40 damage in a front arc with a sweeping cyan slash |
| `K` | Shotgun spread — 6 pellets × 13 damage |
| `U` | Homing paper missile — 40 direct + 20 splash |
| `I` | Mount / dismount the Cloud Carp (at the stream / jetty) |
| `M` | Mute / unmute music and sound effects |
| `R` | Restart after falling (or `Shift+R` any time) |

The game opens on the **纸境书阁 five-volume menu**: five books fanned out like poker cards. Click a book (or use
`←`/`→` and `Enter`) and the **card-view → open-book transition** plays — the chosen card lifts out of the fan to
centre while the other volumes fan away, and its cover swings open onto an interactive two-page intro spread:

- **Left page** — the volume's flash card. Book II shows its **3D 全息流麻收藏卡** animated WebP; click it to open the
  lightbox with the standalone 60 fps WebGL2 HTML card and download links. Book I's flash card is still marked
  `第一册闪卡制作中`; Books III–V show placeholders marked `开发中`.
- **Right page** — the volume title, status, **地图简介**, route summary and controls, with the **进入故事** button below
  the intro. On Book II it starts the forest scene with the page-push/paper-bloom transition; on Book I it plays the
  same bloom and loads `abyss.html` (the Book I dungeon scene has its own HUD and a `← 返回书阁` link).
- **← 返回书阁** / `Esc` / clicking outside the book closes the intro and returns to the fan; `←`/`→` while open
  switches volumes. Books III–V are marked `开发中`. On-screen paper buttons also work with mouse / touch.

## Book I · 深渊地牢 (playable prototype)

`abyss.html` + `scene-abyss.js` + `src/dungeon-art.js` implement the map from `docs/abyss-dungeon-map-design.md`:
a ~320-unit python/curved route across **9 zones** and three descending tiers —
Tideworn Gate → Chain Gallery → Forge Yard → Black Aqueduct (bridge + Blind Eel mount) → Ossuary → Runed Cells
(with the Rune Spring healing side vault) → Lightless Shaft → Abyss Descent → Abyss Gate. It has **16 regular
encounters** (skeletons, minotaurs, moss treants, rune blade/spear guards, bone-jail archers), a 2-phase boss
**深渊狱守 · 墨洛刻** (chain wave / falling cages / chain spikes / phase-2 chain claws), overhead HP bars, 16-unit
zone culling, the same 1.5× DPR cap + adaptive quality governor, and reuses the shared hero/audio/HUD/papercraft kit.
Book I currently uses the existing forest score/SFX and a placeholder flash card; its own holographic collector card
is not generated yet. The deterministic route walk (`46/46` waypoints) and boss spawn/damage hooks are tested.

## The forest (same units as the design doc)

| Unit | HP | Defence / reduction | Melee / Ranged | In this build |
|---|---:|---|---|---|
| **SR-7** hero | 100 | 200 defence pool (breaks permanently) | 40 / 80 (6×13) + missile | White/cyan folded paper robot, 3D T-card model, floating hands |
| 骨头人 Skeleton | 20 | 160 pool (permanent break) | 20 / 0 | Patrolling rust-knife ambusher at the entrance / glade |
| 牛头人 Minotaur | 200 | 100 pool | 50 / 10 thrown axe | Blood-axe melee + flying axe in the left clearing |
| 宙斯护卫·枪 Zeus Guard (spear) | 260 | shield up: -80% damage, cannot attack | 30 / 20 returning spear | Gold armour, cross shield card, shield-up/down cycle |
| 宙斯护卫·刀 Zeus Guard (blade) | 200 | permanent -20% | 60 / 30 sword wave | Twin gold greatswords and a linear sword-wave projectile |
| 创世石 Creation Stone | invulnerable | — | — | Floating mossy rock on paper clouds: heals **+1 HP/s** nearby, drops **story fruit** that deals **20% max HP** to the hero and kills regular/elite enemies |
| 雾影树人 Mist Treant | 100 | 0 | 20 / 10 thrown fruit | Disguised as a dark tree with faint yellow eyes until you get close or hit it |
| 穿云鲤 Cloud Carp | 50 | 0 | 1 / 0 | Swims in the stream; press **I** to ride across the water; cannot leave the water |
| 变异弓手 Mutant Archer | 100 | 0 | 10 / 30 arrow | Hooded, faceless archer; locks a **red line for 3 seconds**, step off the line to dodge |
| 树人之王 Tree King (boss) | 6000 | 30 pool (breaks permanently) | 10 claw / 130 light wave | 2 phases, 5 skills: **light wave** (jump onto a floating stone deck to stay safe), **claw**, **bombs** (40), **root spikes** (60, 4 holes with a 3 s warning), and phase-2 **black claw** (100) |

Defeating the Tree King raises the portal behind him; walk into it to finish the page. The full design document
also specifies future map content that is out of scope for this little game.

**Map & encounters (extended winding route)**: the forest is now a long serpentine road of roughly **305 path units**
(about 1.7× the earlier version) across a `z = +10 … -118` route with the boss ring near `z = -126`. From the southern
entrance glade the parchment path loops past the temple ruins and the jetty/stream crossing, climbs through **four
northern bends**, then continues across a second stretch of content:
**Waystone Ruins** (a new cut-arch wall + fallen columns at `z ≈ -67`), the **minotaur hollow**, **Whisper Pond**
(printed torn-bank pond with lily pads, reeds, stones and two extra frogs around `z ≈ -91`), the **Spore Hollow**
(mushroom/fern groves), a **Ruined Shrine** with columns and flagstones (`z ≈ -109`), and a lantern-lined approach to
the Tree King's ring (`ARENA` at `z = -126.4`, portal behind at `-131.3`). The Creation Stone glade remains an
optional healing detour off the first northern bend. There are now **15 regular encounters + the boss** (six new ones
scattered through the second stretch: skeleton, minotaur, disguised treant, Zeus blade guard, mutant archer and
skeleton), with tighter aggro radii (skeleton 6.0, treant 8.2, minotaur 9.8, guards 9.5, archer 10.2) and most pairs
≥13 units apart so encounters stay small and spread out instead of several enemies piling up at once. After any enemy
takes a hit, a small paper-stock **HP bar** (with a thin defence strip when relevant) appears above its head; the Tree
King also gets a wider overhead bar in addition to the boss HUD bar.

The camera sits a little lower (pitch 42°, yaw can be dragged between 40–55°). The game opens on the **authored overview
with SR-7 in the lower-right** of the diorama; as soon as the player starts moving, the camera target eases smoothly
from the overview onto SR-7 over ~2.2 s (`CAMT` in `scene.js`, with `view.follow: [0, 0]`) and then keeps him
centered for the rest of the walk. Restarting returns to the authored overview and replays the glide on the next
move; deterministic `?capture` runs skip the glide. The southern foreground around the start was also filled with
trees/clutter so the centered follow view stays populated. The 3D cards, paper thickness and cut edges read strongly
from inside the book.

**Mist & frogs**: two layers of drifting paper mist sheets (broad banks + smaller low wisps) hang over the stream and
glades, and eleven paper frogs sit on the stream banks, flat lily pads and Whisper Pond — they breathe, startle-hop
between two nooks when SR-7 walks up, and occasionally croak with a soft cello/xylophone sample sound.

## Audio

The game has a generated **16-bar looping score** (soft piano arpeggios in A minor, a low cello drone, a wandering
flute melody, harp flourishes and music-box xylophone pings; ~56 s loop) plus ~47 SFX for SR-7's jump, hover
double-jump, light-saber swing/hit, shotgun, missile, explosions, mount, each enemy attack/defence/telegraph and boss
skill, healing, fruits, portal, victory and death. The four player attack sounds were rebuilt to match their skills:
**光刃** is a rising hard-light hum + airy crescent sweep, **霰射** is a low blast with six dry pellet cracks spread
across the stereo field, **追踪飞弹** is a launch pop + rising rocket motor + two-note lock-on chime, and explosions
add a filtered low noise burst — all layered over the same sample library, with a small filtered noise transient
helper for the paper-air attack layers.

All sounds are built live with WebAudio from the MIT/CC-BY-3.0 **tonejs-instruments** sample set
(`nbrosowsky/tonejs-instruments`, samples from VSCO 2 Community Edition, Karoryfer, and University of Iowa, released
under CC-BY 3.0). The raw instrument MP3s are in `audio/samples/`; attribution, source info and licence are in
`audio/SAMPLES-LICENSE.md` and `audio/SAMPLES-SOURCE.txt`. The engine is `src/audio.js`. SFX are constructed by
pitching, filtering, reversing and layering those instrument samples rather than shipping unrelated sample packs.
Press **M** to mute. Audio is skipped for deterministic `?capture` / `?test` runs.

## 3D holo quicksand collector card (Book II bonus)

Generated with the locally installed **holo-card-3d** skill v2.4.0 (`.opencode/skills/holo-card-3d/`, gitignored tooling, from
<https://github.com/deepslit/holo-card-3d>). The source is a clean `1200×1600` (3:4) in-engine capture of the same
雾隐森林 diorama with the HUD hidden (`cards/wuyin-forest/01_raw_layers/mid.png`, based on the `frames/overview.png`
composition). Route 1 keeps the original artwork full-bleed with `--auto-depth` relief; craft settings live in
`cards/wuyin-forest/card_config.json`: `emerald-jade` palette, `classic_sar_gold` frame, `golden_hour` lighting,
`cosmos_waves` holo pattern, `sar_quicksand` material, `embers` drifting motif, and an engraved `on_card` nameplate
(`UR · 第二册` / `雾隐森林`).

Game-used deliverables in `cards/wuyin-forest/output/`:

| File | Format / specs |
|---|---|
| `holographic_card.html` | Offline single-file **60 fps** WebGL2 interactive 3D card (`5.2 s` auto-orbit, drag/gyro, craft popover, built-in front-end GPU export) |
| `holographic_card.webp` | `690×960` transparent RGBA animated WebP, **84 frames @ 60 ms/frame ≈ 16.7 fps** (`5.04 s`), `loop=0`, `dispose=1` / `no_blend=1`, zero-ghosting |

The holo-card-3d pipeline's standard bundle also emits a 460×640 animated GIF, but that is only a convenience export
from the component; the game itself uses the HTML (interactive lightbox) and WebP (menu/card preview) only, so the
12 MB GIF is intentionally not kept as a game asset. It can still be exported on demand from the card's built-in
front-end GPU exporter. Skills technical verification covered HTML WebGL2 structure and transparent WebP timing/corners
with `asset_lint_warnings: []`. Visual QA: full-bleed forest scene intact with no HUD, gold frame and nameplate crisp,
holo/quicksand ribbons visible, no cropping of the diorama, clean transparent corners. The menu loads the animated
WebP lazily only when the Book II intro is opened (and drops its `src` again when the intro closes so the animation
stops decoding); the lightbox lazy-loads the interactive HTML iframe on first open and unloads it when closed.

## Lazy loading & rendering performance

- **Menu does no live 3D rendering**: after the initial frame the diorama render loop is paused while the opaque menu
  is shown (`__papercraft.step(0)`); it resumes only when **进入故事** starts the page-bloom transition.
- **Holo card WebP (6.4 MB animated) is lazy**: it has no `src` at startup, is fetched only when Book II's intro opens
  (during the cover-flip animation), and its `src` is removed on close/switch so the loop stops decoding.
- **Audio samples**: the ~47 instrument MP3s are no longer fetched/decoded on page load; `Sound.start()` loads them
  only after **进入故事** is clicked, while the transition animation covers the load.
- **Interactive 3D card iframe** (1.3 MB HTML + WebGL2) is created only on lightbox open and unloaded on close.
- Initial page load now issues 13 requests (HTML, JS modules, no WebP / MP3 / iframe).
- **Zone culling for the long map**: decorative cards/trees/bushes/ruins/lanterns are bucketed by world `z` in
  16-unit zones and only shown within ±42 units of the camera target (`updatePropZoneCull`), so the far 70 % of the
  792-piece world is neither drawn nor rendered into the shadow map until SR-7 walks near it. Hidden-zone handling is
  updated as the follow camera moves (also works for `place()` / `look()` captures).
- **Lightweight shadow casters**: tiny ground clutter (ferns, tufts, reeds, mushrooms, stumps) no longer casts shadows.
- **High-DPI cap + automatic quality governor**: rendering is capped at 1.5× pixel ratio on retina displays, and
  `PERF` in `scene.js` monitors real step time; if the frame rate drops below ~33 fps for ~1.15 s it smoothly lowers
  the render scale (down to 0.45×, resizing the post targets) and steps it back up after the scene is comfortably fast.
  It is skipped for deterministic `?capture`/`?test` runs. On the 1600×900 simulated-retina test (DPR 2) the completed
  map runs around 40–45 fps in headless Chrome; under artificial 8× CPU throttling the governor stepped the canvas down
  from 2400×1350 to 1536×864 to protect playability.
- Startup build: 859 pieces, 436 prints, ~2.0 s; `capture.py` reports 397 standing cards in the opening overview, no
  hero card cuts and no page errors.

## Project layout

```
index.html          page + paper-styled HUD + 纸境书阁 five-volume menu + 3D holo card lightbox (Book II)
scene.js            Book II 雾隐森林: world layout, units, boss AI, projectiles, menu flow, HUD hook, debug hooks
abyss.html          Book I page: paper-styled HUD + overlay (same controls) for the dungeon scene
scene-abyss.js      Book I 深渊地牢: 9-zone dungeon layout, enemies, Warden boss AI, HUD hook, debug hooks
src/art.js          Book II silhouettes + layered prints (trees, ruins, props, units)
src/dungeon-art.js  Book I dungeon prints (spires, cells, gates, braziers, cage, bell, water wheel, rune fountain, Warden)
src/hero.js         SR-7 folded paper T-card model + stride + hard-light saber
src/audio.js        WebAudio sample engine: 16-bar BGM sequencer + 47 SFX (sample layers + filtered attack transients)
audio/samples/      open-source instrument MP3s (piano, harp, flute, xylophone, cello) + attribution files
lib/                papercraft kit (paperkit-2d.js, paperkit-3d.js, paper-life.js, paper-motion.js, …)
harness.js          papercraft fixed popup-3d harness (kept as is)
vendor/             vendored three.js r187 (MIT)
cards/wuyin-forest/ holo-card-3d workspace: card_config.json, raw layers, processed QA, output bundle (HTML/WebP)
docs/               design notes: abyss-dungeon-map-design.md + abyss-dungeon-map.svg (Book I map concept)
.opencode/skills/   (gitignored) local papercraft + holo-card-3d skills — not project files
```


## Publish as GitHub Pages

The project is a pure static site (no build step, no server code, all asset paths are relative), so it can be published
directly from this repository as a GitHub Pages project site:

- `https://<user>.github.io/<repo>/` → `index.html` (纸境书阁 menu, Book II + Book I entry)
- `https://<user>.github.io/<repo>/abyss.html` → Book I《深渊地牢》
- `https://<user>.github.io/<repo>/cards/wuyin-forest/output/holographic_card.html` → standalone collector card

Two deployment options:

1. **Branch deploy (simplest)**: push the repo to GitHub → **Settings → Pages → Build and deployment → Source: Deploy
   from a branch → `main` / `(root)`** → Save. `.nojekyll` at the repo root stops Jekyll from preprocessing the static
   files.
2. **GitHub Actions (included)**: `.github/workflows/pages.yml` deploys the repo root whenever `main` is pushed or the
   workflow is run manually. Set **Settings → Pages → Source: GitHub Actions** once.

Notes: everything uses relative URLs (`./vendor`, `./cards`, `audio/samples/...`), so it works under the `/<repo>/`
subpath; the repo is ~123 MB (largest single file ~8.3 MB), below GitHub Pages' 1 GB site / 100 MB file limits. If the
source frames don't need to be public, they can be excluded from the deploy artifact later (`.opencode/` is already
.gitignored and never uploaded).

## Review frames

Screenshots are in `frames/` (captured at 1600×900 with the harness's deterministic clock):

- `menu.png` — 纸境书阁 five-volume poker-fan main menu (click any book to open its intro spread)
- `menu-intro.png` — Book II opened intro spread: left 3D holo card, right map intro + **进入故事** button
- `menu-opening.png` — card-view → open-book transition held at the two-page spread moment
- `menu-vol1.png` — Book I 《深渊地牢》 intro (playable, 进入故事 enters `abyss.html`; flash card placeholder)
- `abyss-overview.png` — Book I 深渊地牢 opening diorama
- `abyss-route.png` — nine Book I zones: Tideworn Gate, Chain Gallery, Forge Yard, Black Aqueduct, Ossuary, Runed Cells, Lightless Shaft, Abyss Descent, Abyss Gate
- `holo-card.png` — 3D holo collector-card lightbox with the 60 fps interactive WebGL2 card
- `overview.png` — opening diorama (lower 42° camera)
- `map-route.png` — six areas along the extended serpentine route: stream crossing, waystone ruins, Whisper Pond, north mid / spore hollow, ruined shrine, Tree King arena
- `midrise.png` — pieces rising on their hinges
- `key.png` — key light alone (shadow check)
- `boss.png`, `stone.png`, `test.png` — boss ring, Creation Stone glade, ?test material card
- `look-*.png`, `ruins.png`, `walk.png`, `lamp.png`, `frog.png` — close-ups (stream frogs, jetty, lantern)

`measure.py frames/overview.png` reports 18 PASS / 2 advisory WARN on the restored authored overview (focusCentre 0.76
vs 0.75 gate, cornerCentre 1.36 vs 1.2 gate; barePct 34.3, printDetail 0.100, clipPct 0.00 and the remaining gates pass).
`capture.py` reports: hero has no card cuts when standing or walking, no page errors (859 pieces / 397 standing cards
in the opening overview). (Append `?capture` / `?test` to skip the menu and start with the world open for deterministic
captures; `?start` also skips the menu.)

## Debug hooks

`window.__papercraft` is the harness capture hook. `window.__papercraft.game` exposes state and test helpers
(`damageBoss(n)`, `killAll()`, `reveal()`, `win()`, `openPortal()`, `melee()`, `shot()`, `missile()`, `mount()`,
`jump()`, `start()`) and `audio` (the sample audio engine, with `sfxNames`, `loaded`, `musicOn`, `toggleMute()`).
