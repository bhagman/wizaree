/* Wizaree — character rules: dice, stats, spell slots, levelling. */
W.Rules = (function () {
  const rnd = n => Math.floor(Math.random() * n);
  const roll = d => { let t = d[2] || 0; for (let i = 0; i < d[0]; i++) t += 1 + rnd(d[1]); return t; };
  const pick = a => a[rnd(a.length)];
  const chance = p => Math.random() < p;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dice = d => d[0] + 'd' + d[1] + (d[2] ? '+' + d[2] : '');

  function rollStats(race, cls) {
    const s = Object.assign({}, W.RACES[race].base), primes = W.CLASSES[cls].primes;
    let pts = 7 + rnd(4); if (chance(0.1)) pts += 6; if (chance(0.02)) pts += 6;
    let guard = 200;
    while (pts > 0 && guard-- > 0) {
      const k = chance(0.65) ? pick(primes) : pick(W.STATS);
      if (s[k] < 18) { s[k]++; pts--; }
    }
    return s;
  }
  const KIT = { F: ['shortsword', 'leather'], L: ['mace', 'leather'], S: ['shortsword', 'robes'], T: ['sling', 'leather'], P: ['sling', 'robes'], M: ['sling', 'robes'] };
  function newChar(name, race, cls) {
    const c = { name, race, cls, level: 1, xp: 0, stats: rollStats(race, cls), hp: 1, maxhp: 1, poison: false, sleep: 0, stun: 0,
      eq: { weapon: null, armor: null, shield: null, helm: null, trinket: null }, slots: [0, 0, 0, 0, 0] };
    c.eq.weapon = KIT[cls][0]; c.eq.armor = KIT[cls][1];
    c.maxhp = c.hp = W.CLASSES[cls].hd + vitHp(c) + 3;
    refill(c);
    return c;
  }

  const item = (c, slot) => c.eq[slot] ? W.ITEMS[c.eq[slot]] : null;
  function stat(c, k) {
    let v = c.stats[k];
    Object.keys(c.eq).forEach(s => { const it = item(c, s); if (it && it[k]) v += it[k]; });
    return v;
  }
  const bonus = v => v >= 18 ? 3 : v >= 17 ? 2 : v >= 15 ? 1 : v <= 5 ? -1 : 0;
  const vitHp = c => bonus(stat(c, 'vit'));
  function ac(c) {
    let v = 10 - Math.max(0, bonus(stat(c, 'agi')));
    Object.keys(c.eq).forEach(s => { const it = item(c, s); if (it && it.ac) v -= it.ac; });
    return v;
  }
  const weapon = c => item(c, 'weapon') || { name: 'bare hands', dmg: [1, 2, 0], verb: 'strikes at' };
  function toHit(c) {
    const w = weapon(c);
    return Math.floor(c.level * W.CLASSES[c.cls].hit) + bonus(stat(c, w.ranged ? 'agi' : 'str')) + (w.hit || 0);
  }
  const dmgBonus = c => weapon(c).ranged ? 0 : Math.max(0, bonus(stat(c, 'str')));
  function swings(c) {
    if (c.cls === 'F') return 1 + Math.floor(c.level / 5);
    if (c.cls === 'L' || c.cls === 'S') return 1 + Math.floor(c.level / 7);
    return 1 + (c.cls === 'T' && c.level >= 9 ? 1 : 0);
  }
  const critChance = c => (stat(c, 'luk') / 2 + (weapon(c).crit || 0) + (c.cls === 'T' ? 8 : 0)) / 100;
  const hitChance = (att, targetAc) => clamp(40 + 4 * att + 4 * targetAc, 8, 95) / 100;
  function power(c) {
    let p = Math.floor(casterLevel(c) / 3);
    Object.keys(c.eq).forEach(s => { const it = item(c, s); if (it && it.power) p += it.power; });
    return p;
  }
  const quiet = c => Object.keys(c.eq).some(s => { const it = item(c, s); return it && it.quiet; });

  /* ---------- spells ---------- */
  function casterLevel(c) { const k = W.CLASSES[c.cls]; return k.school ? Math.max(0, c.level - k.lag) : 0; }
  function maxSlots(c, lv) {
    const cl = casterLevel(c); if (!cl || cl < 2 * lv - 1) return 0;
    const k = W.CLASSES[c.cls], prime = k.school === 'M' ? 'iq' : 'pie';
    return clamp(cl - 2 * lv + 2 + (lv === 1 && stat(c, prime) >= 16 ? 1 : 0), 0, 9);
  }
  function refill(c) { for (let lv = 1; lv <= 4; lv++) c.slots[lv] = maxSlots(c, lv); }
  function spells(c) {
    const k = W.CLASSES[c.cls]; if (!k.school) return [];
    return Object.keys(W.SPELLS).filter(id => W.SPELLS[id].school === k.school && maxSlots(c, W.SPELLS[id].lv) > 0);
  }
  function slotText(c) {
    const out = []; for (let lv = 1; lv <= 4; lv++) if (maxSlots(c, lv)) out.push(c.slots[lv]);
    return out.length ? '\u2726 ' + out.join('\u00B7') : '';
  }
  /* The Bell's forgetting: lose one memorised spell, highest circle first. Returns true if something was lost. */
  function forget(c) {
    if (quiet(c)) return false;
    for (let lv = 4; lv >= 1; lv--) if (c.slots[lv] > 0) { c.slots[lv]--; return true; }
    return false;
  }

  /* ---------- levels ---------- */
  const xpFor = lv => W.XP_TABLE[lv] || Infinity;
  const canLevel = c => c.hp > 0 && c.level < W.MAX_LEVEL && c.xp >= xpFor(c.level + 1);
  function levelUp(c) {
    c.level++;
    const gains = [];
    W.STATS.forEach(k => {
      const p = W.CLASSES[c.cls].primes.includes(k) ? 0.5 : 0.22;
      if (c.stats[k] < 18 && chance(p)) { c.stats[k]++; gains.push(W.STAT_NAMES[k]); }
    });
    const hp = Math.max(2, 1 + rnd(W.CLASSES[c.cls].hd) + vitHp(c) + (c.cls === 'M' ? 1 : 0));
    c.maxhp += hp; c.hp = c.maxhp;
    const before = spells(c).length; refill(c);
    return { hp, gains, newSpells: spells(c).length > before };
  }

  const alive = c => c.hp > 0;
  const able = c => c.hp > 0 && c.sleep <= 0 && c.stun <= 0;
  const canUse = (c, id) => { const it = W.ITEMS[id]; return !!it && !!it.cls && it.cls.includes(c.cls); };
  function describe(id) {
    const it = W.ITEMS[id], bits = [];
    if (it.dmg && it.type === 'weapon') bits.push(dice(it.dmg) + (it.ranged ? ' ranged' : ''));
    if (it.hit) bits.push('+' + it.hit + ' hit');
    if (it.ac) bits.push('ac \u2212' + it.ac);
    if (it.note) bits.push(it.note);
    return bits.join(', ');
  }

  return { rnd, roll, pick, chance, clamp, dice, rollStats, newChar, stat, bonus, ac, weapon, toHit, dmgBonus, swings, critChance, hitChance, power, quiet,
    casterLevel, maxSlots, refill, spells, slotText, forget, xpFor, canLevel, levelUp, alive, able, canUse, describe };
})();
