/*  HOLLOWREACH — ICON DESIGN SYSTEM
    Every icon is drawn on a 32x32 grid with crisp pixel edges, because that is what a Bloxd
    item texture actually is: a 32px PNG rendered small on a card. Shapes only — no thin lines,
    no text, no gradients that break when scaled down.
    Palette is Silksong-adjacent: bone and parchment against ash, with brass, oxblood, verdigris
    and one cold moth-blue. Nothing is fully saturated except the gold, which is what makes the
    coin read as money at 24 pixels. */
const P = {
  ink:'#080a0d', deep:'#12161d', slate:'#1e2530', ash:'#39424f', steel:'#6c7682',
  bone:'#cfc3a8', parch:'#efe4cd', white:'#f8f2e2',
  ox:'#6d241f', crim:'#a83b32', rust:'#c25b3a',
  brass:'#a8842f', gold:'#f0c14b', glow:'#ffe9a8',
  verd:'#2f6b5e', teal:'#69b8a4', mint:'#a8e0cf',
  moth:'#b9c9e0', pale:'#dfe8f4',
  viol:'#6d4fa0', lilac:'#a98ade'
};
const r = (x,y,w,h,f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const poly = (pts,f) => `<polygon points="${pts}" fill="${f}"/>`;

/*  A REAL PIXEL DISC. Computed per row so the silhouette is round at 32px and still crisp —
    a coin drawn with straight bars reads as a chest, which is what the first attempt did. */
function disc(cx, cy, rad, fill) {
  let out = '';
  for (let y = Math.ceil(cy - rad); y <= Math.floor(cy + rad); y++) {
    const dy = y - cy;
    const w = Math.floor(Math.sqrt(Math.max(0, rad*rad - dy*dy)));
    if (w <= 0) continue;
    out += r(cx - w, y, w*2, 1, fill);
  }
  return out;
}


/*  A COIN SEEN EDGE-ON: a bright top face, a gold body, a dark underside. Stacking these is
    what makes a pile of money; overlapping discs just made a logo. */
function slab(x, y, w, top, body, shade) {
  return r(x, y, w, 1, top) + r(x, y+1, w, 3, body) + r(x, y+4, w, 1, shade);
}

/* ------------------------------------------------------------------ crates */
/*  THREE SETS, FOUR TIERS EACH. The tier must be legible from the silhouette alone, so each
    set changes one thing per tier: number of bands, colour of the seal, brightness of the
    glow. Never rely on hue alone — the count is what reads at card size. */
const TIERS = [
  { k:'frayed',   c:'#8d949c', seal:P.steel, glow:'#9aa3ad' },
  { k:'even',     c:'#b4813f', seal:P.brass, glow:P.gold },
  { k:'fine',     c:'#8f74c9', seal:P.lilac, glow:P.pale },
  { k:'flawless', c:'#d8b13c', seal:P.glow,  glow:P.glow }
];

/* A · CHAINED CRATE — a banded chest with a wax seal and a chain. Bands = tier. */
function crateChained(t, i) {
  const T = TIERS[i];
  let s = '';
  s += r(4,10,24,18,P.ink);                                  // body shadow
  s += r(5,11,22,16,T.c);                                    // body
  s += r(5,11,22,2,P.parch);                                 // lid highlight
  s += r(5,24,22,3,P.slate);                                 // base shade
  const bands = [1,2,2,3][i];
  const pos = bands === 1 ? [15] : bands === 2 ? [11,21] : [9,15,23];
  for (const x of pos) { s += r(x-1,11,3,16,P.ash); s += r(x,11,1,16,P.bone); }
  s += r(4,15,24,3,P.ash); s += r(4,16,24,1,P.steel);        // horizontal strap
  s += r(14,14,5,5,T.seal); s += r(15,15,3,3,T.glow);        // wax seal
  for (let k=0;k<=i;k++) s += r(7+k*3,26,2,2,T.glow);        // tier pips along the base
  return s;
}

/* B · RELIQUARY — a stone box with a cut gem in the lid. Cracks spread with tier. */
function crateReliquary(t, i) {
  const T = TIERS[i];
  let s = '';
  s += poly('7,12 25,12 27,16 27,27 5,27 5,16', P.ash);
  s += poly('7,13 25,13 26,16 26,25 6,25 6,16', T.c);
  s += r(5,25,22,3,P.slate);
  s += poly('11,13 21,13 23,16 9,16', P.bone);               // lid face
  s += r(9,16,14,2,P.steel);
  s += poly('15,7 19,11 15,15 11,11', T.seal);               // gem
  s += poly('15,8 18,11 15,14 12,11', T.glow);
  const cracks = [ [], ['16,18 16,22'], ['15,18 15,22','20,19 18,22'], ['14,18 14,23','19,18 17,21','11,20 13,22'] ][i];
  for (const c of cracks) {
    const [a,b] = c.split(' '); const [x1,y1] = a.split(',').map(Number); const [x2,y2] = b.split(',').map(Number);
    s += r(x1,y1,1,y2-y1+1,P.ink);
  }
  return s;
}

/* C · SILK-WRAPPED — a parcel bound in thread with a hanging tag. Knots = tier. */
function crateSilkWrap(t, i) {
  const T = TIERS[i];
  let s = '';
  s += r(5,11,22,17,P.ink);
  s += r(6,12,20,15,T.c);
  s += r(6,12,20,2,P.parch);
  s += r(6,25,20,2,P.slate);
  s += r(14,12,4,15,P.parch);                                // vertical silk band
  s += r(6,17,20,3,P.parch);                                 // horizontal silk band
  s += r(15,12,2,15,'#fffaf0'); s += r(6,18,20,1,'#fffaf0'); // highlights
  s += poly('15,15 18,18 15,21 12,18', T.seal);              // wax knot
  s += r(23,20,3,2,P.bone);                                  // tag
  s += r(24,22,2,5,P.brass);
  for (let k=0;k<=i;k++) s += r(8+k*3,24,2,2,T.glow);
  return s;
}

/* -------------------------------------------------------------------- coin */
const COIN = {
  /*  SOVEREIGN — a struck disc: dark rim, gold face, a bar-stamp and one highlight.
      The rim is the whole trick: without it a coin has no thickness at this size. */
  sovereign: () => [
    disc(16,16,12, P.ink),
    disc(16,16,11.6, P.brass),
    disc(16,15.4,10, P.gold),
    disc(15,14.6,8.4, '#f6d06a'),
    /* the stamp: a shallow cross of bars, the way a mint marks a coin */
    r(14,9,4,14,P.brass), r(9,14,14,4,P.brass),
    r(15,10,2,12,'#e0b13f'), r(10,15,12,2,'#e0b13f'),
    /* one cold highlight, top left — reads as a bevelled edge under any lighting */
    r(9,9,4,2,P.glow), r(8,11,2,3,P.glow), r(10,8,2,2,P.white),
    /* the rim's underside catches shade */
    r(11,24,10,2,'#a8842f')
  ].join(''),

  /*  STACK — three coins side on, each a disc with a visible edge. The overlap is what
      says "pile of money" rather than "one token". */
  stack: () => [
    /*  A PILE, NOT A BAR CHART. Each coin is 4px tall, one pixel narrower than the one under
        it, and the gaps between them are shadow — that stack of thin bright edges is what
        reads as money at 24px. */
    r(6,27,20,1,P.ink),  r(6,23,20,1,P.ink),  r(7,19,18,1,P.ink),  r(8,15,16,1,P.ink),
    slab(6,28,20,'#8a6d26','#6d5418','#3f3110'),
    slab(6,24,20,'#a8842f','#8a6d26','#4d3c12'),
    slab(7,20,18,'#d8ac48',P.brass,'#6d5418'),
    slab(8,16,16,'#e8c66a',P.gold,'#8a6d26'),
    slab(9,12,14,'#ffe9a8','#d8ac48','#7a5d1c'),
    /* a struck face on the top coin — one bar and a rim, nothing more */
    r(15,13,2,4,'#8a6d26'), r(11,13,1,4,'#8a6d26'), r(16,12,4,1,P.white)
  ].join(''),

  /*  MOTH-MARK — the house sigil stamped into a disc. The most lore, the least legible
      at 24px, which is why it is the third option rather than the first. */
  moth: () => [
    disc(16,16,12, P.ink),
    disc(16,16,11.6, '#8a6d26'),
    disc(16,15.6,10, P.gold),
    disc(15,15,8.6,'#d8ac48'),
    poly('16,8 22,16 16,24 10,16', P.brass),
    poly('16,10 20,16 16,22 12,16', '#7a5d1c'),
    r(15,11,2,10,'#e8c66a'),
    r(10,14,12,2,'#e8c66a'),
    r(8,9,3,2,P.glow), r(9,8,2,2,P.white)
  ].join('')
};

/* ------------------------------------------------------------------ thread */
const THREAD = {
  spool: () => [
    r(10,6,12,3,P.bone), r(10,23,12,3,P.bone),
    r(11,9,10,14,P.ink), r(11,9,10,14,P.verd),
    r(12,10,8,2,P.teal), r(12,13,8,2,P.teal), r(12,16,8,2,P.teal), r(12,19,8,2,P.teal),
    r(13,10,1,2,P.mint), r(13,13,1,2,P.mint), r(13,16,1,2,P.mint), r(13,19,1,2,P.mint),
    r(19,12,3,1,P.mint), r(21,13,1,3,P.mint)
  ].join(''),
  skein: () => [
    /*  A HANK: three loops gathered and tied. Fibre, not a vessel. */
    r(9,6,14,21,P.ink),
    r(10,7,4,19,P.verd), r(15,6,4,20,P.teal), r(20,7,3,19,P.verd),
    r(10,7,1,19,P.mint), r(16,6,1,20,P.mint), r(21,7,1,19,P.mint),
    r(11,9,3,2,P.mint), r(17,12,3,2,P.mint), r(12,17,3,2,P.mint),
    r(8,14,17,4,'#2a2010'), r(9,15,15,2,P.brass), r(9,14,15,1,P.glow),
    r(12,22,2,5,P.teal), r(18,22,2,4,P.verd)
  ].join(''),

  needle: () => [
    /*  A NEEDLE, UPRIGHT, THREAD THROUGH THE EYE. The shaft is 3px wide because anything
        thinner disappears when the card draws it at 24px. */
    r(13,3,6,22,P.ink),
    r(14,3,4,22,P.steel), r(15,4,2,20,P.pale), r(17,5,1,18,P.moth),
    poly('13,25 19,25 16,30', P.steel),
    r(15,9,4,3,P.ink),                                   // the eye
    r(18,10,3,2,P.mint), r(21,12,2,4,P.teal), r(19,16,4,2,P.teal),
    r(16,18,5,2,P.verd), r(13,19,4,2,P.mint), r(11,21,3,3,P.teal),
    r(10,24,3,4,P.verd)
  ].join('')
};

/* --------------------------------------------------------------- materials */
const MATS = {
  leaves: () => [
    /*  THREE GATHERED LEAVES — wider than the first pass, with a bright vein each, because at
        24px three thin leaves read as three blobs. */
    poly('10,27 4,20 6,12 12,11 13,20', '#3d2410'),
    poly('10,26 5,20 7,13 11,12 12,20', P.rust),
    r(9,14,2,10,'#f0916090'),
    r(9,14,1,10,'#ffb489'),
    poly('24,27 29,19 26,11 20,12 20,20', '#3d2410'),
    poly('23,26 28,19 25,12 21,13 21,20', P.brass),
    r(23,14,1,10,P.glow),
    poly('17,25 11,18 13,9 21,9 22,18', '#0e2f27'),
    poly('17,24 12,18 14,10 20,10 21,18', P.verd),
    r(16,11,1,11,P.mint),
    r(5,28,23,3,'#151b23')
  ].join(''),

  shards: () => [
    r(5,24,22,3,P.slate),
    poly('8,24 12,14 16,24', P.ash), poly('9,24 12,16 15,24', P.steel),
    poly('14,24 19,9 24,24', P.ash), poly('15,24 19,11 23,24', P.moth),
    poly('5,24 8,17 11,24', P.deep), poly('6,24 8,19 10,24', P.ash),
    r(19,12,1,3,P.pale), r(12,17,1,2,P.pale)
  ].join(''),
  scrolls: () => [
    r(6,21,20,5,P.ink), r(7,20,18,5,P.bone), r(8,21,16,3,P.parch), r(9,22,14,1,P.bone),
    r(8,15,16,5,P.ink), r(9,14,14,5,P.bone), r(10,15,12,3,P.parch), r(11,16,10,1,P.bone),
    r(10,9,12,5,P.ink), r(11,8,10,5,P.bone), r(12,9,8,3,P.parch), r(13,10,6,1,P.bone),
    r(7,20,2,5,P.brass), r(9,14,2,5,P.brass), r(11,8,2,5,P.brass)
  ].join('')
};

/* -------------------------------------------------------------------- door */
const DOOR = {
  arch: () => [
    r(6,10,20,18,P.ink), r(7,10,18,18,P.slate),
    poly('7,10 25,10 22,6 10,6', P.ash),
    r(10,12,12,16,P.ink), r(10,12,12,16,'#2a1c12'),
    r(9,11,14,2,P.brass), r(9,28,14,1,P.ash),
    r(14,18,4,10,P.brass), r(15,19,2,8,P.gold),
    r(8,26,16,2,P.slate), r(11,28,10,2,P.deep)
  ].join(''),
  signpost: () => [
    r(15,8,2,20,P.ink), r(16,8,1,20,P.bone),
    r(6,10,17,6,P.ink), r(7,10,15,5,P.verd), r(8,11,13,3,P.teal),
    r(9,12,11,1,P.mint),
    r(18,18,8,5,P.ink), r(18,18,7,4,P.brass), r(19,19,5,2,P.gold),
    r(13,26,6,4,P.ash), r(14,27,4,2,P.steel)
  ].join(''),
  lantern: () => [
    r(15,4,2,7,P.ash), r(13,4,6,2,P.steel),
    r(9,11,14,2,P.brass), r(10,13,12,12,'#3a2a12'), r(8,13,2,12,P.brass), r(22,13,2,12,P.brass),
    r(11,14,10,9,P.gold), r(12,15,8,7,P.glow), r(15,16,2,5,P.white),
    r(9,25,14,2,P.brass), r(11,27,10,2,P.deep)
  ].join('')
};

/* ----------------------------------------------------------------- salvage */
const SALV = {
  hammer: () => [
    /*  A SMITH'S HAMMER. Narrow head, long haft, wrapped grip — the first version was a broom. */
    r(7,5,15,8,P.ink),
    r(8,6,13,6,P.steel), r(9,6,11,4,P.moth), r(10,7,9,2,P.pale),
    r(20,7,4,4,P.ash), r(21,8,2,2,P.steel),            // peen
    r(8,11,13,2,'#4e5865'),
    r(13,13,4,14,P.ink), r(14,13,2,14,P.brass), r(15,14,1,12,P.gold),
    r(12,17,6,2,P.ash), r(12,22,6,2,P.ash),
    r(12,27,6,3,P.ink), r(13,27,4,2,'#5a3f1a')
  ].join(''),
  blade: () => [
    /*  A SWORD, BROKEN TWO THIRDS UP. The jagged break is the point of the icon. */
    poly('12,4 20,4 18,17 14,17', P.ink),
    poly('13,5 19,5 17,16 15,16', P.moth),
    r(15,5,2,11,P.pale),
    poly('14,17 18,17 19,14 16,19', '#3a4250'),         // the break
    r(15,17,2,2,'#8f9bab'),
    r(9,18,14,3,P.brass), r(10,19,12,1,P.gold),         // crossguard
    r(14,21,4,6,'#3a2a18'), r(15,21,2,6,P.brass),       // grip
    r(12,27,8,2,P.ash), r(13,28,6,2,P.ink)              // pommel
  ].join(''),
  crucible: () => [
    poly('7,12 25,12 21,26 11,26', P.ink), poly('8,13 24,13 20,25 12,25', P.ash),
    poly('10,14 22,14 19,24 13,24', P.rust),
    r(13,16,6,3,P.crim), r(15,15,2,5,P.gold), r(14,20,4,2,P.glow),
    r(6,26,20,2,P.deep), r(13,6,6,2,P.brass), r(14,8,4,2,P.glow)
  ].join('')
};

/* ------------------------------------------------------------------- empty */
const EMPTY = {
  ring: () => [
    /*  AN OPEN FRAME. Bone, not ash: on the dark card an ash ring was a smudge at 24px. */
    r(7,7,18,3,P.ash), r(7,22,18,3,P.ash), r(7,7,3,18,P.ash), r(22,7,3,18,P.ash),
    r(8,8,16,2,P.bone), r(8,22,16,2,P.steel), r(8,8,2,16,P.bone), r(22,8,2,16,P.steel),
    r(9,9,1,14,P.parch), r(9,9,14,1,P.parch),
    r(11,11,10,1,P.slate), r(11,20,10,1,P.slate)
  ].join(''),
  void: () => [ r(9,9,14,14,P.ink), r(10,10,12,2,P.slate), r(10,20,12,2,P.slate),
                r(10,10,2,12,P.slate), r(20,10,2,12,P.slate) ].join(''),
  moth: () => [
    /*  THE HOUSE SIGIL, DIMMED BUT NOT INVISIBLE. Wings spread, body, two antennae. */
    poly('16,17 8,9 5,17 12,21', '#2a3341'), poly('16,17 24,9 27,17 20,21', '#2a3341'),
    poly('16,17 9,11 7,17 13,20', P.ash), poly('16,17 23,11 25,17 19,20', P.ash),
    r(15,12,2,12,P.steel), r(14,10,4,3,P.ash),
    r(13,7,1,4,P.steel), r(18,7,1,4,P.steel),
    r(15,24,2,3,P.ash)
  ].join('')
};

/* ------------------------------------------------------- the guide's six */
/*  Her board reuses nothing of his except the coins, which point at him on purpose.
    Same rules: symmetric, chunky, the field is the object's own colour. */
const GUIDE = {
  /*  WAYPOST — two boards at the same height, because one-sided signs lie on the side
      faces. Verdigris boards, mint letter-lines, brass cap. */
  waypost: () => [
    r(13,7,6,22,P.ink),
    r(14,7,4,21,'#5a3f1a'), r(14,7,1,21,'#7a5a2a'),
    r(4,10,11,5,P.ink), r(5,11,9,3,P.verd), r(6,12,7,1,P.mint),
    r(17,10,11,5,P.ink), r(18,11,9,3,P.verd), r(19,12,7,1,P.mint),
    r(14,4,4,3,P.brass), r(14,4,4,1,P.gold),
    r(11,28,10,3,P.ash)
  ].join(''),

  /*  CROSS — the arrow comes down. A bone X on an ash bed, bolted in the middle. */
  cross: () => {
    /*  The bone runs the FULL height of the ash bed: a shorter face left a 1px gap every
        step and the X read as scattered dots. Solid bone, ash edges, bolted middle. */
    let s = '';
    for (let i = 0; i < 6; i++) {
      const x = 6 + i * 3, y = 6 + i * 3;
      s += r(x, y, 5, 4, P.ash) + r(32 - x - 5, y, 5, 4, P.ash);
      s += r(x + 1, y, 3, 4, P.bone) + r(32 - x - 4, y, 3, 4, P.bone);
    }
    s += poly('16,12 20,16 16,20 12,16', P.parch);
    return s;
  },

  /*  DIE — crates are a chance, so the crates answer wears one. Five pips, oxblood. */
  die: () => [
    r(7,7,18,18,P.ink),
    r(8,8,16,15,P.bone), r(8,8,16,1,P.white), r(8,21,16,2,P.steel),
    r(10,10,3,3,P.ox), r(19,10,3,3,P.ox), r(10,17,3,3,P.ox), r(19,17,3,3,P.ox),
    r(14,13,4,4,P.ox)
  ].join(''),

  /*  STEPS — where to start: a climb with a light on top. Symmetric tiers, brass crown. */
  steps: () => [
    r(4,28,24,3,P.deep),
    r(5,24,22,4,P.ash), r(6,24,20,1,P.steel),
    r(9,19,14,5,P.ash), r(10,19,12,1,P.steel),
    r(13,14,6,5,P.brass), r(13,14,6,1,P.gold),
    r(15,8,2,6,P.glow), r(14,6,4,2,P.white)
  ].join('')
};

const ROLES = [
  { id:'crates', name:'THE FOUR CRATES', note:'One set, four tiers. The tier is a COUNT, not just a hue — bands, cracks or knots.',
    opts:[
      { id:'chained',   name:'Chained',   desc:'Banded chest, wax seal. 1/2/3 bands by tier.', draw:(i)=>crateChained(TIERS[i],i) },
      { id:'reliquary', name:'Reliquary', desc:'Stone box, cut gem in the lid, cracks spread by tier.', draw:(i)=>crateReliquary(TIERS[i],i) },
      { id:'silkwrap',  name:'Silk-wrapped', desc:'Parcel bound in thread, tag hanging. Knots by tier.', draw:(i)=>crateSilkWrap(TIERS[i],i) }
    ]},
  { id:'coin', name:'COIN', note:'Reads as money at 24px. The gold is the only saturated thing on the board.',
    opts:[
      { id:'sovereign', name:'Sovereign', desc:'A struck face — bars, not a portrait.', draw:()=>COIN.sovereign() },
      { id:'stack',     name:'Stack',     desc:'Three coins, side on. Reads as a pile, not a token.', draw:()=>COIN.stack() },
      { id:'moth',      name:'Moth-mark', desc:'The moth sigil in a struck ring.', draw:()=>COIN.moth() }
    ]},
  { id:'thread', name:'THREAD', note:'The crate loot and the salvage yield. It has to look wound.',
    opts:[
      { id:'spool', name:'Spool', desc:'Wound on a bobbin. The clearest read.', draw:()=>THREAD.spool() },
      { id:'skein', name:'Skein', desc:'Loose hank, soft silhouette.', draw:()=>THREAD.skein() },
      { id:'needle', name:'Needle', desc:'A needle with the thread still through its eye.', draw:()=>THREAD.needle() }
    ]},
  { id:'mats', name:'MATERIALS', note:'What the sell counter buys. Three registers: grown, broken, written.',
    opts:[
      { id:'leaves',  name:'Gathered',  desc:'Rust leaf, brass leaf, green leaf.', draw:()=>MATS.leaves() },
      { id:'shards',  name:'Shards',    desc:'Broken stone and moth-pale glass.', draw:()=>MATS.shards() },
      { id:'scrolls', name:'Written',   desc:'Bound receipts and ledgers.', draw:()=>MATS.scrolls() }
    ]},
  { id:'door', name:'THE CHOOSER', note:'The card that means "three counters".',
    opts:[
      { id:'arch',     name:'Gate',     desc:'An arch with a lit threshold.', draw:()=>DOOR.arch() },
      { id:'signpost', name:'Signpost', desc:'A sign for each road.', draw:()=>DOOR.signpost() },
      { id:'lantern',  name:'Lantern',  desc:'A lamp on a post — "come this way".', draw:()=>DOOR.lantern() }
    ]},
  { id:'salv', name:'SALVAGE', note:'What the salvage counter is for: taking things apart.',
    opts:[
      { id:'hammer',   name:'Hammer',   desc:'The smith\'s answer.', draw:()=>SALV.hammer() },
      { id:'blade',    name:'Broken blade', desc:'A snapped sword, still held.', draw:()=>SALV.blade() },
      { id:'crucible', name:'Crucible', desc:'Heat and a pour. The most lore.', draw:()=>SALV.crucible() }
    ]},
  { id:'empty', name:'EMPTY', note:'Shown when a counter has nothing on it. Should feel like a held breath.',
    opts:[
      { id:'ring', name:'Ring',  desc:'An open frame — nothing inside.', draw:()=>EMPTY.ring() },
      { id:'void', name:'Void',  desc:'A dark plate with a lit edge.', draw:()=>EMPTY.void() },
      { id:'moth', name:'Moth',  desc:'The house sigil, dimmed.', draw:()=>EMPTY.moth() }
    ]},
  { id:'way', name:'A MARKED WAY', note:'Travel. Two boards because one-sided signs lie on the side faces.',
    opts:[
      { id:'waypost', name:'Waypost', desc:'Verdigris boards, brass cap.', draw:()=>GUIDE.waypost() }
    ]},
  { id:'clear', name:'CLEAR', note:'The arrow comes down. Must read at 24px as "no".',
    opts:[
      { id:'cross', name:'Cross', desc:'A bone X, bolted.', draw:()=>GUIDE.cross() }
    ]},
  { id:'qthread', name:'WHAT IS THREAD', note:'The unpicked spool — wound thread, drawn once and never used until now.',
    opts:[
      { id:'spool', name:'Spool', desc:'Wound on a bobbin. The clearest read.', draw:()=>THREAD.spool() }
    ]},
  { id:'qcrates', name:'WHAT ARE CRATES', note:'Crates are a chance. The answer wears one.',
    opts:[
      { id:'die', name:'Die', desc:'Five pips, oxblood.', draw:()=>GUIDE.die() }
    ]},
  { id:'qstart', name:'WHERE DO I START', note:'A climb with a light on top.',
    opts:[
      { id:'steps', name:'Steps', desc:'Symmetric tiers, brass crown.', draw:()=>GUIDE.steps() }
    ]}
];

if (typeof module !== 'undefined') module.exports = { P, ROLES, TIERS };
