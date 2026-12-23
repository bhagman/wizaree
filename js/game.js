/* Wizaree — game state, exploration, chests, camp. */
W.Game = (function () {
  const R = W.Rules, SAVE_KEY = 'wizaree.save.v1';
  let G = null, busy = false, lastSavedJson = null, session = 0;
  const UI = () => W.UI;
  const N = 20;

  function newState() {
    return { v: 1, party: [], pack: ['draught', 'draught', 'antivenin', 'torch'], gold: 120, inTown: true, floor: 0, x: 1, y: 1, dir: 1,
      seen: W.FLOORS.map(() => new Array(N * N).fill(0)), open: {}, found: {}, done: {}, flags: {},
      light: 0, ward: 0, steps: 0, since: 0, bell: 0, bellAt: 70, deepest: 0, kills: 0, rumor: 0 };
  }
  G = newState();

  /* ---------- map queries ---------- */
  const raw = (x, y, f) => { const m = W.FLOORS[f].map; return y < 0 || y >= m.length || x < 0 || x >= m[0].length ? '#' : m[y][x]; };
  function cell(x, y, f) {
    if (f == null) f = G.floor;
    const ch = raw(x, y, f);
    if (ch === 'S') return G.found[f + ':' + x + ',' + y] ? 'D' : 'S';
    if (ch === '~') return (f === 2 && G.flags.drained) ? '.' : '~';
    return '#.DL<>'.includes(ch) ? ch : '.';
  }
  const isOpen = (x, y, f) => !!G.open[(f == null ? G.floor : f) + ':' + x + ',' + y];
  function eventAt(x, y, f) {
    if (f == null) f = G.floor;
    const ch = raw(x, y, f);
    if ('#.DLS~<>'.includes(ch)) return null;
    const ev = (W.EVENTS[f] || {})[ch];
    if (!ev) return null;
    ev.id = f + ':' + ch; ev.x = x; ev.y = y; ev.f = f;
    return ev;
  }
  const isDone = ev => !!G.done[ev.id];
  const visible = ev => ev.sprite && !(ev.once && isDone(ev)) && !(ev.hidden && ev.hidden(G));
  function objects(f) {
    const out = [], m = W.FLOORS[f].map;
    for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length; x++) {
      const ev = eventAt(x, y, f);
      if (ev && visible(ev)) out.push({ x, y, sprite: ev.sprite, pal: ev.pal, big: ev.big, glow: ev.glow, lift: ev.lift });
    }
    return out;
  }
  function objectAt(x, y, f) { const ev = eventAt(x, y, f); return ev && visible(ev) ? ev : null; }
  function find(f, ch) {
    const m = W.FLOORS[f].map;
    for (let y = 0; y < m.length; y++) { const x = m[y].indexOf(ch); if (x >= 0) return { x, y }; }
    return null;
  }
  function openDir(f, x, y) {
    for (let d = 0; d < 4; d++) { const c = cell(x + W.DIRS[d].x, y + W.DIRS[d].y, f); if (c !== '#' && c !== 'S' && c !== '~') return d; }
    return 0;
  }
  const inRect = (list, x, y) => (list || []).some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
  function markSeen() {
    const s = G.seen[G.floor];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = G.x + dx, y = G.y + dy; if (x >= 0 && y >= 0 && x < N && y < N) s[y * N + x] = 1;
    }
  }
  function syncLight() { W.World.setLight(G.light > 0, inRect(W.FLOORS[G.floor].dark, G.x, G.y)); }
  function addLight(n) { G.light = Math.max(G.light, n); syncLight(); UI().map(); UI().where(); }

  /* ---------- pack ---------- */
  const has = id => G.pack.includes(id);
  const carries = id => has(id) || G.party.some(c => Object.values(c.eq).includes(id));
  function take(id) { const i = G.pack.indexOf(id); if (i < 0) return false; G.pack.splice(i, 1); return true; }
  function give(id) { if (G.pack.length >= 40 && W.ITEMS[id].type !== 'quest') return false; G.pack.push(id); return true; }
  function counts(filter) {
    const m = new Map();
    G.pack.forEach(id => { if (filter(W.ITEMS[id], id)) m.set(id, (m.get(id) || 0) + 1); });
    return Array.from(m, e => ({ id: e[0], n: e[1] }));
  }
  const usables = combat => counts(it => it.type === 'use' && (combat || !it.combat));
  const alive = () => G.party.filter(R.alive);
  const wiped = () => !G.party.some(R.alive);

  /* ---------- saving ---------- */
  function save() {
    try {
      const s = JSON.stringify(G);
      localStorage.setItem(SAVE_KEY, s);
      lastSavedJson = s;
      return true;
    } catch (e) { return false; }
  }
  function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  function load() {
    try {
      const rawStr = localStorage.getItem(SAVE_KEY);
      const s = JSON.parse(rawStr);
      if (!s || s.v !== 1 || !s.party || !s.party.length) return false;
      G = Object.assign(newState(), s);
      lastSavedJson = JSON.stringify(G);
      return true;
    } catch (e) { return false; }
  }
  function isDirty() {
    if (!G || !G.party || !G.party.length) return false;
    return !hasSave() || JSON.stringify(G) !== lastSavedJson;
  }
  function quickSave() {
    if (!G || !G.party || !G.party.length) return false;
    const inCamp = W.Camp && W.Camp.isOpen && W.Camp.isOpen();
    const safe = !W.Combat.active && (G.inTown || inCamp || (exploring() && !busy && !UI().busy));
    if (!safe) {
      UI().log('Cannot quick-save in the middle of a fight or action.', 'bad');
      return false;
    }
    if (save()) {
      W.Audio.play('select');
      UI().log('Quick-saved your names. (Press F9 anytime to reload.)', 'good');
      return true;
    }
    UI().log('Saving is unavailable in this browser.', 'bad');
    return false;
  }
  function quickLoad() {
    if (!hasSave()) {
      UI().log('No saved game to load.', 'bad');
      return false;
    }
    session++;
    UI().abort();
    if (W.Combat && W.Combat.abort) W.Combat.abort();
    if (W.Camp && W.Camp.reset) W.Camp.reset();
    busy = false;
    W.World.clearFoes(); UI().foes(null);
    if (!load()) { UI().log('Could not read saved game.', 'bad'); return false; }
    W.Audio.play('select');
    if (G.inTown) {
      W.Town.run();
      UI().log('Loaded your last save in Hollowmere.', 'good');
    } else {
      enter(G.floor, G.x, G.y, G.dir, true);
      UI().log('Loaded your last save in ' + W.FLOORS[G.floor].name + '.', 'good');
    }
    return true;
  }
  function returnToTitle() {
    session++;
    UI().abort();
    if (W.Combat && W.Combat.abort) W.Combat.abort();
    if (W.Camp && W.Camp.reset) W.Camp.reset();
    busy = false;
    W.World.clearFoes(); UI().foes(null);
    W.Town.title();
  }
  async function confirmReturnToTitle() {
    const dirty = isDirty();
    const opts = dirty
      ? [
          { label: 'Save &amp; return to title', value: 'save', hint: 'keeps progress' },
          { label: 'Return without saving', value: 'nosave', hint: 'discard unsaved' },
          { label: 'Stay here', value: null }
        ]
      : [
          { label: 'Return to title', value: 'nosave' },
          { label: 'Stay here', value: null }
        ];
    const v = await UI().pick('Return to Title', dirty ? 'You have unsaved progress since your last save.' : 'Your progress is saved.', opts, true);
    if (!v) return false;
    if (v === 'save') save();
    returnToTitle();
    return 'gone';
  }

  /* ---------- entering and leaving ---------- */
  function enter(f, x, y, dir, quiet) {
    G.inTown = false; G.floor = f; G.x = x; G.y = y; G.dir = dir; G.since = 0;
    G.deepest = Math.max(G.deepest, f);
    UI().closePage(); UI().title(false);
    W.World.load(f); W.World.setPose(x, y, dir);
    markSeen(); syncLight();
    W.Audio.ambient(f);
    if (!quiet) UI().banner('floor ' + W.FLOORS[f].numeral, W.FLOORS[f].name);
    refresh(); UI().idle();
  }
  function refresh() { UI().roster(); UI().map(); UI().where(); }
  async function toTown(text) {
    if (text) await UI().say(text, 'lore', 700);
    G.inTown = true; G.light = 0;
    W.Town.run();
  }
  async function gameOver() {
    W.Audio.play('lose'); W.Audio.ambient(null);
    G.inTown = true;
    await UI().tell('the company is lost', 'Forgotten', [[
      'No one comes back up the stair. In Hollowmere the Reeve waits a week, then two.',
      'By the third week he cannot recall whom he was waiting for, nor why there is an empty purse on his table. At dusk the Bell tolls, once, and the town is a little quieter than before.'
    ]]);
    W.Town.title();
  }

  /* ---------- battles ---------- */
  /* Returns 'win', 'fled', or 'gone' (the company is dead or has left the dungeon; the caller must stop). */
  async function battle(spec, opts) {
    const r = await W.Combat.fight(spec, opts);
    G.since = 0; refresh();
    if (r.result === 'lost') { await gameOver(); return 'gone'; }
    if (r.result === 'recall') { await toTown(); return 'gone'; }
    return r.result;
  }
  async function randomEncounter() {
    const F = W.FLOORS[G.floor], e = R.pick(F.enc);
    const spec = e.map(g => [g[0], g[1] + R.rnd(g[2] - g[1] + 1)]);
    const r = await battle(spec);
    if (r === 'win' && R.chance(0.33)) {
      await UI().say('Among the remains: a chest.', 'gold', 500);
      return chest({ trap: R.pick(F.traps), loot: [R.pick(F.loot)].concat(R.chance(0.3) ? [R.pick(F.loot)] : []), gold: [10 * (G.floor + 1), 40 * (G.floor + 1)] });
    }
    return r;
  }

  /* ---------- chests ---------- */
  const TRAPS = { needle: 'Poison Needle', blade: 'Scything Blade', spores: 'Spore Bladder', alarm: 'Alarm Bell', chime: 'Forgetting Chime' };
  function bestThief() {
    return alive().slice().sort((a, c) => (c.cls === 'T') - (a.cls === 'T') || R.stat(c, 'agi') + c.level - R.stat(a, 'agi') - a.level)[0];
  }
  async function spring(trap, who) {
    W.Audio.play('trap'); UI().shake();
    const d = G.floor + 1;
    if (trap === 'needle') { who.poison = true; who.hp = Math.max(1, who.hp - R.roll([1, 6, d])); await UI().say('A needle! <b>' + UI().esc(who.name) + '</b> is poisoned.', 'bad'); }
    else if (trap === 'blade') { who.hp = Math.max(0, who.hp - R.roll([d + 1, 6, 0])); await UI().say('A blade scythes out and opens <b>' + UI().esc(who.name) + '</b> to the bone.', 'bad'); }
    else if (trap === 'spores') { alive().forEach(c => { c.hp = Math.max(1, c.hp - R.roll([d, 4, 0])); if (R.chance(0.3)) c.poison = true; }); await UI().say('The lid bursts a bladder of choking spores over everyone.', 'bad'); }
    else if (trap === 'chime') {
      W.Audio.play('chime');
      if (G.ward > 0) { G.ward--; await UI().say('A small bell rings inside the lid. Wax and will hold; you keep what you know.', 'lore'); }
      else { G.party.forEach(c => R.forget(c)); await UI().say('A small bell rings inside the lid. Every caster loses a word they knew.', 'bad'); }
    }
    else if (trap === 'alarm') {
      await UI().say('A bell clatters inside the lid. Something has heard it.', 'bad');
      const e = R.pick(W.FLOORS[G.floor].enc);
      const r = await battle(e.map(g => [g[0], g[2]]));
      if (r !== 'win') return r;
    }
    refresh();
    if (wiped()) { await gameOver(); return 'gone'; }
    return 'ok';
  }
  /* Returns false if the chest was left shut (so a fixed chest stays where it is). */
  async function chest(spec) {
    let trap = spec.trap || null, known = null;
    W.Audio.play('chest');
    for (;;) {
      const t = bestThief();
      const v = await UI().pick('A Chest', known ? 'It looks like: ' + known + '.' : 'Iron-bound, and shut.', [
        { label: 'Open it', value: 'open' },
        { label: 'Inspect for traps', value: 'inspect', hint: t ? UI().esc(t.name) : '' },
        { label: 'Disarm', value: 'disarm', hint: t ? UI().esc(t.name) : '' },
        { label: 'Leave it', value: 'leave' }
      ], true);
      if (v === null || v === 'leave') return false;
      if (v === 'inspect') {
        const p = t.cls === 'T' ? 0.7 + t.level * 0.025 : 0.3;
        if (R.chance(p)) { known = trap ? TRAPS[trap] : 'no trap at all'; await UI().say('<b>' + UI().esc(t.name) + '</b> runs a fingertip along the seam: ' + known + '.'); }
        else { known = 'hard to say'; await UI().say('<b>' + UI().esc(t.name) + '</b> cannot tell.'); }
        continue;
      }
      if (v === 'disarm') {
        if (!trap) { await UI().say('<b>' + UI().esc(t.name) + '</b> finds nothing to disarm.'); known = 'no trap at all'; continue; }
        const p = (t.cls === 'T' ? 0.55 + t.level * 0.03 : 0.2) + R.bonus(R.stat(t, 'luk')) * 0.05;
        if (R.chance(p)) { trap = null; known = 'no trap at all'; await UI().say('A click. <b>' + UI().esc(t.name) + '</b> lifts out the mechanism.', 'good'); continue; }
        if (R.chance(0.5)) { await UI().say('The pick slips.', 'bad', 300); const r = await spring(trap, t); if (r !== 'ok') return r === 'gone' ? 'gone' : false; trap = null; }
        else { await UI().say('It will not give. Not yet.'); continue; }
      }
      if (v === 'open' && trap) {
        const who = alive()[0];
        if (R.chance(0.1 + R.bonus(R.stat(who, 'luk')) * 0.08)) await UI().say('Something snaps past <b>' + UI().esc(who.name) + '</b>\u2019s ear and misses.', 'good');
        else { const r = await spring(trap, who); if (r !== 'ok') return r === 'gone' ? 'gone' : false; }
        trap = null;
      }
      break;
    }
    W.Audio.play('coin');
    const gold = spec.gold ? spec.gold[0] + R.rnd(spec.gold[1] - spec.gold[0] + 1) : 0;
    G.gold += gold;
    const got = [];
    (spec.loot || []).forEach(id => { if (give(id)) got.push(W.ITEMS[id].name); });
    await UI().say('Inside: ' + [gold ? gold + ' gold' : null].concat(got).filter(Boolean).join(', ') + '.', 'gold', 700);
    refresh();
    return true;
  }

  /* ---------- the Bell ---------- */
  const GRIEFS = ['their mother\u2019s voice', 'the name of the street they were born on', 'the colour of a door they once painted', 'a song they knew every word of',
    'the face of the first person they loved', 'what their own laugh sounds like', 'why they carry the small stone in their pocket', 'the taste of the bread at home'];
  async function toll() {
    G.bell = 0; G.bellAt = 78 - G.floor * 7 + R.rnd(30);
    W.Audio.play('bell', G.floor); UI().toll();
    const msg = G.floor >= 4 ? 'Ahead in the dark, the Bell tolls. The stone shakes.' : (G.floor === 3 ? 'Just below the casting floor, the Bell tolls. Once.' : 'Far below, the Bell tolls. Once.');
    await UI().say(msg, 'lore', 1500);
    if (G.ward > 0) { G.ward--; UI().where(); return UI().say('You hold to what you know, and the note passes over you.' + (G.ward ? '' : ' That was the last of your warding.'), 'good', 600); }
    const r = Math.random(), casters = alive().filter(c => c.slots.some(n => n > 0) && !R.quiet(c));
    if (r < 0.45) {
      const s = G.seen[G.floor];
      for (let i = 0; i < s.length; i++) { const x = i % N, y = Math.floor(i / N); if (Math.abs(x - G.x) > 2 || Math.abs(y - G.y) > 2) { if (R.chance(0.45)) s[i] = 0; } }
      UI().map();
      return UI().say('When it fades, part of the way you came is gone from your mind.', 'bad', 700);
    }
    if (r < 0.8 && casters.length) {
      const c = R.pick(casters); R.forget(c); UI().roster();
      return UI().say('<b>' + UI().esc(c.name) + '</b> gropes for a spell that was there a moment ago.', 'bad', 700);
    }
    const c = R.pick(alive());
    return UI().say('<b>' + UI().esc(c.name) + '</b> can no longer recall ' + R.pick(GRIEFS) + '.', 'lore', 900);
  }

  /* ---------- movement ---------- */
  async function runEvent(ev) {
    const r = await ev.run(ev, G);
    if (r === 'gone') return 'gone';
    if (ev.once && r !== false) { G.done[ev.id] = 1; W.World.refreshObjects(); }
    refresh();
    if (!G.inTown && wiped()) { await gameOver(); return 'gone'; }
    return r;
  }
  async function bumpInto(d) { W.Audio.play('bump'); await W.World.bump(d); }
  function reveal(x, y) {
    G.found[G.floor + ':' + x + ',' + y] = 1;
    W.Audio.play('secret'); W.World.load(G.floor); W.World.setPose(G.x, G.y, G.dir); syncLight();
    UI().log('Stone grates on stone. This wall was a door once, and is again.', 'good'); UI().map();
  }
  async function openDoorAt(x, y, ch) {
    if (ch === 'L') {
      const gate = W.FLOORS[G.floor].gates.L;
      if (!has(gate.key)) { UI().log(gate.locked); return bumpInto(G.dir); }
      UI().log(gate.open, 'good'); W.Audio.play('gate');
    } else W.Audio.play('door');
    G.open[G.floor + ':' + x + ',' + y] = 1;
    await W.World.openDoor(x, y); UI().map();
  }
  async function step(rel) {
    const d = (G.dir + rel) & 3, D = W.DIRS[d], tx = G.x + D.x, ty = G.y + D.y, ch = cell(tx, ty);
    if (ch === '#') return bumpInto(d);
    if (ch === 'S') return reveal(tx, ty);
    if (ch === '~') { UI().log('Black water, deep and perfectly still. There is no crossing it.'); return bumpInto(d); }
    const ob = objectAt(tx, ty);
    if (ob) { if (rel === 0) return runEvent(ob); return bumpInto(d); }
    if (ch === '<' || ch === '>') { if (rel === 0) return stairs(ch); return bumpInto(d); }
    if ((ch === 'D' || ch === 'L') && !isOpen(tx, ty)) { if (rel === 0) return openDoorAt(tx, ty, ch); return bumpInto(d); }
    const sid = session;
    G.x = tx; G.y = ty; W.Audio.play('step');
    await W.World.moveTo(tx, ty, G.dir);
    if (sid !== session) return;
    return afterStep();
  }
  async function turn(by) {
    G.dir = (G.dir + by + 4) & 3; W.Audio.play('turn'); UI().where(); UI().map();
    await W.World.moveTo(G.x, G.y, G.dir, 150);
  }
  async function stairs(ch) {
    const up = ch === '<';
    if (up && G.floor === 0) {
      if (await UI().confirm('The Stair', 'Climb back up to Hollowmere?')) { W.Audio.play('stairs'); return toTown('You climb out into grey daylight.'); }
      return;
    }
    if (!up && G.floor === 1 && !G.flags.stair2Open && W.Story.blackWater) {
      const r = await W.Story.blackWater(G);
      if (r !== 'descend') return r;
    }
    if (!up && G.floor >= W.LAST_FLOOR) return W.Story.finale(G);
    const nf = G.floor + (up ? -1 : 1);
    if (!await UI().confirm('The Stair', up ? 'Climb to ' + W.FLOORS[nf].name + '?' : 'Descend to ' + W.FLOORS[nf].name + '?')) return;
    W.Audio.play('stairs');
    const p = find(nf, up ? '>' : '<'), d = openDir(nf, p.x, p.y);
    const first = nf > G.deepest;
    enter(nf, p.x + W.DIRS[d].x, p.y + W.DIRS[d].y, d);
    if (first && W.Story.arrive[nf]) await W.Story.arrive[nf]();
    save();
  }
  async function afterStep() {
    G.steps++; G.since++; markSeen(); UI().map();
    if (G.light > 0) { G.light--; if (!G.light) { UI().log('Your light gutters and goes out.'); UI().where(); } }
    syncLight();
    if (G.steps % 4 === 0) {
      const sick = alive().filter(c => c.poison && c.hp > 1);
      if (sick.length) { sick.forEach(c => { c.hp--; }); UI().roster(); }
    }
    const ev = eventAt(G.x, G.y);
    if (ev && !ev.sprite && (ev.repeat || !isDone(ev))) { const r = await runEvent(ev); if (r === 'gone' || G.inTown) return; }
    if (G.floor >= 2 && !G.flags.sexton && !G.flags.ending && !(G.floor === 4 && G.flags.threshold)) { G.bell++; if (G.bell >= G.bellAt) await toll(); }
    if (!inRect(W.FLOORS[G.floor].safe, G.x, G.y) && G.since > 5 && R.chance(0.085) && !(ev && ev.repeat)) await randomEncounter();
  }
  async function search() {
    const D = W.DIRS[G.dir], fx = G.x + D.x, fy = G.y + D.y, ch = cell(fx, fy);
    if (objectAt(fx, fy) || ch === '<' || ch === '>' || ((ch === 'D' || ch === 'L') && !isOpen(fx, fy))) return step(0);
    for (let d = 0; d < 4; d++) { const x = G.x + W.DIRS[d].x, y = G.y + W.DIRS[d].y; if (cell(x, y) === 'S') return reveal(x, y); }
    const ev = eventAt(G.x, G.y);
    if (ev && !ev.sprite && ev.again) return runEvent(ev);
    UI().log('You search, and find nothing but dust.');
  }

  function exploring() { return !!G && !G.inTown && G.party.length > 0; }
  function key(k) {
    if (!exploring() || busy || W.World.busy) return;
    const act = { w: () => step(0), ArrowUp: () => step(0), s: () => step(2), ArrowDown: () => step(2), a: () => turn(-1), ArrowLeft: () => turn(-1),
      d: () => turn(1), ArrowRight: () => turn(1), q: () => step(3), e: () => step(1), ' ': search, Enter: search, c: () => W.Camp.open(),
      v: async () => { const m = W.World.cycleMode(); UI().log('View: ' + m + (m === 'vector' ? ' \u2014 as it was in 1981.' : '.')); },
      t: async () => { UI().log('Text pace: ' + UI().cycleSpeed() + '.'); },
      n: async () => { UI().log(W.Audio.toggle() ? 'Sound off.' : 'Sound on.'); } }[k];
    if (!act) return;
    const sid = session;
    busy = true;
    Promise.resolve().then(act).catch(e => { console.error(e); UI().log('Something went wrong: ' + e.message, 'bad'); }).then(() => { if (sid === session) { busy = false; if (exploring()) UI().idle(); } });
  }

  return {
    get G() { return G; }, get busy() { return busy; }, reset() { G = newState(); lastSavedJson = null; return G; },
    cell, isOpen, eventAt, objects, objectAt, find, openDir, has, carries, take, give, counts, usables, alive, wiped, addLight, markSeen,
    save, load, hasSave, isDirty, quickSave, quickLoad, returnToTitle, confirmReturnToTitle, enter, toTown, gameOver, battle, chest, refresh, exploring, key, step, turn, toll, N
  };
})();

/* ---------- camp: sheets, equipment, spells, items, marching order ---------- */
W.Camp = (function () {
  const R = W.Rules, UI = () => W.UI, G = () => W.Game.G, e = s => W.UI.esc(s);

  function sheetHtml(c) {
    const k = W.CLASSES[c.cls], w = R.weapon(c);
    const stats = W.STATS.map(s => '<span>' + W.STAT_NAMES[s] + '</span><span>' + R.stat(c, s) + '</span>').join('');
    const eq = ['weapon', 'armor', 'shield', 'helm', 'trinket'].map(s => '<span>' + s + '</span><span>' + (c.eq[s] ? W.ITEMS[c.eq[s]].name : '\u2014') + '</span>').join('');
    const next = c.level >= W.MAX_LEVEL ? '\u2014' : Math.max(0, R.xpFor(c.level + 1) - c.xp);
    const sp = R.spells(c).map(id => { const s = W.SPELLS[id]; return '<span><b>' + s.name + '</b> <i>' + s.gloss + '</i><small class="sp-desc">' + s.desc + '</small></span><span>c' + s.lv + '</span>'; }).join('');
    return '<div class="sheet"><div><h3>the person</h3><div class="kv"><span>Race</span><span>' + W.RACES[c.race].name + '</span><span>Class</span><span>' + k.name +
      '</span><span>Level</span><span>' + c.level + '</span><span>Experience</span><span>' + c.xp + '</span><span>To advance</span><span>' + next +
      '</span><span>Hit points</span><span>' + c.hp + ' / ' + c.maxhp + '</span><span>Armour class</span><span>' + R.ac(c) + '</span><span>Strikes</span><span>' + R.swings(c) + ' \u00D7 ' + R.dice(w.dmg) +
      '</span></div></div><div><h3>the measure</h3><div class="kv">' + stats + '</div></div><div><h3>carried</h3><div class="kv">' + eq + '</div></div>' +
      (sp ? '<div><h3>spells &middot; ' + R.slotText(c) + '</h3><div class="kv">' + sp + '</div></div>' : '') + '</div>';
  }
  function campHtml() {
    const g = G(), items = W.Game.counts(() => true);
    const rows = items.map(i => '<tr><td>' + W.ITEMS[i.id].name + (i.n > 1 ? ' \u00D7' + i.n : '') + '</td><td class="no">' + (R.describe(i.id) || '') + '</td><td></td></tr>').join('');
    return '<div class="prose plain"><p>The company sits with its back to the wall. ' + g.gold + ' gold between you' +
      (g.light > 0 ? '; your light will last a while yet' : '') + (g.ward > 0 ? '; warded against ' + g.ward + ' more toll' + (g.ward > 1 ? 's' : '') : '') + '.</p></div>' +
      '<div class="tbl-h">the pack &middot; ' + g.pack.length + ' of 40</div><table class="goods">' + (rows || '<tr><td class="no">Empty.</td><td></td><td></td></tr>') + '</table>';
  }
  const who = (title, text, filter) => UI().pick(title, text, G().party.map(c => ({ label: e(c.name), hint: W.CLASSES[c.cls].name + ' ' + c.level, value: c, disabled: filter ? !filter(c) : false })), true);

  async function equip(c) {
    for (;;) {
      UI().page({ kicker: W.RACES[c.race].name + ' ' + W.CLASSES[c.cls].name, title: e(c.name), html: sheetHtml(c) });
      const slot = await UI().pick(e(c.name), 'Change what?', ['weapon', 'armor', 'shield', 'helm', 'trinket'].map(s => ({ label: s[0].toUpperCase() + s.slice(1), hint: c.eq[s] ? W.ITEMS[c.eq[s]].name : '\u2014', value: s })), true);
      if (!slot) return;
      const opts = W.Game.counts((it, id) => it.type === slot && R.canUse(c, id)).map(i => ({ label: W.ITEMS[i.id].name, hint: R.describe(i.id).split(',')[0], value: i.id }));
      if (c.eq[slot]) opts.push({ label: 'Take it off', value: '-' });
      if (!opts.length) { await UI().say('Nothing in the pack that ' + e(c.name) + ' can use there.'); continue; }
      const id = await UI().pick(slot[0].toUpperCase() + slot.slice(1), 'From the pack', opts, true);
      if (!id) continue;
      if (c.eq[slot]) G().pack.push(c.eq[slot]);
      if (id === '-') c.eq[slot] = null; else { W.Game.take(id); c.eq[slot] = id; }
      UI().roster();
    }
  }
  async function inspect() {
    for (;;) {
      const c = await who('Inspect', 'Whom?');
      if (!c) return;
      UI().page({ kicker: W.RACES[c.race].name + ' ' + W.CLASSES[c.cls].name, title: e(c.name), html: sheetHtml(c) });
      const v = await UI().pick(e(c.name), '', [{ label: 'Change equipment', value: 1, disabled: c.hp <= 0 }, { label: 'Back', value: 0 }], true);
      if (v) await equip(c);
    }
  }
  /* Out-of-combat effect for a spell or item. Returns 'gone' if the company has left for town. */
  async function effect(src, user, viaItem) {
    const fx = src.fx, g = G();
    if (fx === 'light') { W.Game.addLight(src.amt || 150); await UI().say(viaItem ? 'The torch catches. Good light.' : 'A steady light kindles overhead.', 'good'); }
    else if (fx === 'ward') { g.ward += src.amt; await UI().say(viaItem ? 'Wax in every ear. The world goes soft and far away.' : 'The company holds fast to what it knows.', 'good'); }
    else if (fx === 'map') {
      const s = g.seen[g.floor]; for (let i = 0; i < s.length; i++) s[i] = 1;
      UI().map(); await UI().say('Lines crawl across the map of their own accord.', 'good');
    } else if (fx === 'recall') {
      if (g.inTown) { await UI().say('You are already home.'); return false; }
      UI().closePage(); await W.Game.toTown(viaItem ? 'You follow the thread, hand over hand, up into daylight.' : 'The dark folds, and lets go.'); return 'gone';
    } else {
      let t = null;
      if (src.tgt === 'ally') { t = await who(src.name, 'Upon whom?', fx === 'revive' ? c => c.hp <= 0 : null); if (!t) return false; }
      W.Audio.play('heal');
      await UI().say(W.Combat.allyEffect(fx, src, t, viaItem ? 0 : R.power(user)), 'good');
    }
    UI().roster();
    return true;
  }
  async function spells() {
    for (;;) {
      const c = await who('Spells', 'Who casts?', x => x.hp > 0 && R.spells(x).some(id => W.SPELLS[id].use !== 'combat'));
      if (!c) return;
      for (;;) {
        const list = R.spells(c).filter(id => W.SPELLS[id].use !== 'combat');
        const id = await UI().pick(e(c.name), R.slotText(c), list.map(k => {
          const s = W.SPELLS[k];
          return { label: s.name + ' <small>' + s.gloss + '</small>', hint: 'c' + s.lv + ' \u00D7' + c.slots[s.lv], value: k, disabled: c.slots[s.lv] <= 0, desc: W.Guide ? W.Guide.spellSummary(k) : s.desc };
        }), true,
          { onFocus: o => UI().page({ kicker: 'the spell', title: W.SPELLS[o.value].name, html: UI().prose([W.SPELLS[o.value].gloss + ' &mdash; ' + (W.Guide ? W.Guide.spellSummary(o.value) : W.SPELLS[o.value].desc)], 'plain') }) });
        if (!id) break;
        const sp = W.SPELLS[id];
        c.slots[sp.lv]--;
        W.Audio.play('spell');
        const r = await effect(sp, c, false);
        if (r === false) c.slots[sp.lv]++;
        if (r === 'gone') return 'gone';
      }
    }
  }
  async function items() {
    for (;;) {
      const list = W.Game.usables(false);
      UI().page({ kicker: 'the company', title: 'The Pack', html: campHtml() });
      if (!list.length) { await UI().say('Nothing in the pack to use here.'); return; }
      const id = await UI().pick('Use', 'From the pack', list.map(u => ({ label: W.ITEMS[u.id].name, hint: '\u00D7' + u.n, value: u.id, desc: W.ITEMS[u.id].note || R.describe(u.id) })), true);
      if (!id) return;
      const it = W.ITEMS[id];
      const r = await effect(it, null, true);
      if (r !== false) W.Game.take(id);
      if (r === 'gone') return 'gone';
    }
  }
  async function order() {
    for (;;) {
      const a = await who('Marching Order', 'Move whom? The first three stand in front.');
      if (!a) return;
      const b = await who('Marching Order', 'Trade places with whom?');
      if (!b || a === b) continue;
      const p = G().party, i = p.indexOf(a), j = p.indexOf(b);
      p[i] = b; p[j] = a; UI().roster();
    }
  }
  let campOpen = false;
  async function open() {
    const town = G().inTown;
    campOpen = true;
    try {
      for (;;) {
        UI().page({ kicker: 'the company', title: town ? 'The Company' : 'Camp', html: campHtml(), veil: false });
        const v = await UI().pick(town ? 'The Company' : 'Camp', '', [
          { label: 'Inspect &amp; equip', value: 'inspect' },
          { label: 'Cast a spell', value: 'spells', disabled: !G().party.some(c => c.hp > 0 && R.spells(c).some(id => W.SPELLS[id].use !== 'combat')) },
          { label: 'Use an item', value: 'items' },
          { label: 'Marching order', value: 'order' },
          { label: 'Write down your names', value: 'save', hint: 'save · F5' },
          { label: 'Reload last save', value: 'load', hint: 'load · F9', disabled: !W.Game.hasSave() },
          { label: 'Return to title', value: 'title', hint: 'main menu' },
          { label: town ? 'Back' : 'Break camp', value: null }
        ], true);
        if (!v) break;
        let r = null;
        if (v === 'inspect') await inspect();
        else if (v === 'spells') r = await spells();
        else if (v === 'items') r = await items();
        else if (v === 'order') await order();
        else if (v === 'save') await UI().say(W.Game.save() ? 'You write your names where you will not lose them. (Saved.)' : 'The ink will not take. (Saving is unavailable in this browser.)', 'good');
        else if (v === 'load') {
          const ok = await UI().confirm('Reload Last Save', W.Game.isDirty() ? 'Discard unsaved progress and reload your last save?' : 'Reload your last saved game?');
          if (ok) { campOpen = false; W.Game.quickLoad(); return; }
        } else if (v === 'title') {
          r = await W.Game.confirmReturnToTitle();
        }
        if (r === 'gone') return;
      }
      if (!town) { UI().closePage(); W.Game.refresh(); }
    } finally {
      campOpen = false;
    }
  }
  return { open, sheetHtml, isOpen: () => campOpen, reset() { campOpen = false; } };
})();
