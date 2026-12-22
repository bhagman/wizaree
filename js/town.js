/* Wizaree — Hollowmere: the town hub and its services. */
W.Town = (function () {
  const R = W.Rules, UI = W.UI, e = s => UI.esc(s);
  const g = () => W.Game.G;
  const stage = () => ['boss0', 'boss1', 'boss2', 'boss3'].filter(k => g().flags[k]).length;
  const show = (kicker, title, paras, extra) => UI.page({ kicker, title, html: UI.prose(paras) + (extra || '') });

  const RUMOURS = [
    'Not every wall in the cellars is a wall. Face one that sounds wrong and search it.',
    'The first three in marching order stand in front. Those behind need a sling, a bow or a spell to reach anything.',
    'Put them to sleep first. SOMNA, and then steel. A sleeping thing is struck harder.',
    'Have your thief look a chest over before anyone lifts the lid.',
    'The dead do not sleep. Blessed water scours them, and so does a priest&rsquo;s EXORA.',
    'What you learn below counts for nothing until you have slept on it. Rest here to advance.',
    'The old Cellarer went down sixty years ago. They say he is still on duty.',
    'There is a ratcatcher lost in the cellars. His girl keeps the chandlery. She asks after him, on the days she remembers to.',
    'Below the ossuary the Bell is near enough to steal a spell right out of your head. Beeswax stops the ears, or a priest&rsquo;s MEMORIA.',
    'There are rooms below where no torchlight carries without a fresh pitch torch or LUMEN.'
  ];

  function hubParas() {
    const f = g().flags, p = [
      'Hollowmere stands with its back to the mere and its face to the abbey ruins. The market is open, though half the stalls are empty and nobody can say whose they were.',
      'A woman at the well has stopped with the bucket half raised. She stands so for some time, trying to think what she came for.'
    ];
    if (f.ending === 'names') {
      p[0] = 'Hollowmere stands at the edge of the mere, and beside the market cross a new timber frame holds a recast tenor bell, quiet until All Souls.';
      p[1] = 'Every morning someone chalks another name upon the well-head, and the children know whose stalls were empty and why.';
    } else if (f.ending === 'silence') {
      p[0] = 'Hollowmere is loud with grief and remembering. Doors that stood shut for sixty years stand open, and half the town wears black.';
      p[1] = 'At dusk no bell rings beneath the abbey. The quiet hurts, and nobody wishes it away.';
    } else if (f.ending === 'mercy') {
      p[0] = 'Hollowmere is a decent place and a quiet one, set beside a calm mere under old stone arches. Nobody wonders why the arches are broken.';
      p[1] = 'A woman at the well draws her bucket and goes home smiling. She cannot think of a single thing she has lost.';
    } else if (f.ended === 2) {
      p[1] = 'There are names chalked on the well-head now, more of them each morning. Nobody has washed them off.';
    }
    if (f.tam === 'home' && f.ending !== 'mercy') p.push('An old man with a wicker cage nods to you from the chandler&rsquo;s doorway. He knows who he is.');
    if ((f.lift2 || f.lift4) && f.ending !== 'mercy') p.push('In the abbey yard, the brothers&rsquo; lift cage hangs ready over the black shaft.');
    return p;
  }

  async function rest(full) {
    g().party.forEach(c => { if (c.hp <= 0) return; if (full) { c.hp = c.maxhp; c.poison = false; } R.refill(c); });
    W.Audio.play('heal'); UI.roster();
    await UI.say(full ? 'A bed, a fire, and a door that bolts. Wounds are mended and every spell is ready again.' : 'Straw, and the smell of horses. You are no less hurt, but every spell is ready again.', 'good', 600);
    for (const c of g().party) while (R.canLevel(c)) {
      const r = R.levelUp(c); W.Audio.play('level'); UI.roster();
      await UI.say('<b>' + e(c.name) + '</b> reaches level ' + c.level + ': +' + r.hp + ' hit points' + (r.gains.length ? ', ' + r.gains.join(', ') + ' improved' : '') + (r.newSpells ? ', and new spells' : '') + '.', 'gold', 800);
    }
    W.Game.save();
  }
  async function inn() {
    for (;;) {
      const cost = 3 * g().party.filter(R.alive).reduce((n, c) => n + c.level, 0);
      show('the inn', 'The Drowned Lamb', ['The landlord cannot tell you how the house came by its name. The sign shows a lamb, in water, and has done since before his father&rsquo;s time.',
        'There are beds, and there is the stable. The dead cannot be rested; take them to the Almonry.']);
      const v = await UI.pick('The Drowned Lamb', g().gold + ' gold', [
        { label: 'Take rooms', value: 'room', hint: cost + ' gold', disabled: g().gold < cost },
        { label: 'Sleep in the stable', value: 'stable', hint: 'free' },
        { label: 'Listen to the talk', value: 'talk' }, { label: 'Leave', value: null }
      ], true);
      if (!v) return;
      if (v === 'talk') { await UI.say('&ldquo;' + RUMOURS[g().rumor++ % RUMOURS.length] + '&rdquo;', 'lore', 1500); continue; }
      if (v === 'room') g().gold -= cost;
      await rest(v === 'room');
    }
  }

  function goodsHtml(ids, sell) {
    return '<table class="goods">' + ids.map(id => {
      const it = W.ITEMS[id];
      return '<tr><td>' + it.name + '</td><td class="no">' + R.describe(id) + (it.cls && it.cls.length < 6 ? ' &middot; ' + it.cls.split('').join(' ') : '') + '</td><td>' + (sell ? Math.floor(it.price / 2) : it.price) + '</td></tr>';
    }).join('') + '</table><div class="prose plain"><p><small>F fighter &middot; L templar &middot; S spellblade &middot; T thief &middot; P priest &middot; M mage</small></p></div>';
  }
  async function buy(kind, types) {
    const ids = W.STOCK.filter(s => s[1] <= stage() && types.includes(W.ITEMS[s[0]].type)).map(s => s[0]);
    let at = 0;
    for (;;) {
      UI.page({ kicker: 'the chandlery', title: kind, html: goodsHtml(ids) });
      const id = await UI.pick(kind, g().gold + ' gold', ids.map(i => ({ label: W.ITEMS[i].name, hint: W.ITEMS[i].price + '', value: i, disabled: g().gold < W.ITEMS[i].price })), true, { start: at });
      if (!id) return;
      at = ids.indexOf(id);
      if (!W.Game.give(id)) { await UI.say('The pack will hold no more.', 'bad'); continue; }
      g().gold -= W.ITEMS[id].price; W.Audio.play('coin');
      UI.log('Bought: ' + W.ITEMS[id].name + '. It is in the pack.', 'gold');
    }
  }
  async function sell() {
    for (;;) {
      const list = W.Game.counts(it => it.type !== 'quest' && it.price);
      if (!list.length) { await UI.say('You have nothing she would buy.'); return; }
      UI.page({ kicker: 'the chandlery', title: 'To Sell', html: goodsHtml(list.map(i => i.id), true) });
      const id = await UI.pick('Sell', g().gold + ' gold', list.map(i => ({ label: W.ITEMS[i.id].name + (i.n > 1 ? ' \u00D7' + i.n : ''), hint: Math.floor(W.ITEMS[i.id].price / 2) + '', value: i.id })), true);
      if (!id) return;
      W.Game.take(id); g().gold += Math.floor(W.ITEMS[id].price / 2); W.Audio.play('coin');
      UI.log('Sold: ' + W.ITEMS[id].name + '.', 'gold');
    }
  }
  async function shop() {
    const f = g().flags;
    if (f.tam === 'home' && !f.bessGift) {
      f.bessGift = 1; W.Game.give('greater'); W.Game.give('greater');
      show('the chandlery', 'Wherry&rsquo;s', ['<span class="said">&ldquo;He came in at the door saying his own name,&rdquo;</span> says Bess Wherry. <span class="said">&ldquo;I had not known I was missing anyone. Then there he was, and I had been missing him for a year.&rdquo;</span>',
        'She will not hear of payment for the two <em>Greater Draughts</em> she puts into your hands.']);
      await UI.cont('Wherry&rsquo;s');
    }
    for (;;) {
      show('the chandlery', 'Wherry&rsquo;s', ['Tallow, rope, lamp-oil, and behind the counter the things people going below ask for. Bess Wherry keeps a slate by the till with her own name on it.',
        'What you buy goes into the pack. Arm yourselves from <em>The Company</em>.']);
      const v = await UI.pick('Wherry&rsquo;s', g().gold + ' gold', [
        { label: 'Weapons', value: 'w' }, { label: 'Armour', value: 'a' }, { label: 'Provisions', value: 'p' },
        { label: 'Sell', value: 's' }, { label: 'Leave', value: null }
      ], true);
      if (!v) return;
      if (v === 'w') await buy('Weapons', ['weapon']);
      else if (v === 'a') await buy('Armour', ['armor', 'shield', 'helm', 'trinket']);
      else if (v === 'p') await buy('Provisions', ['use']);
      else await sell();
    }
  }

  async function almonry() {
    for (;;) {
      show('the almonry', 'St Ansel&rsquo;s Almonry', ['All that is left of the abbey above ground: one lay brother, a row of cots, and a shelf of bottles.',
        '<span class="said">&ldquo;I can call back the lately dead, if they are brought to me whole. It costs what it costs.&rdquo;</span>']);
      const sick = g().party.filter(c => c.hp > 0 && c.poison).length;
      const opts = g().party.filter(c => c.hp <= 0).map(c => ({ label: 'Raise ' + e(c.name), hint: 60 * c.level + ' gold', value: c, disabled: g().gold < 60 * c.level }));
      opts.push({ label: 'Draw out poison', value: 'cure', hint: sick ? '15 gold' : 'none poisoned', disabled: !sick || g().gold < 15 });
      opts.push({ label: 'Leave', value: null });
      const v = await UI.pick('The Almonry', g().gold + ' gold', opts, true);
      if (!v) return;
      W.Audio.play('heal');
      if (v === 'cure') { g().gold -= 15; g().party.forEach(c => { c.poison = false; }); await UI.say('A bitter cup for each. The venom is drawn.', 'good'); }
      else { g().gold -= 60 * v.level; v.hp = v.maxhp; R.refill(v); await UI.say('<b>' + e(v.name) + '</b> opens their eyes, and asks what day it is.', 'good', 700); }
      UI.roster(); W.Game.save();
    }
  }

  async function pay(flag, amt, line) {
    if (g().flags[flag]) return;
    g().flags[flag] = 1; g().gold += amt; W.Audio.play('coin');
    await UI.say(line + ' <b>' + amt + ' gold.</b>', 'gold', 1000);
  }
  async function reeve() {
    const f = g().flags;
    let p;
    if (f.ending === 'mercy') {
      p = ['The Reeve sits at a clean desk. His ledger is closed, and he looks rested for the first time since you met him.',
        '<span class="said">&ldquo;Good day,&rdquo; he says pleasantly. &ldquo;You look like travellers. Have we business together? I seem to have mislaid my notes.&rdquo;</span>'];
    } else if (f.ending === 'silence') {
      p = ['The Reeve sits with his grandfather&rsquo;s ledger open before him, writing steadily in a new hand.',
        '<span class="said">&ldquo;It is hard to bear,&rdquo; he says, without raising his eyes. &ldquo;Half the town has been weeping since sundown. And yet &mdash; it is ours to bear. You did what no one here had the courage to do.&rdquo;</span>'];
    } else if (f.ending === 'names') {
      p = ['The Reeve stands by the window, watching the carpenters finish the bell-frame above the market cross.',
        '<span class="said">&ldquo;Four hundred and eleven strokes on All Souls,&rdquo; he says quietly. &ldquo;And the Roll read out to every one of them. My grandfather&rsquo;s name goes into the book beside theirs, with the truth of what he did. Thank you &mdash; and I will not forget your names.&rdquo;</span>'];
    } else if (W.Game.has('confession') || f.boss3) {
      p = [];
      if (W.Game.has('confession')) {
        p.push('He unfolds the Abbot&rsquo;s single page and reads it twice, his face going the colour of ash.',
          '<span class="said">&ldquo;My grandfather. The council. And the sluice barred so the abbey could keep its cellars dry.&rdquo;</span> He folds the page again and hands it back to you. <span class="said">&ldquo;Keep this. Carry it all the way to the Bell, whatever you mean to do there.&rdquo;</span>');
      } else {
        p.push('<span class="said">&ldquo;The foundry, still burning after sixty years, and its bronze engine laid to rest.&rdquo;</span>');
      }
      p.push('<span class="said">&ldquo;Only the belfry lies beneath you now. Whatever is ringing &mdash; whoever is ringing it &mdash; end it.&rdquo;</span>');
    } else if (f.boss2) {
      p = ['<span class="said">&ldquo;You drained the cloister, and put the choir to rest.&rdquo;</span> The Reeve lays his pen down. <span class="said">&ldquo;My clerks felt the floor warm beneath the yard this morning. The old abbey foundry lies beneath the cloister. Go down, and find what is still burning there.&rdquo;</span>'];
    } else if (f.ended === 2) {
      f.stair2Open = 1;
      p = ['The Reeve has the Roll open on his table, and a clerk copying it out fair.',
        '<span class="said">&ldquo;My grandfather was Reeve in the year of the flood. I had always been told he was a careful man.&rdquo;</span> He looks up. <span class="said">&ldquo;The mere dropped two feet in the night. The stair beneath the ossuary should be passable now. Go down into the cloister, and find what is ringing.&rdquo;</span>'];
    } else if (f.ended === 1) {
      p = ['<span class="said">&ldquo;Flooded, beneath the Prior?&rdquo;</span> The Reeve frowns out toward the mere. <span class="said">&ldquo;The water has fallen a span since dusk &mdash; you might get down the stair now if you dare it. Though Sister Orrin was right about that Roll. Do not leave those names in the dark.&rdquo;</span>'];
    } else if (W.Game.has('roll')) {
      p = ['He reads the first dozen names with his lips moving.',
        '<span class="said">&ldquo;Low Row. There is no Low Row in Hollowmere.&rdquo;</span> He goes to the window, and looks for a long time at the place where the mere comes in among the houses. <span class="said">&ldquo;Find where the stair goes, past that Prior. Then come and read me the rest.&rdquo;</span>'];
    } else if (f.boss0) {
      p = ['<span class="said">&ldquo;Hob Atwell.&rdquo;</span> The Reeve turns the name over. <span class="said">&ldquo;There are Atwells in the churchyard. I never heard there was a living one.&rdquo;</span>',
        '<span class="said">&ldquo;Then the low gate is open. Go on down. Whatever is rung, it is rung from below the bones.&rdquo;</span>'];
    } else {
      p = ['The Reeve is a tired man with ink on his cuffs and a ledger in which he has written, at the top of every page, his own name and office.',
        '<span class="said">&ldquo;Every dusk a bell tolls under the abbey, and every morning this town knows a little less. I have sent three companies down that stair. I have their names here, somewhere.&rdquo;</span>',
        '<span class="said">&ldquo;Find what is ringing. The purse is yours in parts, as you go. There is an old Cellarer down there who lets no one by; begin with him.&rdquo;</span>'];
    }
    show('the reeve&rsquo;s hall', 'The Reeve', p);
    await UI.cont('The Reeve');
    if (f.boss0) await pay('paid0', 150, 'He counts out the first part of the purse:');
    if (f.boss1) await pay('paid1', 300, '&ldquo;The Prior, too? Then this is owed.&rdquo;');
    if (f.boss2) await pay('paid2', 500, '&ldquo;For the cloister, and the choir laid to rest.&rdquo; He counts out:');
    if (f.boss3) await pay('paid3', 900, '&ldquo;For the foundry, and the road to the belfry.&rdquo; He pushes a heavy purse across the table:');
    W.Game.save();
  }

  async function descend() {
    if (!g().party.some(R.alive)) { await UI.say('There is no one fit to go below.', 'bad'); return false; }
    const s = W.FLOORS[0].start;
    W.Audio.play('stairs');
    W.Game.enter(0, s.x, s.y, s.dir);
    if (!g().flags.arrived0) { g().flags.arrived0 = 1; await W.Story.arrive[0](); }
    return true;
  }

  async function lift() {
    if (!g().party.some(R.alive)) { await UI.say('There is no one fit to go below.', 'bad'); return false; }
    const f = g().flags, stops = [];
    if (f.lift2) stops.push({ label: 'Floor III &mdash; The Drowned Cloister', value: 2 });
    if (f.lift4) stops.push({ label: 'Floor V &mdash; The Belfry Below', value: 4 });
    if (!stops.length) return false;
    let target = stops[0].value;
    if (stops.length > 1) {
      show('the abbey yard', 'The Abbey Lift', ['The iron cage hangs over the black shaft, grease still fresh on the windlass brake.']);
      target = await UI.pick('The Abbey Lift', 'Descend to which floor?', stops, true);
      if (target == null) return false;
    }
    const L = W.FLOORS[target].lift;
    W.Audio.play('wheel');
    W.Game.enter(target, L.x, L.y, L.dir);
    await UI.say('The cage groans down through the dark and settles on the flagstones.', 'lore', 600);
    return true;
  }

  async function run() {
    g().inTown = true;
    W.Audio.ambient(null); W.World.clearFoes(); UI.foes(null); UI.title(false);
    W.Game.save();
    for (;;) {
      show('a town on the mere', 'Hollowmere', hubParas()); W.Game.refresh(); UI.idle();
      const opts = [{ label: 'The Abbey Stair', value: 'go', hint: 'floor I' }];
      if (g().flags.lift2 || g().flags.lift4) {
        opts.push({ label: 'The Abbey Lift', value: 'lift', hint: g().flags.lift4 ? 'floors III &amp; V' : 'floor III' });
      }
      opts.push(
        { label: 'The Drowned Lamb', value: 'inn', hint: 'rest' },
        { label: 'Wherry&rsquo;s Chandlery', value: 'shop', hint: 'trade' },
        { label: 'The Almonry', value: 'alm', hint: 'heal' },
        { label: 'The Reeve&rsquo;s Hall', value: 'reeve' },
        { label: 'The Company', value: 'camp', hint: 'equip' },
        { label: 'Leave the tale', value: 'quit', hint: 'save' }
      );
      const v = await UI.pick('Hollowmere', g().gold + ' gold', opts, false);
      if (v === 'go') { if (await descend()) return; }
      else if (v === 'lift') { if (await lift()) return; }
      else if (v === 'inn') await inn();
      else if (v === 'shop') await shop();
      else if (v === 'alm') await almonry();
      else if (v === 'reeve') await reeve();
      else if (v === 'camp') await W.Camp.open();
      else if (v === 'quit') { W.Game.save(); return W.Town.title(); }
    }
  }

  return { run, show };
})();
