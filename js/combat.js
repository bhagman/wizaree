/* Wizaree — turn-based combat in the old manner: everyone commits, then the round plays out. */
W.Combat = (function () {
  const R = W.Rules;
  let groups = [], buffs = null, parry = {}, flags = null, auto = false;
  const UI = () => W.UI, P = () => W.Game.G.party;

  const living = g => g.members.filter(m => m.hp > 0);
  const liveGroups = () => groups.filter(g => living(g).length);
  const front = () => P().filter(R.alive).slice(0, 3);
  const inFront = c => front().includes(c);
  const an = n => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n;
  const nm = def => def.boss ? def.n : an(def.n);
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const b = s => '<b>' + UI().esc(s) + '</b>';
  const say = (t, cls, ms) => auto ? Promise.resolve() : UI().say(t, cls, ms);
  const sfx = n => { if (!auto) W.Audio.play(n); };
  function refresh(hot) { if (auto) return; W.World.syncFoes(); UI().foes(groups, hot); UI().roster(); }

  /* ---------- harm and healing ---------- */
  async function hurtPc(c, dmg) {
    c.hp = Math.max(0, c.hp - dmg);
    if (c.sleep > 0) c.sleep = 0;
    if (!auto) UI().pcFx(P().indexOf(c), 'hit');
    if (c.hp <= 0) { c.poison = false; c.sleep = 0; c.stun = 0; sfx('fall'); refresh(); await say(b(c.name) + ' is slain!', 'bad', 700); }
  }
  function healPc(c, amt) {
    const before = c.hp; c.hp = Math.min(c.maxhp, c.hp + amt);
    if (!auto) UI().pcFx(P().indexOf(c), 'heal');
    return c.hp - before;
  }
  /* Effects on allies are shared by spells and items, in and out of combat. Returns a log line. */
  function allyEffect(fx, src, target, bonus) {
    const pw = bonus || 0;
    if (fx === 'heal') {
      if (target.hp <= 0) return b(target.name) + ' is beyond mending.';
      return b(target.name) + ' is mended for ' + healPc(target, R.roll(src.dmg) + pw) + '.';
    }
    if (fx === 'healall') { P().filter(R.alive).forEach(c => healPc(c, R.roll(src.dmg) + pw)); return 'Warmth passes through the whole company.'; }
    if (fx === 'cure') {
      if (target.hp <= 0) return b(target.name) + ' is beyond such help.';
      target.poison = false; target.sleep = 0; target.stun = 0; return b(target.name) + ' is cleansed.';
    }
    if (fx === 'revive') {
      if (target.hp > 0) return b(target.name) + ' is not dead.';
      target.hp = Math.max(1, Math.floor(target.maxhp / 3)); return b(target.name) + ' draws a ragged breath, and lives.';
    }
    return '';
  }

  /* ---------- spells against foes ---------- */
  async function harmFoes(sp, group, pw) {
    const targets = sp.tgt === 'all' ? liveGroups() : [group && living(group).length ? group : liveGroups()[0]];
    for (const g of targets) {
      if (!g) continue;
      const mem = sp.tgt === 'foe' ? living(g).slice(0, 1) : living(g);
      if (sp.only && !sp.only.includes(g.def.type)) { await say('The ' + g.def.pl + ' are unmoved.'); continue; }
      const mult = g.def.resist && sp.elem in g.def.resist ? g.def.resist[sp.elem] : 1;
      let total = 0, kills = 0;
      mem.forEach(m => {
        const d = Math.max(0, Math.round((R.roll(sp.dmg) + pw) * mult));
        total += d; m.hp -= d; m.sleep = 0; if (m.hp <= 0) kills++;
      });
      if (!auto) W.World.foeFx(g, 'hit');
      refresh();
      const what = mem.length > 1 ? mem.length + ' ' + g.def.pl : nm(g.def);
      const tail = kills ? (kills > 1 ? ' ' + kills + ' fall!' : (mem.length > 1 ? ' One falls!' : ' It falls!')) : '';
      await say(mult === 0 ? 'It does nothing to ' + what + '.' : cap(what) + (mem.length > 1 ? ' take ' : ' takes ') + total + ' harm.' + tail, kills ? 'good' : '');
    }
  }

  async function cast(c, id, target, viaItem) {
    const sp = W.SPELLS[id], pw = viaItem ? 2 : R.power(c);
    if (!viaItem) {
      if (c.slots[sp.lv] <= 0) return say(b(c.name) + ' reaches for ' + sp.name + ' and finds nothing there.');
      c.slots[sp.lv]--;
      await say(b(c.name) + ' speaks <em>' + sp.name + '</em>.', '', 380);
    }
    const harm = sp.fx === 'dmg' || sp.fx === 'kill';
    sfx(harm ? (sp.elem === 'fire' ? 'fire' : 'spell') : (sp.fx === 'heal' || sp.fx === 'healall' ? 'heal' : 'spell'));
    if (!auto && harm) UI().flash(sp.elem === 'fire' ? '#ff7a2a' : sp.elem === 'cold' ? '#9fd8ff' : sp.elem === 'holy' ? '#fff3c0' : '#c9b0ff');
    if (sp.fx === 'dmg') return harmFoes(sp, target, pw);
    if (sp.fx === 'kill' || sp.fx === 'sleep') {
      const g = target && target.members && living(target).length ? target : liveGroups()[0];
      if (!g) return;
      if (sp.fx === 'kill') {
        if (!g.def.boss && R.chance(R.clamp(0.75 - g.def.lv * 0.025, 0.2, 0.75))) {
          living(g)[0].hp = 0; if (!auto) W.World.foeFx(g, 'hit'); refresh();
          return say(cap(nm(g.def)) + ' is unmade. Nothing remains.', 'good');
        }
        return harmFoes({ tgt: 'foe', dmg: sp.dmg }, g, pw);
      }
      let n = 0;
      living(g).forEach(m => { if (!g.def.nosleep && R.chance(R.clamp(0.9 - g.def.lv * 0.07, 0.1, 0.9))) { m.sleep = 2 + R.rnd(3); n++; } });
      refresh();
      return say(n ? n + ' of the ' + g.def.pl + ' sink into sleep.' : 'The ' + g.def.pl + ' do not sleep.', n ? 'good' : '');
    }
    if (sp.fx === 'ac') { buffs.ac = Math.max(buffs.ac, sp.amt); return say('The air about the company hardens.', 'good'); }
    if (sp.fx === 'hit') { buffs.hit = Math.max(buffs.hit, sp.amt); return say('Every hand is steadier.', 'good'); }
    if (sp.fx === 'light') { W.Game.addLight(150); return say('A steady light kindles overhead.', 'good'); }
    if (sp.fx === 'ward') { W.Game.G.ward += sp.amt; return say('The company holds fast to what it knows.', 'good'); }
    if (sp.fx === 'recall') {
      if (flags.noFlee) return say('The word will not come. Something here holds you.');
      flags.recall = true; return say('The dark folds, and lets go.', 'good');
    }
    const line = allyEffect(sp.fx, sp, target, pw);
    refresh();
    if (line) return say(line, 'good');
  }

  /* ---------- player commands ---------- */
  async function pickGroup(title) {
    const gs = liveGroups();
    if (gs.length === 1) return gs[0];
    const opts = gs.map(g => ({ label: living(g).length + ' ' + (living(g).length > 1 ? g.def.pl : g.def.n), value: g }));
    const v = await UI().pick(title, 'Which foes?', opts, true, { onFocus: o => UI().foes(groups, o.value) });
    UI().foes(groups);
    return v;
  }
  function pickAlly(title, deadOnly) {
    return UI().pick(title, 'Upon whom?', P().map(c => ({ label: UI().esc(c.name), hint: c.hp <= 0 ? 'dead' : c.hp + '/' + c.maxhp, value: c, disabled: deadOnly ? c.hp > 0 : false })), true);
  }
  function aim(tgt, title, fx) {
    if (tgt === 'foe' || tgt === 'group') return pickGroup(title);
    if (tgt === 'ally') return pickAlly(title, fx === 'revive');
    return Promise.resolve(true);
  }

  async function chooseAction(c, canBack) {
    const w = R.weapon(c), reach = inFront(c) || !!w.ranged;
    const known = R.spells(c).filter(id => W.SPELLS[id].use !== 'camp');
    for (;;) {
      const usable = W.Game.usables(true);
      const v = await UI().pick(UI().esc(c.name), W.CLASSES[c.cls].name + ' &middot; ' + c.hp + '/' + c.maxhp + ' hp', [
        { label: 'Fight', value: 'fight', hint: reach ? w.name : 'out of reach', disabled: !reach },
        { label: 'Spell', value: 'spell', hint: R.slotText(c), disabled: !known.some(id => c.slots[W.SPELLS[id].lv] > 0) },
        { label: 'Parry', value: 'parry' },
        { label: 'Use', value: 'item', hint: usable.length ? '' : 'nothing', disabled: !usable.length },
        { label: 'Flee', value: 'flee', hint: 'the whole company', disabled: !!flags.noFlee }
      ], canBack);
      if (v === null) return 'back';
      if (v === 'parry' || v === 'flee') return { type: v };
      if (v === 'fight') {
        const g = await pickGroup('Fight');
        if (g) return { type: 'fight', group: g };
      } else if (v === 'spell') {
        const id = await UI().pick('Spell', 'Which word?', known.map(k => {
          const s = W.SPELLS[k];
          return { label: s.name + ' <small>' + s.gloss + '</small>', hint: 'c' + s.lv + ' \u00D7' + c.slots[s.lv], value: k, disabled: c.slots[s.lv] <= 0, desc: W.Guide ? W.Guide.spellSummary(k) : s.desc };
        }), true);
        if (!id) continue;
        const t = await aim(W.SPELLS[id].tgt, W.SPELLS[id].name, W.SPELLS[id].fx);
        if (t) return { type: 'spell', spell: id, target: t };
      } else if (v === 'item') {
        const id = await UI().pick('Use', 'From the pack', usable.map(u => ({ label: W.ITEMS[u.id].name, hint: '\u00D7' + u.n, value: u.id, desc: W.ITEMS[u.id].note || R.describe(u.id) })), true);
        if (!id) continue;
        const it = W.ITEMS[id];
        const t = await aim(it.tgt, it.name, it.fx);
        if (t) return { type: 'item', item: id, target: t };
      }
    }
  }

  function autoAction(c) {
    const hurt = P().filter(R.alive).sort((x, y) => x.hp / x.maxhp - y.hp / y.maxhp)[0];
    const has = id => R.spells(c).includes(id) && c.slots[W.SPELLS[id].lv] > 0;
    const big = liveGroups().slice().sort((x, y) => living(y).length - living(x).length)[0];
    const many = liveGroups().reduce((n, g) => n + living(g).length, 0);
    if (hurt && hurt.hp / hurt.maxhp < 0.45) {
      for (const id of ['sanavast', 'sanamagna', 'sana']) if (has(id)) return { type: 'spell', spell: id, target: hurt };
    }
    for (const id of ['tempesta', 'embravast', 'gelu', 'ira', 'embra']) {
      if (has(id) && (many > 1 || W.SPELLS[id].tgt === 'foe' || big.def.boss)) return { type: 'spell', spell: id, target: big };
    }
    if (inFront(c) || R.weapon(c).ranged) return { type: 'fight', group: big };
    return { type: 'parry' };
  }

  async function command() {
    const order = P().filter(R.able), acts = new Map();
    let k = 0;
    while (k < order.length) {
      const c = order[k];
      if (auto) { acts.set(c, autoAction(c)); k++; continue; }
      UI().roster(P().indexOf(c));
      const a = await chooseAction(c, k > 0);
      if (a === 'back') { k = Math.max(0, k - 1); continue; }
      if (a.type === 'flee') { UI().roster(); return 'flee'; }
      acts.set(c, a); k++;
    }
    if (!auto) UI().roster();
    return acts;
  }

  /* ---------- resolving actions ---------- */
  async function pcFight(c, group) {
    let g = group && living(group).length ? group : liveGroups()[0];
    if (!g) return;
    const w = R.weapon(c), n = R.swings(c), att = R.toHit(c) + buffs.hit;
    let hits = 0, total = 0, kills = 0, crit = false;
    for (let s = 0; s < n; s++) {
      const m = living(g)[0]; if (!m) break;
      if (!R.chance(m.sleep > 0 ? 0.95 : R.hitChance(att, g.def.ac))) continue;
      let d = R.roll(w.dmg) + R.dmgBonus(c);
      if (w.bane && w.bane.includes(g.def.type)) d *= 2;
      if (R.chance(R.critChance(c))) { d *= 2; crit = true; }
      if (m.sleep > 0) { d = Math.round(d * 1.5); m.sleep = 0; }
      d = Math.max(1, d); m.hp -= d; hits++; total += d; if (m.hp <= 0) kills++;
    }
    if (!auto) { if (hits) W.World.foeFx(g, 'hit'); sfx(hits ? (crit ? 'crit' : 'hit') : 'miss'); }
    refresh();
    const head = b(c.name) + ' ' + w.verb + ' ' + nm(g.def);
    if (!hits) return say(head + ' \u2014 and misses.');
    return say(head + ' \u2014 ' + (hits > 1 ? hits + ' hits, ' : '') + (crit ? 'a telling blow, ' : '') + total + ' harm.' + (kills ? (kills > 1 ? ' ' + kills + ' fall!' : ' It falls!') : ''), kills ? 'good' : '');
  }

  async function pcAct(c, a) {
    if (!R.able(c) || a.type === 'parry') return;
    if (a.type === 'fight') return pcFight(c, a.group);
    if (a.type === 'spell') return cast(c, a.spell, a.target);
    if (a.type === 'item') {
      if (!W.Game.take(a.item)) return say(b(c.name) + ' rummages in the pack and comes up empty.');
      const it = W.ITEMS[a.item];
      await say(b(c.name) + ' uses the ' + it.name + '.', '', 380);
      if (it.fx === 'spell') return cast(c, it.spell, a.target, true);
      if (it.fx === 'light') { W.Game.addLight(it.amt); return say('The torch catches.', 'good'); }
      if (it.fx === 'ward') { W.Game.G.ward += it.amt; return say('Wax in every ear. The world goes soft and far.', 'good'); }
      if (it.fx === 'recall') { if (flags.noFlee) return say('The thread goes slack. Something here holds you.'); flags.recall = true; return say('You follow the thread, hand over hand.', 'good'); }
      sfx('heal');
      const line = allyEffect(it.fx, it, a.target, 0);
      refresh();
      if (line) return say(line, 'good');
    }
  }

  async function afflict(c, eff) {
    if (!eff || c.hp <= 0) return;
    if (eff.poison && !c.poison && R.chance(eff.poison)) { c.poison = true; await say(b(c.name) + ' is poisoned!', 'bad', 420); }
    if (eff.stun && c.stun <= 0 && R.chance(eff.stun)) { c.stun = 2; await say(b(c.name) + ' is stunned!', 'bad', 420); }
    if (eff.forget && R.chance(eff.forget) && R.forget(c)) await say(b(c.name) + ' forgets a spell. The word is simply gone.', 'bad', 420);
  }

  async function foeAct(g, m) {
    if (m.hp <= 0) return;
    if (m.sleep > 0) { m.sleep--; return; }
    const alive = P().filter(R.alive);
    if (!alive.length) return;
    const def = g.def, who = cap(nm(def));
    const sp = (def.cast || []).find(s => R.chance(s.p));
    if (sp) {
      if (!auto) { W.World.foeFx(g, 'cast'); if (sp.toll) { W.Audio.play('bell'); UI().toll(); } else sfx('spell'); }
      const victims = sp.tgt === 'all' ? alive : [R.pick(alive)];
      await say(who + ' ' + sp.text + (sp.tgt === 'one' ? ' ' + b(victims[0].name) : '') + '.', 'bad', 480);
      for (const c of victims) {
        if (c.hp <= 0) continue;
        if (sp.dmg) { const d = R.roll(sp.dmg); if (sp.tgt === 'one') await say(b(c.name) + ' takes ' + d + ' harm.', '', 300); await hurtPc(c, d); }
        if (sp.forget) { if (R.forget(c)) await say(b(c.name) + ' forgets a spell. The word is simply gone.', 'bad', 420); else await say(b(c.name) + ' holds on to what they know.', '', 300); }
        await afflict(c, { stun: sp.stun, forget: sp.forgetAll });
      }
      return refresh();
    }
    const fr = front();
    const c = fr.length && R.chance(0.85) ? R.pick(fr) : R.pick(alive);
    const ac = R.ac(c) - buffs.ac - (parry.has(c) ? 2 : 0);
    let hits = 0, total = 0;
    def.atk.forEach(d => { if (R.chance(c.sleep > 0 || c.stun > 0 ? 0.95 : R.hitChance(def.lv + 1, ac))) { hits++; total += R.roll(d); } });
    if (!auto) { W.World.foeFx(g, 'lunge'); sfx(hits ? 'hurt' : 'miss'); }
    if (!hits) return say(who + ' ' + def.verb + ' ' + b(c.name) + ' \u2014 and misses.', '', 380);
    await say(who + ' ' + def.verb + ' ' + b(c.name) + ' \u2014 ' + total + ' harm.', 'bad', 420);
    await hurtPc(c, total);
    for (let i = 0; i < hits; i++) await afflict(c, def.onHit);
    refresh();
  }

  /* ---------- the fight ---------- */
  async function fight(spec, opts) {
    opts = opts || {}; auto = !!opts.auto;
    const G = W.Game.G;
    groups = spec.map(s => ({ def: W.MONSTERS[s[0]], id: s[0], members: Array.from({ length: s[1] }, () => ({ hp: R.roll(W.MONSTERS[s[0]].hp), sleep: 0 })) }));
    buffs = { ac: 0, hit: 0 }; flags = { noFlee: !!opts.noFlee, recall: false };
    let xp = 0, gold = 0;
    groups.forEach(g => { xp += g.def.xp * g.members.length; g.members.forEach(() => { gold += g.def.gold[0] + R.rnd(g.def.gold[1] - g.def.gold[0] + 1); }); });
    if (!auto) {
      W.Audio.play('encounter'); UI().shake(); W.World.showFoes(groups); UI().foes(groups); UI().roster();
      await say(opts.intro || ('Out of the dark: ' + groups.map(g => g.members.length > 1 ? g.members.length + ' ' + g.def.pl : nm(g.def)).join(', ') + '.'), 'bad', 700);
    }
    let free = null;
    if (!opts.noFlee && !auto) {
      const r = Math.random();
      if (r < 0.12) { free = 'party'; await say('They have not seen you. The company strikes first!', 'good'); }
      else if (r < 0.22) { free = 'foes'; await say('The company is taken by surprise!', 'bad'); }
    }
    let result = null, rounds = 0;
    while (!result) {
      rounds++; parry = new Set();
      let acts = new Map();
      if (free !== 'foes') {
        const able = P().filter(R.able);
        if (!able.length) await say('The company is helpless!', 'bad');
        else {
          const r = await command();
          if (r === 'flee') {
            const agi = able.reduce((s, c) => s + R.stat(c, 'agi'), 0) / able.length;
            if (R.chance(R.clamp(0.55 + (agi - 10) * 0.03, 0.25, 0.9))) { await say('The company runs, and is not followed.'); result = 'fled'; break; }
            await say('There is no way past them!', 'bad');
          } else acts = r;
        }
      }
      acts.forEach((a, c) => { if (a.type === 'parry') parry.add(c); });
      const turn = [];
      acts.forEach((a, c) => turn.push({ c, a, init: R.rnd(10) + R.bonus(R.stat(c, 'agi')) * 2 + 2 }));
      if (free !== 'party') groups.forEach(g => g.members.forEach(m => { if (m.hp > 0) turn.push({ g, m, init: R.rnd(10) + Math.floor(g.def.lv / 4) }); }));
      free = null;
      turn.sort((x, y) => y.init - x.init);
      for (const t of turn) {
        if (t.c) await pcAct(t.c, t.a); else await foeAct(t.g, t.m);
        if (flags.recall) { result = 'recall'; break; }
        if (!liveGroups().length) { result = 'win'; break; }
        if (!P().some(R.alive)) { result = 'lost'; break; }
      }
      if (result) break;
      for (const c of P()) {
        if (c.hp <= 0) continue;
        if (c.stun > 0) c.stun--;
        if (c.sleep > 0) c.sleep--;
        if (c.poison) { await say(b(c.name) + ' shudders as the venom works.', 'bad', 300); await hurtPc(c, 1 + R.rnd(2 + G.floor)); }
      }
      if (!P().some(R.alive)) result = 'lost';
      refresh();
      if (rounds > 200) result = 'fled';
    }
    P().forEach(c => { c.sleep = 0; c.stun = 0; });
    if (!auto) { await UI().pause(result === 'win' ? 350 : 100); W.World.clearFoes(); UI().foes(null); }
    if (result === 'win') {
      const alive = P().filter(R.alive), each = Math.floor(xp / alive.length);
      alive.forEach(c => { c.xp += each; });
      G.gold += gold; G.kills += spec.reduce((n, s) => n + s[1], 0);
      if (!auto) {
        W.Audio.play('win');
        await say('The way is clear. Each survivor earns ' + each + ' experience' + (gold ? ', and the company finds ' + gold + ' gold.' : '.'), 'gold', 600);
        if (alive.some(R.canLevel)) await say('Someone has learned enough to advance. Rest at an inn.', 'good', 400);
      }
    }
    if (!auto) { UI().roster(); UI().idle(); }
    auto = false;
    return { result, rounds, xp, gold };
  }

  function abort() { groups = []; buffs = null; flags = null; parry = {}; auto = false; }

  return { fight, allyEffect, abort, get active() { return !!buffs && groups.length > 0 && liveGroups().length > 0; } };
})();
