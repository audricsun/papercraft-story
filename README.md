# 雾隐森林 · WUYIN FOREST

A small three.js pop-up book game built in the handcrafted papercraft style of the installed `papercraft` skill,
based on the **雾隐森林** scene design from `jojo-workshop/game-01`
(`docs/change-request-wuyin-forest.md`, branch `origin/main` / CR-2026-001).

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
(the installed skill lives in `.opencode/skills/papercraft/`).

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

The game opens on a **closed pop-up book cover menu**; click the cover / START (or press `Enter`/`Space`) and the
cover swings open as the whole diorama rises from the flat page. On-screen paper buttons also work with mouse / touch.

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

The camera sits a little lower (pitch 42°, yaw can be dragged between 40–55°) so the 3D cards, paper thickness and
cut edges read more strongly from inside the book.

**Mist & frogs**: two layers of drifting paper mist sheets (broad banks + smaller low wisps) hang over the stream and
glades, and seven paper frogs sit on the stream banks and two flat lily pads — they breathe, startle-hop between two
nooks when SR-7 walks up, and occasionally croak with a soft cello/xylophone sample sound.

## Audio

The game has a generated **16-bar looping score** (soft piano arpeggios in A minor, a low cello drone, a wandering
flute melody, harp flourishes and music-box xylophone pings; ~56 s loop) plus ~47 sample-derived SFX for SR-7's jump,
hover double-jump, light-saber swing/hit, shotgun, missile, explosions, mount, each enemy attack/defence/telegraph
and boss skill, healing, fruits, portal, victory and death.

All sounds are built live with WebAudio from the MIT/CC-BY-3.0 **tonejs-instruments** sample set
(`nbrosowsky/tonejs-instruments`, samples from VSCO 2 Community Edition, Karoryfer, and University of Iowa, released
under CC-BY 3.0). The raw instrument MP3s are in `audio/samples/`; attribution, source info and licence are in
`audio/SAMPLES-LICENSE.md` and `audio/SAMPLES-SOURCE.txt`. The engine is `src/audio.js`. SFX are constructed by
pitching, filtering, reversing and layering those instrument samples rather than shipping unrelated sample packs.
Press **M** to mute. Audio is skipped for deterministic `?capture` / `?test` runs.

## Project layout

```
index.html          page + paper-styled HUD (HP / DEF / boss bar / skills / prompts / end card)
scene.js            game: world layout, printed ground, units, boss AI, projectiles, HUD hook, debug hooks
src/art.js          silhouettes + layered prints for this world's trees, ruins, props and units
src/hero.js         SR-7 folded paper T-card model + stride + hard-light saber
src/audio.js        WebAudio sample engine: 16-bar BGM sequencer + 47 sample-derived SFX
audio/samples/      open-source instrument MP3s (piano, harp, flute, xylophone, cello) + attribution files
lib/                papercraft kit (paperkit-2d.js, paperkit-3d.js, paper-life.js, paper-motion.js, …)
harness.js          papercraft fixed popup-3d harness (kept as is)
vendor/             vendored three.js r187 (MIT)
.opencode/skills/   installed papercraft skill
```

## Review frames

Screenshots are in `frames/` (captured at 1600×900 with the harness's deterministic clock):

- `overview.png` — opening diorama (lower 42° camera)
- `midrise.png` — pieces rising on their hinges
- `key.png` — key light alone (shadow check)
- `boss.png`, `stone.png`, `test.png` — boss ring, Creation Stone glade, ?test material card
- `look-*.png`, `ruins.png`, `walk.png`, `lamp.png`, `frog.png` — close-ups (stream frogs, jetty, lantern)

`measure.py frames/overview.png` reports all 20 storybook gates passing (focusCentre 0.71, barePct 39.4, printDetail
0.095, clipPct 0.00, cornerCentre 0.98). `capture.py` reports: hero has no card cuts when standing or walking, no page
errors. (Append `?capture` / `?test` to skip the menu and start with the world open for deterministic captures;
`?start` also skips the menu.)

## Debug hooks

`window.__papercraft` is the harness capture hook. `window.__papercraft.game` exposes state and test helpers
(`damageBoss(n)`, `killAll()`, `reveal()`, `win()`, `openPortal()`, `melee()`, `shot()`, `missile()`, `mount()`,
`jump()`, `start()`) and `audio` (the sample audio engine, with `sfxNames`, `loaded`, `musicOn`, `toggleMute()`).
