/* Wizaree — static game data. No logic lives here. */
const W = window.W = {};

W.STATS = ['str', 'iq', 'pie', 'vit', 'agi', 'luk'];
W.STAT_NAMES = { str: 'Strength', iq: 'Wit', pie: 'Piety', vit: 'Vitality', agi: 'Agility', luk: 'Luck' };

W.RACES = {
  human:  { name: 'Human',  base: { str: 8, iq: 8, pie: 6, vit: 8, agi: 8, luk: 9 } },
  elf:    { name: 'Elf',    base: { str: 7, iq: 10, pie: 10, vit: 6, agi: 9, luk: 6 } },
  dwarf:  { name: 'Dwarf',  base: { str: 10, iq: 7, pie: 10, vit: 10, agi: 5, luk: 6 } },
  gnome:  { name: 'Gnome',  base: { str: 7, iq: 7, pie: 10, vit: 8, agi: 10, luk: 7 } },
  hobbit: { name: 'Hobbit', base: { str: 5, iq: 7, pie: 7, vit: 6, agi: 10, luk: 14 } }
};

/* hit: to-hit gained per level. lag: levels before a hybrid begins to cast. */
W.CLASSES = {
  F: { name: 'Fighter',    hd: 10, hit: 1,    school: null, lag: 0, primes: ['str', 'vit'], blurb: 'Steel and stubbornness. Strikes more often as the levels come.' },
  L: { name: 'Templar',    hd: 8,  hit: 1,    school: 'P',  lag: 3, primes: ['str', 'pie'], blurb: 'A sworn blade who, in time, learns the priestly offices.' },
  S: { name: 'Spellblade', hd: 8,  hit: 1,    school: 'M',  lag: 3, primes: ['str', 'iq'],  blurb: 'A duellist who, in time, learns the mage\u2019s words.' },
  T: { name: 'Thief',      hd: 6,  hit: 0.67, school: null, lag: 0, primes: ['agi', 'luk'], blurb: 'Opens what is shut, and finds the needle before it finds you.' },
  P: { name: 'Priest',     hd: 8,  hit: 0.67, school: 'P',  lag: 0, primes: ['pie', 'vit'], blurb: 'Mends, wards, and rebukes the restless dead.' },
  M: { name: 'Mage',       hd: 4,  hit: 0.34, school: 'M',  lag: 0, primes: ['iq', 'agi'],  blurb: 'Frail, and the most dangerous thing in the room.' }
};

W.DEFAULT_PARTY = [
  { name: 'Brannoc', race: 'human',  cls: 'F' },
  { name: 'Hesper',  race: 'dwarf',  cls: 'L' },
  { name: 'Corvin',  race: 'elf',    cls: 'S' },
  { name: 'Wick',    race: 'hobbit', cls: 'T' },
  { name: 'Maud',    race: 'gnome',  cls: 'P' },
  { name: 'Ysolt',   race: 'elf',    cls: 'M' }
];

/* use: combat | camp | both.  tgt: foe | group | all | ally | party | none */
W.SPELLS = {
  embra:     { name: 'EMBRA',     gloss: 'Ember',            school: 'M', lv: 1, use: 'combat', tgt: 'foe',   fx: 'dmg', dmg: [1, 8, 1], elem: 'fire', desc: 'A thrown coal. Burns one foe.' },
  somna:     { name: 'SOMNA',     gloss: 'Slumber',          school: 'M', lv: 1, use: 'combat', tgt: 'group', fx: 'sleep', desc: 'Lulls a group of foes to sleep.' },
  lumen:     { name: 'LUMEN',     gloss: 'Lantern',          school: 'M', lv: 1, use: 'both',   tgt: 'none',  fx: 'light', desc: 'A steady light. Shows hidden doors nearby.' },
  gelu:      { name: 'GELU',      gloss: 'Rime',             school: 'M', lv: 2, use: 'combat', tgt: 'group', fx: 'dmg', dmg: [2, 6, 0], elem: 'cold', desc: 'Killing frost upon a group.' },
  aegis:     { name: 'AEGIS',     gloss: 'Ward',             school: 'M', lv: 2, use: 'combat', tgt: 'party', fx: 'ac', amt: 2, desc: 'Turns blows from the whole company.' },
  embravast: { name: 'EMBRAVAST', gloss: 'Conflagration',    school: 'M', lv: 3, use: 'combat', tgt: 'group', fx: 'dmg', dmg: [4, 6, 2], elem: 'fire', desc: 'A group of foes is wreathed in fire.' },
  carta:     { name: 'CARTA',     gloss: 'Cartography',      school: 'M', lv: 3, use: 'camp',   tgt: 'none',  fx: 'map', desc: 'Draws the whole floor upon the map.' },
  tempesta:  { name: 'TEMPESTA',  gloss: 'Tempest',          school: 'M', lv: 4, use: 'combat', tgt: 'all',   fx: 'dmg', dmg: [5, 6, 3], elem: 'storm', desc: 'Lightning for every foe.' },
  nihil:     { name: 'NIHIL',     gloss: 'Unmaking',         school: 'M', lv: 4, use: 'combat', tgt: 'foe',   fx: 'kill', dmg: [7, 8, 0], desc: 'Unmakes one foe, or ruins it trying.' },
  reditus:   { name: 'REDITUS',   gloss: 'Return',           school: 'M', lv: 4, use: 'both',   tgt: 'none',  fx: 'recall', desc: 'Carries the company home to Hollowmere.' },

  sana:      { name: 'SANA',      gloss: 'Mend',             school: 'P', lv: 1, use: 'both',   tgt: 'ally',  fx: 'heal', dmg: [1, 8, 3], desc: 'Closes a wound.' },
  bene:      { name: 'BENE',      gloss: 'Benediction',      school: 'P', lv: 1, use: 'combat', tgt: 'party', fx: 'hit', amt: 2, desc: 'The company strikes truer.' },
  pura:      { name: 'PURA',      gloss: 'Purge',            school: 'P', lv: 2, use: 'both',   tgt: 'ally',  fx: 'cure', desc: 'Drives out venom, stupor and sleep.' },
  exora:     { name: 'EXORA',     gloss: 'Rebuke',           school: 'P', lv: 2, use: 'combat', tgt: 'group', fx: 'dmg', dmg: [3, 6, 2], elem: 'holy', only: ['undead', 'spirit'], desc: 'Scours a group of the dead or the spectral.' },
  memoria:   { name: 'MEMORIA',   gloss: 'Remembrance',      school: 'P', lv: 2, use: 'both',   tgt: 'none',  fx: 'ward', amt: 3, desc: 'Steels the mind against three tolls of the Bell.' },
  sanamagna: { name: 'SANAMAGNA', gloss: 'Greater Mending',  school: 'P', lv: 3, use: 'both',   tgt: 'ally',  fx: 'heal', dmg: [4, 8, 6], desc: 'Knits flesh and bone.' },
  murus:     { name: 'MURUS',     gloss: 'Bulwark',          school: 'P', lv: 3, use: 'combat', tgt: 'party', fx: 'ac', amt: 4, desc: 'A wall of faith about the company.' },
  ira:       { name: 'IRA',       gloss: 'Wrath',            school: 'P', lv: 3, use: 'combat', tgt: 'foe',   fx: 'dmg', dmg: [5, 6, 4], elem: 'holy', desc: 'A hammer of light upon one foe.' },
  anima:     { name: 'ANIMA',     gloss: 'Breath',           school: 'P', lv: 4, use: 'both',   tgt: 'ally',  fx: 'revive', desc: 'Calls the fallen back.' },
  sanavast:  { name: 'SANAVAST',  gloss: 'Communion',        school: 'P', lv: 4, use: 'both',   tgt: 'party', fx: 'healall', dmg: [3, 8, 4], desc: 'Mends the whole company.' }
};

/* cls: letters of classes allowed. ac: armour bonus (subtracted). */
W.ITEMS = {
  // weapons
  dagger:     { name: 'Dagger',            type: 'weapon', dmg: [1, 4, 0], cls: 'FLSTPM', price: 15, verb: 'stabs at' },
  staff:      { name: 'Ash Staff',         type: 'weapon', dmg: [1, 4, 1], cls: 'FLSTPM', price: 12, verb: 'swings at' },
  sling:      { name: 'Sling',             type: 'weapon', dmg: [1, 4, 0], cls: 'FLSTPM', price: 20, ranged: true, verb: 'slings a stone at' },
  shortsword: { name: 'Short Sword',       type: 'weapon', dmg: [1, 6, 0], cls: 'FLST', price: 35, verb: 'slashes at' },
  mace:       { name: 'Mace',              type: 'weapon', dmg: [1, 6, 1], cls: 'FLP', price: 45, verb: 'bludgeons' },
  longsword:  { name: 'Long Sword',        type: 'weapon', dmg: [1, 8, 1], cls: 'FLS', price: 90, verb: 'slashes at' },
  shortbow:   { name: 'Short Bow',         type: 'weapon', dmg: [1, 6, 1], cls: 'FST', price: 75, ranged: true, verb: 'looses an arrow at' },
  wand:       { name: 'Cinder Wand',       type: 'weapon', dmg: [1, 6, 1], cls: 'MS', price: 260, ranged: true, verb: 'flicks a cinder at' },
  flail:      { name: 'Flail',             type: 'weapon', dmg: [1, 8, 2], cls: 'FLP', price: 150, verb: 'flails at' },
  battleaxe:  { name: 'Battle Axe',        type: 'weapon', dmg: [2, 6, 0], cls: 'F', price: 220, verb: 'hews at' },
  keensword:  { name: 'Keen Long Sword',   type: 'weapon', dmg: [1, 8, 3], hit: 1, cls: 'FLS', price: 700, verb: 'slashes at' },
  aspergil:   { name: 'Ansel\u2019s Aspergil', type: 'weapon', dmg: [1, 8, 3], hit: 1, cls: 'FLP', price: 600, bane: ['undead', 'spirit'], verb: 'smites', note: 'Double harm to the dead.' },
  rapier:     { name: 'Drowned Rapier',    type: 'weapon', dmg: [1, 8, 4], hit: 2, cls: 'FST', price: 1100, verb: 'lunges at' },
  hush:       { name: 'Hush',              type: 'weapon', dmg: [1, 6, 5], hit: 3, cls: 'TM', price: 1600, crit: 20, verb: 'slips a blade into', note: 'A knife that makes no sound. Strikes true.' },
  echobow:    { name: 'Echo Bow',          type: 'weapon', dmg: [2, 5, 4], hit: 2, cls: 'FST', price: 2200, ranged: true, verb: 'looses twice-heard arrows at' },
  hammer:     { name: 'Founder\u2019s Hammer', type: 'weapon', dmg: [2, 8, 4], hit: 1, cls: 'FL', price: 3000, verb: 'hammers' },
  bellblade:  { name: 'Bell-metal Blade',  type: 'weapon', dmg: [2, 8, 6], hit: 3, cls: 'FLS', price: 5000, verb: 'cleaves at', note: 'It hums when swung.' },
  crozier:    { name: 'Abbot\u2019s Crozier', type: 'weapon', dmg: [1, 6, 3], hit: 1, cls: 'PML', price: 4000, power: 4, verb: 'strikes at', note: 'Spells cast by its bearer bite deeper and mend more.' },
  // armour
  robes:      { name: 'Robes',             type: 'armor', ac: 1, cls: 'FLSTPM', price: 15 },
  leather:    { name: 'Leather Jack',      type: 'armor', ac: 2, cls: 'FLSTP', price: 50 },
  tallowed:   { name: 'Tallowed Leathers', type: 'armor', ac: 3, cls: 'FLSTP', price: 320 },
  chain:      { name: 'Chain Hauberk',     type: 'armor', ac: 4, cls: 'FLSP', price: 170 },
  plate:      { name: 'Plate Harness',     type: 'armor', ac: 6, cls: 'FL', price: 520 },
  verdigris:  { name: 'Verdigris Mail',    type: 'armor', ac: 5, cls: 'FLSP', price: 1400 },
  shroud:     { name: 'Sexton\u2019s Shroud', type: 'armor', ac: 4, cls: 'FLSTPM', price: 3000, note: 'Light as breath.' },
  fplate:     { name: 'Founder\u2019s Plate', type: 'armor', ac: 8, cls: 'FL', price: 4000 },
  // shields, helms
  buckler:    { name: 'Buckler',           type: 'shield', ac: 1, cls: 'FLSTP', price: 30 },
  kite:       { name: 'Kite Shield',       type: 'shield', ac: 2, cls: 'FLP', price: 120 },
  hward:      { name: 'Hollow Ward',       type: 'shield', ac: 3, cls: 'FLP', price: 1800 },
  cap:        { name: 'Leather Cap',       type: 'helm', ac: 1, cls: 'FLSTPM', price: 25 },
  helm:       { name: 'Iron Helm',         type: 'helm', ac: 2, cls: 'FLSP', price: 95 },
  cowl:       { name: 'Cowl of Quiet',     type: 'helm', ac: 1, cls: 'FLSTPM', price: 900, quiet: true, note: 'Its wearer cannot be made to forget.' },
  // trinkets
  ring:       { name: 'Ring of Warding',   type: 'trinket', ac: 1, cls: 'FLSTPM', price: 280 },
  knuckle:    { name: 'Ratcatcher\u2019s Knucklebone', type: 'trinket', cls: 'FLSTPM', price: 200, luk: 3, note: 'Lucky. He swore by it.' },
  rosary:     { name: 'Rosary of Names',   type: 'trinket', cls: 'FLSTPM', price: 1500, power: 3, note: 'Each bead a name. Spells are stronger for it.' },
  signet:     { name: 'Founder\u2019s Signet', type: 'trinket', cls: 'FLSTPM', price: 2000, str: 2, ac: 1, note: 'Heavy bronze. The arm that wears it hits harder.' },
  // consumables
  draught:    { name: 'Healing Draught',   type: 'use', price: 30, fx: 'heal', dmg: [2, 8, 4], tgt: 'ally', note: 'Mends wounds.' },
  greater:    { name: 'Greater Draught',   type: 'use', price: 140, fx: 'heal', dmg: [6, 8, 8], tgt: 'ally', note: 'Mends grave wounds.' },
  antivenin:  { name: 'Antivenin',         type: 'use', price: 25, fx: 'cure', tgt: 'ally', note: 'Cures poison and stupor.' },
  torch:      { name: 'Pitch Torch',       type: 'use', price: 8, fx: 'light', amt: 140, tgt: 'none', note: 'Good light for a while.' },
  beeswax:    { name: 'Beeswax Plugs',     type: 'use', price: 70, fx: 'ward', amt: 3, tgt: 'none', note: 'Stops the ears against three tolls.' },
  thread:     { name: 'Thread of Return',  type: 'use', price: 120, fx: 'recall', tgt: 'none', note: 'Follow it home to Hollowmere.' },
  firescroll: { name: 'Scroll of Conflagration', type: 'use', price: 160, fx: 'spell', spell: 'embravast', tgt: 'group', combat: true, note: 'Burns a group of foes.' },
  holywater:  { name: 'Blessed Water',     type: 'use', price: 60, fx: 'spell', spell: 'exora', tgt: 'group', combat: true, note: 'Scours a group of the dead.' },
  sacrament:  { name: 'Sacrament of Breath', type: 'use', price: 650, fx: 'revive', tgt: 'ally', note: 'Calls the fallen back.' },
  // quest
  cellarkey:  { name: 'Cellarer\u2019s Key', type: 'quest', note: 'Black iron, greasy with tallow.' },
  roll:       { name: 'The Roll of the Dead', type: 'quest', note: 'Four hundred and eleven names, in a careful hand.' },
  founderkey: { name: 'Founder\u2019s Key',  type: 'quest', note: 'Cast in bell-metal. Warm, still.' },
  confession: { name: 'The Abbot\u2019s Confession', type: 'quest', note: 'A single page, much folded.' }
};

/* Shop stock: [item, earliest story stage] */
W.STOCK = [
  ['dagger', 0], ['staff', 0], ['sling', 0], ['shortsword', 0], ['mace', 0], ['longsword', 0], ['shortbow', 0],
  ['flail', 1], ['battleaxe', 1], ['wand', 1], ['keensword', 2],
  ['robes', 0], ['leather', 0], ['chain', 0], ['plate', 1], ['tallowed', 2],
  ['buckler', 0], ['kite', 0], ['cap', 0], ['helm', 0], ['ring', 2],
  ['draught', 0], ['antivenin', 0], ['torch', 0], ['thread', 1], ['holywater', 1],
  ['greater', 2], ['beeswax', 2], ['firescroll', 3], ['sacrament', 3]
];

/* atk: list of damage dice, one entry per swing. cast: special actions. */
W.MONSTERS = {
  // I — the Cellarage
  rat:      { n: 'Gnawing Rat', pl: 'Gnawing Rats', spr: 'rat', pal: { a: '#6e5a4a', b: '#3d3028', c: '#9a8470' }, lv: 1, hp: [1, 6, 1], ac: 8, atk: [[1, 4, 0]], xp: 24, gold: [0, 3], type: 'beast', verb: 'bites' },
  bat:      { n: 'Cellar Bat', pl: 'Cellar Bats', spr: 'bat', pal: { a: '#4a3c44', b: '#261f24', c: '#7a6470' }, lv: 1, hp: [1, 4, 1], ac: 6, atk: [[1, 3, 0]], xp: 22, gold: [0, 0], type: 'beast', verb: 'nips', fly: true },
  hollow:   { n: 'Hollow One', pl: 'Hollow Ones', spr: 'hollow', pal: { a: '#7d7462', b: '#49432f', c: '#a89f88', s: '#b9a48c' }, lv: 2, hp: [2, 8, 2], ac: 8, atk: [[1, 8, 0]], xp: 55, gold: [2, 12], type: 'human', verb: 'claws at' },
  robber:   { n: 'Grave Robber', pl: 'Grave Robbers', spr: 'rogue', pal: { a: '#4e5a48', b: '#2a3226', c: '#77866c', s: '#c9a184' }, lv: 2, hp: [2, 8, 2], ac: 7, atk: [[1, 8, 1]], xp: 65, gold: [10, 28], type: 'human', verb: 'cuts at' },
  tallow:   { n: 'Tallow Slime', pl: 'Tallow Slimes', spr: 'slime', pal: { a: '#c9bb82', b: '#8d8050', c: '#efe5b5' }, lv: 2, hp: [4, 6, 2], ac: 9, atk: [[1, 6, 1]], xp: 58, gold: [0, 6], type: 'ooze', verb: 'engulfs', resist: { cold: 0.5 }, nosleep: true },
  cellarer: { n: 'The Cellarer', pl: 'Cellarers', spr: 'brute', pal: { a: '#5b4a3a', b: '#33281f', c: '#86705a', s: '#b79f84' }, lv: 5, hp: [10, 8, 40], ac: 4, atk: [[2, 6, 2], [2, 6, 2]], xp: 500, gold: [120, 160], type: 'human', verb: 'swings his cask-mallet at', boss: true, big: 1.35, nosleep: true },
  // II — the Ossuary
  bone:     { n: 'Bone Brother', pl: 'Bone Brothers', spr: 'skeleton', pal: { a: '#d8ceb0', b: '#8f8468', c: '#f4eed8' }, lv: 3, hp: [4, 6, 2], ac: 6, atk: [[1, 10, 0]], xp: 110, gold: [0, 10], type: 'undead', verb: 'rakes', nosleep: true },
  ghoul:    { n: 'Ghoul', pl: 'Ghouls', spr: 'hollow', pal: { a: '#5f7a5c', b: '#34462f', c: '#8aa383', s: '#8aa383' }, lv: 4, hp: [5, 6, 4], ac: 6, atk: [[1, 6, 2], [1, 6, 2]], xp: 170, gold: [0, 14], type: 'undead', verb: 'tears at', onHit: { stun: 0.22 } },
  spider:   { n: 'Crypt Spider', pl: 'Crypt Spiders', spr: 'spider', pal: { a: '#3b3340', b: '#1e1a22', c: '#655a6e' }, lv: 3, hp: [3, 6, 2], ac: 5, atk: [[1, 6, 0]], xp: 120, gold: [0, 0], type: 'beast', verb: 'bites', onHit: { poison: 0.35 } },
  hound:    { n: 'Charnel Hound', pl: 'Charnel Hounds', spr: 'hound', pal: { a: '#58463e', b: '#2e2420', c: '#85695c' }, lv: 4, hp: [4, 8, 0], ac: 6, atk: [[2, 5, 1]], xp: 150, gold: [0, 0], type: 'beast', verb: 'savages' },
  acolyte:  { n: 'Pale Acolyte', pl: 'Pale Acolytes', spr: 'cultist', pal: { a: '#8c8676', b: '#565245', c: '#b9b3a0', s: '#d6ccb8' }, lv: 4, hp: [3, 8, 0], ac: 8, atk: [[1, 4, 0]], xp: 180, gold: [15, 40], type: 'human', verb: 'strikes at',
              cast: [{ p: 0.5, text: 'mutters, and embers leap at', dmg: [2, 6, 0], tgt: 'one' }] },
  prior:    { n: 'The Bone Prior', pl: 'Bone Priors', spr: 'skeleton', pal: { a: '#e6d9a8', b: '#93793c', c: '#fff6cf', m: '#cda653' }, lv: 7, hp: [14, 8, 60], ac: 2, atk: [[2, 8, 3], [2, 8, 3]], xp: 1500, gold: [200, 300], type: 'undead', verb: 'brings his crook down on', boss: true, big: 1.4, nosleep: true,
              cast: [{ p: 0.3, text: 'intones the Office of the Dead. Cold washes over the company', dmg: [2, 6, 0], tgt: 'all' }] },
  // III — the Drowned Cloister
  monk:     { n: 'Drowned Monk', pl: 'Drowned Monks', spr: 'hollow', pal: { a: '#3f5d63', b: '#22363a', c: '#6a8d92', s: '#7fa39a' }, lv: 6, hp: [6, 8, 10], ac: 4, atk: [[2, 6, 3]], xp: 300, gold: [0, 20], type: 'undead', verb: 'clutches at', nosleep: true },
  wisp:     { n: 'Lantern Wisp', pl: 'Lantern Wisps', spr: 'wisp', pal: { a: '#9fe3d0', b: '#4c9c8a', c: '#f0fff8' }, lv: 6, hp: [4, 6, 10], ac: 1, atk: [[2, 6, 1]], xp: 340, gold: [0, 0], type: 'spirit', verb: 'passes through', fly: true, nosleep: true, onHit: { forget: 0.3 },
              cast: [{ p: 0.5, text: 'flares, searing', dmg: [3, 6, 3], tgt: 'one' }] },
  lurker:   { n: 'Cistern Lurker', pl: 'Cistern Lurkers', spr: 'slime', pal: { a: '#2f5a4a', b: '#17332a', c: '#5f9a82' }, lv: 7, hp: [9, 8, 16], ac: 6, atk: [[2, 8, 4]], xp: 360, gold: [0, 30], type: 'ooze', verb: 'engulfs', nosleep: true, onHit: { stun: 0.2 }, big: 1.2 },
  leech:    { n: 'Mere Leech', pl: 'Mere Leeches', spr: 'leech', pal: { a: '#5a2f3a', b: '#2f171d', c: '#8f5262' }, lv: 5, hp: [5, 6, 8], ac: 5, atk: [[2, 6, 1]], xp: 230, gold: [0, 0], type: 'beast', verb: 'fastens on', onHit: { poison: 0.3 } },
  vesper:   { n: 'Vesper Cultist', pl: 'Vesper Cultists', spr: 'cultist', pal: { a: '#3a4470', b: '#1f2540', c: '#6170a8', s: '#c9b9a0' }, lv: 6, hp: [6, 8, 8], ac: 5, atk: [[2, 6, 1]], xp: 380, gold: [30, 80], type: 'human', verb: 'strikes at',
              cast: [{ p: 0.25, text: 'hums the Vesper note at', forget: true, tgt: 'one' }, { p: 0.4, text: 'calls down a chill upon', dmg: [3, 6, 4], tgt: 'one' }] },
  chorister:{ n: 'Drowned Chorister', pl: 'Drowned Choristers', spr: 'hollow', pal: { a: '#4a6a80', b: '#263a48', c: '#7fa2b8', s: '#9fbfc8' }, lv: 6, hp: [7, 8, 12], ac: 4, atk: [[2, 6, 3]], xp: 350, gold: [0, 0], type: 'undead', verb: 'clutches at', nosleep: true },
  master:   { n: 'The Choirmaster', pl: 'Choirmasters', spr: 'wraith', pal: { a: '#5f86a0', b: '#2a4254', c: '#b5d6e8' }, lv: 9, hp: [16, 10, 90], ac: 1, atk: [[2, 8, 4], [2, 8, 4]], xp: 4000, gold: [400, 600], type: 'undead', verb: 'beats time upon', boss: true, big: 1.4, nosleep: true, resist: { cold: 0.5 },
              cast: [{ p: 0.32, text: 'raises both arms. The drowned hymn fills the room', dmg: [4, 6, 2], tgt: 'all' }] },
  // IV — the Foundry of Hours
  imp:      { n: 'Slag Imp', pl: 'Slag Imps', spr: 'imp', pal: { a: '#b5451f', b: '#6a2410', c: '#f09a3e' }, lv: 7, hp: [6, 8, 8], ac: 2, atk: [[2, 6, 2]], xp: 650, gold: [0, 30], type: 'fiend', verb: 'claws', resist: { fire: 0 },
              cast: [{ p: 0.42, text: 'spits molten slag at', dmg: [4, 6, 2], tgt: 'one' }] },
  automaton:{ n: 'Brass Automaton', pl: 'Brass Automata', spr: 'golem', pal: { a: '#a8843a', b: '#5e4a1f', c: '#e0c070' }, lv: 8, hp: [10, 10, 20], ac: -1, atk: [[3, 6, 4]], xp: 950, gold: [0, 0], type: 'construct', verb: 'hammers', nosleep: true, resist: { fire: 0.5, cold: 0.5 } },
  cinder:   { n: 'Cinder Hound', pl: 'Cinder Hounds', spr: 'hound', pal: { a: '#7a2e1a', b: '#3d150c', c: '#e0752a' }, lv: 8, hp: [8, 8, 12], ac: 3, atk: [[2, 8, 3]], xp: 800, gold: [0, 0], type: 'beast', verb: 'savages', resist: { fire: 0 },
              cast: [{ p: 0.3, text: 'breathes a sheet of flame over the company', dmg: [3, 6, 2], tgt: 'all' }] },
  founder:  { n: 'Vesper Founder', pl: 'Vesper Founders', spr: 'cultist', pal: { a: '#6a3a22', b: '#3a1f12', c: '#a8683a', s: '#d0b090' }, lv: 8, hp: [8, 6, 12], ac: 3, atk: [[2, 6, 3]], xp: 880, gold: [60, 150], type: 'human', verb: 'strikes at',
              cast: [{ p: 0.32, text: 'hurls a ladle of bronze over the company', dmg: [4, 6, 1], tgt: 'all' }, { p: 0.2, text: 'hums the Vesper note at', forget: true, tgt: 'one' }] },
  molten:   { n: 'Molten Tallow', pl: 'Molten Tallows', spr: 'slime', pal: { a: '#e08a2a', b: '#8a4410', c: '#ffd070' }, lv: 7, hp: [10, 8, 16], ac: 6, atk: [[2, 10, 3]], xp: 720, gold: [0, 40], type: 'ooze', verb: 'scalds', nosleep: true, resist: { fire: 0 }, big: 1.2 },
  bellfounder: { n: 'The Bellfounder', pl: 'Bellfounders', spr: 'golem', pal: { a: '#c9973a', b: '#6a4a14', c: '#ffe08a', e: '#ff5a1e' }, lv: 12, hp: [24, 10, 175], ac: -2, atk: [[3, 8, 6], [3, 8, 6]], xp: 12000, gold: [900, 1300], type: 'construct', verb: 'brings its mould-hammer down on', boss: true, big: 1.6, nosleep: true, resist: { fire: 0.25, cold: 0.75 },
              cast: [{ p: 0.32, text: 'tips its crucible. Bronze floods the floor', dmg: [5, 8, 2], tgt: 'all' }] },
  // V — the Belfry Below
  echo:     { n: 'Echo', pl: 'Echoes', spr: 'wraith', pal: { a: '#6a5a8a', b: '#2f2744', c: '#b0a0d8' }, lv: 10, hp: [9, 8, 16], ac: -1, atk: [[3, 8, 3]], xp: 1500, gold: [0, 0], type: 'spirit', verb: 'reaches into', fly: true, nosleep: true, onHit: { forget: 0.35 } },
  knight:   { n: 'Toll Knight', pl: 'Toll Knights', spr: 'knight', pal: { a: '#5a5f6a', b: '#2a2d34', c: '#9aa2b0', m: '#cda653' }, lv: 11, hp: [12, 10, 28], ac: -3, atk: [[3, 8, 4], [3, 8, 4]], xp: 2000, gold: [80, 200], type: 'undead', verb: 'cuts at', nosleep: true },
  fiend:    { n: 'Clapper Fiend', pl: 'Clapper Fiends', spr: 'imp', pal: { a: '#4a3a6a', b: '#201834', c: '#9a7ad0' }, lv: 11, hp: [11, 8, 24], ac: -1, atk: [[2, 10, 4], [2, 10, 4]], xp: 2100, gold: [0, 100], type: 'fiend', verb: 'batters', big: 1.25,
              cast: [{ p: 0.3, text: 'strikes itself like a gong. The peal staggers the company', dmg: [4, 6, 3], tgt: 'all', stun: 0.25 }] },
  saint:    { n: 'Hollow Saint', pl: 'Hollow Saints', spr: 'cultist', pal: { a: '#b8b0a0', b: '#6a6558', c: '#f0ead8', s: '#e8e0c8' }, lv: 10, hp: [10, 8, 20], ac: 0, atk: [[2, 6, 3]], xp: 1800, gold: [100, 250], type: 'undead', verb: 'lays a cold hand on',
              cast: [{ p: 0.38, text: 'pronounces an anathema upon', dmg: [6, 6, 4], tgt: 'one' }, { p: 0.25, text: 'hums the Vesper note at', forget: true, tgt: 'one' }] },
  sexton:   { n: 'The Sexton', pl: 'Sextons', spr: 'sexton', pal: { a: '#2c2a30', b: '#141318', c: '#5a5660', s: '#c8bfae', m: '#cda653' }, lv: 15, hp: [36, 10, 350], ac: -4, atk: [[4, 10, 8], [4, 10, 8]], xp: 0, gold: [0, 0], type: 'human', verb: 'swings the bell-rope\u2019s iron weight at', boss: true, big: 1.6, nosleep: true,
              cast: [{ p: 0.32, text: 'hauls the rope. THE BELL TOLLS', dmg: [6, 8, 5], tgt: 'all', forgetAll: 0.35, toll: true },
                     { p: 0.22, text: 'speaks, quite gently, the name of someone lost to', dmg: [8, 8, 6], tgt: 'one' }] }
};

/* Maps. # wall  . floor  D door  S secret door  L locked gate  ~ water  < up  > down  letters: events */
W.FLOORS = [
  {
    name: 'The Cellarage', numeral: 'I',
    theme: { wall: 'brick', wallCol: ['#6b5645', '#4a3b30', '#84705c'], floorCol: ['#4a4038', '#2e2823'], ceil: '#2a231d', fog: 0x050302, light: 0xffb26b, glow: 1.0 },
    start: { x: 2, y: 1, dir: 1 },
    gates: { L: { key: 'cellarkey', locked: 'An iron gate, greasy with tallow. The lock is the size of a fist.', open: 'The Cellarer\u2019s key turns. The gate grinds up into the stone.' } },
    safe: [[1, 1, 3, 3]],
    enc: [
      [['rat', 2, 4]], [['rat', 2, 3], ['bat', 1, 3]], [['bat', 2, 4]], [['hollow', 1, 2]],
      [['hollow', 1, 2], ['rat', 1, 3]], [['robber', 1, 2]], [['tallow', 1, 2]], [['robber', 1, 2], ['hollow', 1, 1]]
    ],
    loot: ['draught', 'draught', 'antivenin', 'torch', 'buckler', 'cap', 'sling', 'mace', 'shortsword', 'leather'],
    traps: ['needle', 'needle', 'spores', null, null, null],
    map: [
      '####################',
      '#<.a#.....#...D...b#',
      '#.#.#.###.#.#.####.#',
      '#.#.D.#c#.D.#.#.j#.#',
      '#.#.#.#.#.###.#..D.#',
      '#...#...#.....####.#',
      '###D#####D###.#....#',
      '#...#.....#m#.#.####',
      '#.t.#.###.#.#.D.#.e#',
      '#...#.#d#.#.#.#.#.##',
      '##S##.#.#...#.#.D..#',
      '#f..#.#.#####.#.####',
      '#...#.........#....#',
      '#####.###D###.####.#',
      '#.g.#.#.....#.#..#.#',
      '#...D.#..B..#.L..#.#',
      '#.h.#.#.....#.#>.#.#',
      '#####.###.###.####.#',
      '#.........#........#',
      '####################'
    ]
  },
  {
    name: 'The Ossuary', numeral: 'II',
    theme: { wall: 'bone', wallCol: ['#8a8068', '#5c5544', '#b3a98c'], floorCol: ['#4d4a40', '#302e28'], ceil: '#26241f', fog: 0x040404, light: 0xf2d9a8, glow: 0.95 },
    gates: {},
    safe: [[1, 1, 3, 3]],
    enc: [
      [['bone', 2, 4]], [['bone', 1, 3], ['spider', 1, 2]], [['ghoul', 1, 3]], [['spider', 2, 4]],
      [['hound', 1, 3]], [['acolyte', 1, 2], ['bone', 1, 3]], [['ghoul', 1, 2], ['hound', 1, 2]], [['acolyte', 2, 3]]
    ],
    loot: ['draught', 'draught', 'antivenin', 'holywater', 'chain', 'helm', 'kite', 'longsword', 'flail', 'shortbow', 'thread'],
    traps: ['needle', 'blade', 'spores', 'alarm', null, null],
    map: [
      '####################',
      '#<..#.....#.......a#',
      '#.#.#.###.#.#####.##',
      '#.#...#c#...#...#..#',
      '#.#####.#####.#.##.#',
      '#.....D.......#..D.#',
      '#.###.#######.####.#',
      '#.#n#.#.....#....#.#',
      '#.#.#.D..x..####.#.#',
      '#.#.#.#.....#p.S.#.#',
      '#...#.###D###..#...#',
      '###.#...#.#######.##',
      '#...###.#...#.....##',
      '#.#...#.###.#.###.##',
      '#.###.#...#.D.#e#..#',
      '#...#.###.#.#.#.##.#',
      '###.#.....#.#.#..#B#',
      '#d..#####.#.#.##.D.#',
      '###.......#...#>.#.#',
      '####################'
    ]
  },
  {
    name: 'The Drowned Cloister', numeral: 'III',
    theme: { wall: 'wet', wallCol: ['#4f625e', '#32423f', '#6f8a82'], floorCol: ['#38443f', '#222b28'], ceil: '#1b2321', fog: 0x020606, light: 0xbfe6d6, glow: 0.9 },
    gates: {},
    safe: [[1, 1, 3, 2], [11, 1, 13, 3]],
    lift: { x: 12, y: 2, dir: 0 },
    dark: [[1, 15, 6, 18], [4, 10, 13, 11]],
    enc: [
      [['monk', 2, 4]], [['leech', 2, 5]], [['wisp', 1, 3]], [['lurker', 1, 2]], [['vesper', 1, 2], ['monk', 1, 3]],
      [['monk', 1, 3], ['leech', 1, 3]], [['vesper', 2, 3]], [['wisp', 1, 2], ['lurker', 1, 1]]
    ],
    loot: ['draught', 'greater', 'antivenin', 'beeswax', 'holywater', 'thread', 'plate', 'ring', 'tallowed', 'wand', 'keensword', 'firescroll'],
    traps: ['needle', 'blade', 'spores', 'alarm', 'chime', null],
    map: [
      '####################',
      '#<..#.....#w..#...c#',
      '#.#.#.###.#...#.##.#',
      '#.#.D.#u#.D...D.#..#',
      '#.#.#.#.#.#####.#.##',
      '#m#.#...#.......#..#',
      '###.###########D##.#',
      '#...............j#.#',
      '#.~~~~~~~~~~~~~~.#.#',
      '#.~##D#########~.#.#',
      '#.~#f..#...#..#~.D.#',
      '#.~#...D..BD.>#~.#.#',
      '#.~######D#####~.#.#',
      '#.~~~~~~~~~~~~~~.#.#',
      '#i...............#.#',
      '#D####.#####.###.#.#',
      '#.#k.#.#v..#.#e#.#.#',
      '#.#..D.#...D.#.#...#',
      '#....#.#####...#####',
      '####################'
    ]
  },
  {
    name: 'The Foundry of Hours', numeral: 'IV',
    theme: { wall: 'brass', wallCol: ['#4a3a2c', '#2c221a', '#7a5a34'], floorCol: ['#3a302a', '#201a16'], ceil: '#1c1512', fog: 0x0a0301, light: 0xff9a4a, glow: 1.05 },
    gates: { L: { key: 'founderkey', locked: 'A door of cast bronze with no handle, only a keyhole shaped like a bell.', open: 'The Founder\u2019s Key sings as it turns. The bronze door sinks into the floor.' } },
    safe: [[1, 1, 2, 3]],
    enc: [
      [['imp', 2, 4]], [['automaton', 1, 2]], [['cinder', 1, 3]], [['founder', 1, 3]], [['molten', 1, 2]],
      [['founder', 1, 2], ['imp', 1, 3]], [['automaton', 1, 1], ['founder', 1, 2]], [['cinder', 1, 2], ['imp', 1, 2]]
    ],
    loot: ['greater', 'greater', 'beeswax', 'firescroll', 'thread', 'sacrament', 'verdigris', 'ring', 'keensword', 'rapier', 'hward'],
    traps: ['blade', 'spores', 'alarm', 'chime', 'chime', null],
    map: [
      '####################',
      '#<.#.....#....#...c#',
      '#..#.###.#.##.#.####',
      '#.##.#x#.D.#..D....#',
      '#....#.#.#.#.####.##',
      '####.#...#.#....#..#',
      '#a.D.#####.####.##.#',
      '#..#...v...#n.#..#.#',
      '####.#####.#..D..#.#',
      '#....#...#.####.##.#',
      '#.####.B.#..y...#..#',
      '#.#..D...D.####.#.##',
      '#.#h.#...#z#p.#.#..#',
      '#.####.#.###..#.##.#',
      '#......#...S..#....#',
      '#.####.###.#######.#',
      '#.#e.#...#....#.#..#',
      '#.#..D.#.####.L.#.##',
      '#....#.#......#>#.g#',
      '####################'
    ]
  },
  {
    name: 'The Belfry Below', numeral: 'V',
    theme: { wall: 'names', wallCol: ['#3a3640', '#221f27', '#5c5666'], floorCol: ['#2c2a30', '#19181c'], ceil: '#121115', fog: 0x030208, light: 0xcbb8ff, glow: 0.9 },
    gates: {},
    safe: [[1, 1, 4, 3]],
    lift: { x: 3, y: 1, dir: 3 },
    enc: [
      [['echo', 2, 4]], [['knight', 1, 2]], [['fiend', 1, 2]], [['saint', 1, 2], ['echo', 1, 2]],
      [['knight', 1, 2], ['saint', 1, 1]], [['fiend', 1, 1], ['echo', 1, 3]], [['saint', 2, 3]]
    ],
    loot: ['greater', 'greater', 'sacrament', 'beeswax', 'firescroll', 'echobow', 'hush', 'cowl', 'rosary', 'shroud'],
    traps: ['blade', 'alarm', 'chime', 'chime', null],
    map: [
      '####################',
      '#<..w#.............#',
      '#.####.###########.#',
      '#......#........j#.#',
      '######.#.#######.#.#',
      '#c...#.#.#.....#.#.#',
      '#.##.#.#.#.###.#.#.#',
      '#.#..#.#.#.#Z#.#.#.#',
      '#.#.##.#.#.#.#.#.#.#',
      '#.#..D.#.#.#B#.#.#.#',
      '#.##.#.#.#.#.#.#.#.#',
      '#..#.#.#.#..l#.#.#.#',
      '#.e#.#.#.#####.#.#.#',
      '####.#.#k......#.#.#',
      '#....#.#########.#.#',
      '#.####i..........#.#',
      '#.#..############g.#',
      '#.#f.D.............#',
      '#....###############',
      '####################'
    ]
  }
];

W.XP_TABLE = [0, 0, 100, 260, 520, 930, 1580, 2630, 4300, 7000, 11300, 18200, 29200, 46000, 72000];
W.MAX_LEVEL = 13;
W.DIRS = [{ x: 0, y: -1, n: 'North' }, { x: 1, y: 0, n: 'East' }, { x: 0, y: 1, n: 'South' }, { x: -1, y: 0, n: 'West' }];
