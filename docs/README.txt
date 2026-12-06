HOLLOWREACH · build 51 · UI v17 · EMBER

  HOLLOWREACH_CAMPAIGN_51_SHIP.js     448,384 B   World Code
  PROBE.min.css                           167 B   CSS test — paste this first
  HOLLOWREACH_PLATES_ONLY.min.css       7,280 B   rail decoration, no icon art
  HOLLOWREACH_RAIL_ONLY.min.css        33,846 B   rail decoration + painted icons
  HOLLOWREACH_UI_EMBER.min.css         40,104 B   the whole pack
  lib/*.min.js                                    optional boxed room system

THE OPENING SCENE IS UNCHANGED FROM THE ORIGINAL CAMPAIGN
  Build 52 (more meshes, single-tick staging, raised camera) was withdrawn. The opening diorama
  here is the original campaign's: 85 meshes, the 22 x 3.45 deck, two guards, the cage, staged six
  per tick behind "Preparing opening · N / 85", camera at origin + (0.15, -3.62, 13).
  Checked against uploads/HOLLOWREACH_CAMPAIGN_27_WORLD_CODE.js by recording every mesh both builds
  create at t = 6 s and comparing size + colour: 85 vs 85, zero differences either way.

THE ICONS — YOUR PICKS, IN THE CODE
  gl_attack     "wand"
  gl_dash       "wind"
  gl_bind       "heart-pulse"
  gl_rest       "hand-pointer"      in play — this is the button that was drawing a GEAR
  gl_up         "chevron-up"
  gl_down       "chevron-down"
  gl_map        "map-location-dot"
  gl_panel17    "book-open"         owner controls
  gl_tutorial19 "map-signs"         chapter / tutorial menu
  gl_chapter15  "map-signs"
  n26_leave     "door-closed"       leave game
  gl_rest@intro "chevrons-right"    the same button, while the opening scene runs

  gl_rest is the only button with two answers: build 51 checks the description — "Skip opening"
  gets chevrons-right, "use / continue" gets hand-pointer.

  Item names are gone from every button path: Shears / Diamond Sword -> star,
  Knight Sword -> bullseye, Heal Potion -> heart, Artisan Shears -> map-location-dot,
  Book -> book. That is what was drawing the checkerboard and the brown blob.

CSS PASTE LADDER — try them in this order
  1. PROBE.min.css            167 B    if the cards go pink, the hook works
  2. PLATES_ONLY              7,280 B  rail decoration, no icon art
  3. RAIL_ONLY               33,846 B  decoration + painted icons
  4. UI_EMBER                40,104 B  the whole pack
  If nothing changes at step 1, the CSS is not being imported at all and no later step can help.
  VIOLET and ICE are the same pack in the other two palettes.

VERIFIED  rig 20/20 on readable and minified · equiv 50 -> 51 IDENTICAL
