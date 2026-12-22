/* Wizaree — combat balance simulation harness.
   Simulates fights using W.Combat.fight(..., { auto: true, noFlee: true })
   with level-appropriate party gear, matching PLAN.md sections 2 & 7. */
(function (root) {
  const GEAR_BY_TIER = {
    1: [ // Level 1-2 (starting gear + minor upgrades)
      { weapon: 'shortsword', armor: 'leather', shield: 'buckler', helm: 'cap' },
      { weapon: 'mace', armor: 'leather', shield: 'buckler', helm: 'cap' },
      { weapon: 'shortsword', armor: 'leather', shield: null, helm: 'cap' },
      { weapon: 'sling', armor: 'leather', shield: null, helm: 'cap' },
      { weapon: 'sling', armor: 'robes', shield: null, helm: null },
      { weapon: 'sling', armor: 'robes', shield: null, helm: null }
    ],
    2: [ // Level 3-4 (Floor I boss / Floor II start)
      { weapon: 'longsword', armor: 'chain', shield: 'kite', helm: 'helm' },
      { weapon: 'mace', armor: 'chain', shield: 'kite', helm: 'helm' },
      { weapon: 'longsword', armor: 'chain', shield: null, helm: 'cap' },
      { weapon: 'shortbow', armor: 'leather', shield: null, helm: 'cap', trinket: 'knuckle' },
      { weapon: 'mace', armor: 'chain', shield: 'buckler', helm: 'cap' },
      { weapon: 'sling', armor: 'robes', shield: null, helm: 'cap' }
    ],
    3: [ // Level 5-6 (Floor II boss / Floor III start)
      { weapon: 'battleaxe', armor: 'plate', shield: 'kite', helm: 'helm', trinket: 'ring' },
      { weapon: 'aspergil', armor: 'plate', shield: 'kite', helm: 'helm' },
      { weapon: 'longsword', armor: 'chain', shield: null, helm: 'helm' },
      { weapon: 'shortbow', armor: 'tallowed', shield: null, helm: 'cap', trinket: 'knuckle' },
      { weapon: 'flail', armor: 'chain', shield: 'kite', helm: 'cap' },
      { weapon: 'wand', armor: 'robes', shield: null, helm: 'cap' }
    ],
    4: [ // Level 7-8 (Floor III boss / Floor IV start)
      { weapon: 'keensword', armor: 'plate', shield: 'kite', helm: 'helm', trinket: 'ring' },
      { weapon: 'aspergil', armor: 'plate', shield: 'kite', helm: 'helm', trinket: 'ring' },
      { weapon: 'keensword', armor: 'verdigris', shield: null, helm: 'helm' },
      { weapon: 'shortbow', armor: 'tallowed', shield: null, helm: 'cap', trinket: 'knuckle' },
      { weapon: 'flail', armor: 'tallowed', shield: 'kite', helm: 'cap' },
      { weapon: 'wand', armor: 'robes', shield: null, helm: 'cap' }
    ],
    5: [ // Level 9-10 (Floor IV boss / Floor V start)
      { weapon: 'bellblade', armor: 'fplate', shield: 'hward', helm: 'helm', trinket: 'signet' },
      { weapon: 'hammer', armor: 'plate', shield: 'kite', helm: 'helm', trinket: 'ring' },
      { weapon: 'rapier', armor: 'verdigris', shield: null, helm: 'helm', trinket: 'ring' },
      { weapon: 'shortbow', armor: 'tallowed', shield: null, helm: 'cap', trinket: 'knuckle' },
      { weapon: 'flail', armor: 'verdigris', shield: 'kite', helm: 'cap' },
      { weapon: 'wand', armor: 'robes', shield: null, helm: 'cap' }
    ],
    6: [ // Level 11-12 (Floor V boss — Sexton)
      { weapon: 'bellblade', armor: 'fplate', shield: 'hward', helm: 'helm', trinket: 'signet' },
      { weapon: 'hammer', armor: 'plate', shield: 'hward', helm: 'helm', trinket: 'ring' },
      { weapon: 'rapier', armor: 'verdigris', shield: null, helm: 'helm', trinket: 'ring' },
      { weapon: 'echobow', armor: 'shroud', shield: null, helm: 'cowl', trinket: 'knuckle' },
      { weapon: 'crozier', armor: 'verdigris', shield: 'kite', helm: 'cowl', trinket: 'rosary' },
      { weapon: 'hush', armor: 'shroud', shield: null, helm: 'cowl', trinket: 'ring' }
    ]
  };

  function gearTierFor(level) {
    if (level <= 2) return 1;
    if (level <= 4) return 2;
    if (level <= 6) return 3;
    if (level <= 8) return 4;
    if (level <= 10) return 5;
    return 6;
  }

  function makeParty(W, level, tier) {
    const R = W.Rules;
    const gList = GEAR_BY_TIER[tier || gearTierFor(level)];
    return W.DEFAULT_PARTY.map((d, i) => {
      const c = R.newChar(d.name, d.race, d.cls);
      while (c.level < level) R.levelUp(c);
      const eq = gList[i] || {};
      ['weapon', 'armor', 'shield', 'helm', 'trinket'].forEach(slot => {
        if (eq[slot] && R.canUse(c, eq[slot])) c.eq[slot] = eq[slot];
      });
      return c;
    });
  }

  async function trial(W, level, specFn, n, tier) {
    const G = W.Game.G;
    let win = 0, deaths = 0, hpLostPctSum = 0, roundsSum = 0;
    for (let i = 0; i < n; i++) {
      G.party = makeParty(W, level, tier);
      const maxTotal = G.party.reduce((s, c) => s + c.maxhp, 0);
      const r = await W.Combat.fight(specFn(), { auto: true, noFlee: true });
      if (r.result === 'win') win++;
      deaths += G.party.filter(c => c.hp <= 0).length;
      const remTotal = G.party.reduce((s, c) => s + Math.max(0, c.hp), 0);
      hpLostPctSum += (1 - remTotal / maxTotal) * 100;
      roundsSum += r.rounds;
    }
    return {
      winPct: +(100 * win / n).toFixed(1),
      deathsPerFight: +(deaths / n).toFixed(2),
      hpLostPct: +(hpLostPctSum / n).toFixed(1),
      avgRounds: +(roundsSum / n).toFixed(1)
    };
  }

  function floorEncSpec(W, floorIdx) {
    const R = W.Rules, e = R.pick(W.FLOORS[floorIdx].enc);
    return e.map(g => [g[0], g[1] + R.rnd(g[2] - g[1] + 1)]);
  }

  async function runSuite(W, n) {
    n = n || 200;
    const cases = [
      { name: 'Lv 1 vs Floor I randoms',       lv: 1,  tier: 1, spec: () => floorEncSpec(W, 0) },
      { name: 'Lv 3 vs Cellarer (early)',      lv: 3,  tier: 2, spec: () => [['cellarer', 1], ['hollow', 2]] },
      { name: 'Lv 4 vs Cellarer (target)',     lv: 4,  tier: 2, spec: () => [['cellarer', 1], ['hollow', 2]] },
      { name: 'Lv 4 vs Floor II randoms',      lv: 4,  tier: 2, spec: () => floorEncSpec(W, 1) },
      { name: 'Lv 5 vs Bone Prior (early)',    lv: 5,  tier: 3, spec: () => [['prior', 1], ['bone', 3]] },
      { name: 'Lv 6 vs Bone Prior (target)',   lv: 6,  tier: 3, spec: () => [['prior', 1], ['bone', 3]] },
      { name: 'Lv 6 vs Floor III randoms',     lv: 6,  tier: 3, spec: () => floorEncSpec(W, 2) },
      { name: 'Lv 7 vs Sluice ambush',         lv: 7,  tier: 4, spec: () => [['chorister', 4], ['monk', 2]] },
      { name: 'Lv 7 vs Choirmaster (early)',   lv: 7,  tier: 4, spec: () => [['master', 1], ['chorister', 3]] },
      { name: 'Lv 8 vs Choirmaster (target)',  lv: 8,  tier: 4, spec: () => [['master', 1], ['chorister', 3]] },
      { name: 'Lv 8 vs Floor IV randoms',      lv: 8,  tier: 4, spec: () => floorEncSpec(W, 3) },
      { name: 'Lv 9 vs Confession ambush',     lv: 9,  tier: 5, spec: () => [['founder', 3], ['automaton', 1]] },
      { name: 'Lv 9 vs Bellfounder (early)',   lv: 9,  tier: 5, spec: () => [['bellfounder', 1]] },
      { name: 'Lv 10 vs Bellfounder (target)', lv: 10, tier: 5, spec: () => [['bellfounder', 1]] },
      { name: 'Lv 10 vs Floor V randoms',      lv: 10, tier: 5, spec: () => floorEncSpec(W, 4) },
      { name: 'Lv 11 vs Toll Knight ambush',   lv: 11, tier: 6, spec: () => [['knight', 2], ['echo', 2]] },
      { name: 'Lv 11 vs Sexton (early)',       lv: 11, tier: 6, spec: () => [['sexton', 1]] },
      { name: 'Lv 12 vs Sexton (target)',      lv: 12, tier: 6, spec: () => [['sexton', 1]] }
    ];
    const results = [];
    for (const c of cases) {
      const r = await trial(W, c.lv, c.spec, n, c.tier);
      results.push(Object.assign({ name: c.name }, r));
    }
    return results;
  }

  root.WizareeBalance = { trial, runSuite, makeParty, GEAR_BY_TIER };
  if (typeof module !== 'undefined' && module.exports) module.exports = { trial, runSuite, makeParty, GEAR_BY_TIER };
})(typeof window !== 'undefined' ? window : globalThis);
