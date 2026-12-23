/* Wizaree — the story. Shared helpers, then every fixed event on floors I and II.
   Floors III-V live in story2.js; the endings in endings.js. */
W.EVENTS = [];
W.Story = { arrive: [] };

(function () {
  const UI = W.UI, R = W.Rules, M = W.MONSTERS, H = W.Story;

  H.read = (kicker, title, pages) => UI.tell(kicker, title, pages, true);
  H.lost = r => (r === 'gone' ? 'gone' : false);
  H.reload = () => { const g = W.Game.G; W.World.load(g.floor); W.World.setPose(g.x, g.y, g.dir); W.Game.refresh(); };
  H.chest = (trap, loot, gold) => ({ sprite: 'chest', once: true, run: () => W.Game.chest({ trap, loot, gold }) });
  H.plaque = (kicker, title, paras) => ({ sprite: 'plaque', run: async () => { await H.read(kicker, title, [paras]); } });
  H.note = (text, cls) => ({ once: true, run: async () => { await UI.say(text, cls || 'lore', 900); } });
  H.ambush = (spec, intro, after) => ({ once: true, run: async (ev, g) => {
    const r = await W.Game.battle(spec, { intro });
    if (r === 'gone') return 'gone';
    if (r === 'win' && after) await after(g);
  } });
  H.well = (title, text, drink) => ({ sprite: 'fountain', run: async (ev, g) => {
    g.flags.wells = g.flags.wells || {};
    const dry = g.steps < (g.flags.wells[ev.id] || 0);
    const v = await UI.pick(title, dry ? 'It is empty for now.' : text, [{ label: 'Drink', value: 1, disabled: dry }, { label: 'Leave it', value: 0 }], true);
    if (!v) return;
    g.flags.wells[ev.id] = g.steps + 100 + R.rnd(101); W.Audio.play('heal');
    g.party.forEach(c => { if (c.hp > 0) { c.hp = Math.min(c.maxhp, c.hp + Math.ceil(c.maxhp * 0.6)); c.poison = false; } });
    UI.roster();
    await UI.say(drink, 'good', 600);
  } });
  /* A boss stands in the way. o: { id, kicker, title, pages, spec, intro, after(g) } */
  H.boss = o => {
    const d = M[o.id];
    return { sprite: d.spr, pal: d.pal, big: d.big, once: true, run: async (ev, g) => {
      await H.read(o.kicker, o.title, [o.pages]);
      const go = await UI.pick(o.title, 'There will be no running from this.', [{ label: 'Stand and fight', value: 1 }, { label: 'Back away', value: 0 }], true);
      if (!go) return false;
      const r = await W.Game.battle(o.spec, { noFlee: true, intro: o.intro });
      if (r !== 'win') return H.lost(r);
      await o.after(g);
      W.Game.save();
    } };
  };
  H.windlass = (flag, name) => ({ sprite: 'windlass', run: async (ev, g) => {
    if (!g.flags[flag]) {
      g.flags[flag] = 1; W.Audio.play('gate');
      await UI.say('A windlass, and a cage on a rope: the brothers&rsquo; lift. You knock the rust from the brake. Now it will run from the yard above as well.', 'good', 900);
    }
    const v = await UI.pick('The Lift', 'The shaft goes up into the dark.', [{ label: 'Ride up to Hollowmere', value: 1 }, { label: 'Stay below', value: 0 }], true);
    if (!v) return;
    W.Audio.play('wheel');
    await W.Game.toTown('The cage creaks up through the dark, and out into grey daylight.');
    return 'gone';
  } });

  /* ---------- I · The Cellarage ---------- */
  H.arrive[0] = () => H.read('floor I', 'The Cellarage', [[
    'The abbey of St Ansel is a row of broken arches against the sky, and a stair going down. The cellars, at least, are dry.',
    'Something has been living in them. Several somethings; and some of them were people, once, from the town above.'
  ]]);

  async function tam(ev, g) {
    if (!g.flags.tamMet) {
      g.flags.tamMet = 1;
      await H.read('a meeting', 'The Ratcatcher', [[
        'An old man sits on an upturned cask with a wicker cage at his feet. The cage is empty. He looks up without alarm.',
        '<span class="said">&ldquo;Evening,&rdquo; he says. &ldquo;Is it evening? I came down after something. Rats, I think. I&rsquo;ve a feeling I&rsquo;m good with rats.&rdquo;</span>',
        'He turns his empty hands over. <span class="said">&ldquo;I had a lucky bone. A knucklebone. I put it somewhere safe, behind a wall, so it couldn&rsquo;t be taken off me. Now I can&rsquo;t think which wall.&rdquo;</span> He raps the stones to the south with his heel. They sound wrong.'
      ]]);
    }
    for (;;) {
      const v = await UI.pick('The Ratcatcher', 'He waits, politely, to be told who he is.', [
        { label: 'Ask about the cellars', value: 'ask' },
        { label: 'Give him the knucklebone', value: 'give', disabled: !W.Game.has('knuckle'), hint: W.Game.has('knuckle') ? '' : 'not in the pack' },
        { label: 'Leave him', value: null }
      ], true);
      if (!v) return;
      if (v === 'ask') {
        await UI.say('&ldquo;The big fellow in the middle hall has the key to the low gate. He was Cellarer here. All he knows now is that nobody goes below.&rdquo;', 'lore', 1200);
      } else {
        W.Game.take('knuckle'); g.flags.tam = 'home';
        g.party.forEach(c => { if (c.hp > 0) c.xp += 150; });
        await H.read('a meeting', 'The Ratcatcher', [[
          'He closes his fist on the little bone, and something comes back into his face, the way a room changes when a lamp is carried in.',
          '<span class="said">&ldquo;Tam,&rdquo; he says. &ldquo;Tam Wherry. I&rsquo;ve a girl, Bess. She keeps the chandler&rsquo;s. She&rsquo;ll have my supper out.&rdquo;</span>',
          'He picks up his cage and goes up the stair without looking back, saying his own name under his breath all the way. <em>Each of the company is the wiser for it.</em>'
        ]]);
        W.World.refreshObjects();
        return;
      }
    }
  }

  W.EVENTS[0] = {
    a: { once: true, run: () => H.read('scratched in the brick', 'A Careful Hand', [[
      'At head height, over and over, in one careful hand:',
      '<span class="carved">I am Joan Cooper. I am Joan Cooper. I am Joan Cooper. I am Joan</span>',
      'The last line stops there.'
    ]]) },
    b: H.ambush([['robber', 3]], 'Lantern-light, and low voices. Three men are going through a dead man&rsquo;s pack. They do not care to be watched.',
      () => UI.say('The dead man carried a writ with the Reeve&rsquo;s seal. It is the same as yours.', 'lore', 1200)),
    j: H.well('The Lion&rsquo;s Mouth', 'A basin, fed by a stone lion. The water is clear.', 'Cold, and sweet. Wounds close; venom eases.'),
    c: H.chest('needle', ['buckler', 'antivenin'], [20, 45]),
    d: H.chest(null, ['draught', 'torch'], [15, 35]),
    e: H.chest('spores', ['mace', 'cap', 'draught'], [30, 60]),
    f: H.chest('needle', ['knuckle', 'shortbow'], [40, 80]),
    g: H.chest('needle', ['chain', 'draught'], [60, 110]),
    h: H.plaque('chalked on a cask-head', 'The Cellarer&rsquo;s Tally', [
      'Michaelmas: ale, forty tuns. Wine of Gascony, six. Tallow, salt, lamp-oil.',
      'Candlemas: ale. Wine. Tallow.',
      '&mdash;: casks. casks. casks.',
      '&mdash;: I count them every night. I do not know what for. No one comes down.'
    ]),
    m: H.plaque('nailed to the wall', 'By Order of the Lord Abbot', [
      'The lower stair is shut. The Cellarer keeps the key, and has been told to forget where it leads.',
      'Brothers going below for the evening office will use the lift.'
    ]),
    t: { sprite: 'npc', hidden: g => g.flags.tam === 'home', run: tam },
    B: H.boss({
      id: 'cellarer', kicker: 'the middle hall', title: 'The Cellarer',
      pages: [
        'The hall is stacked with casks to the vault, and between them, filling the aisle, stands a man the size of a door. He has a cooper&rsquo;s mallet in one hand and a ring of keys at his belt, and his eyes pass over you the way they pass over the casks.',
        '<span class="said">&ldquo;No one goes below,&rdquo;</span> he says. It is the only thing he has left to say, and he has plainly been saying it for a long time.'
      ],
      spec: [['cellarer', 1], ['hollow', 2]], intro: 'The Cellarer raises his mallet. From behind the casks, two Hollow Ones shuffle out to stand with him.',
      after: async g => {
        g.flags.boss0 = 1; W.Game.give('cellarkey');
        await H.read('the middle hall', 'The Cellarer', [[
          'The keys are at his belt. One is black iron, as long as your hand: <em>the Cellarer&rsquo;s Key</em>.',
          'Under his shirt, on a cord, a scrap of parchment has been sewn into oilcloth. A name, <span class="carved">Hob Atwell</span> and beneath it, in a different hand: <span class="carved">you like plums.</span>',
          'Someone wanted him to keep that much.'
        ]]);
      }
    })
  };

  /* ---------- II · The Ossuary ---------- */
  H.arrive[1] = () => H.read('floor II', 'The Ossuary', [[
    'The stair ends in a long vault walled with skulls, set as neatly as bricks. These are the old dead, properly buried and properly dug up again.',
    'From somewhere far beneath comes a single low note. You do not hear it so much as feel it in your teeth. When it has passed you find you are all standing very still.'
  ]]);

  async function orrin(ev, g) {
    if (!g.flags.orrinMet) {
      g.flags.orrinMet = 1;
      await H.read('a meeting', 'The Charnel-keeper', [[
        'A lamp, and beside it a woman in a grey habit, kneeling by a barrow of bones and fitting them into the wall. She has plugs of yellow wax in her ears, and takes one out to hear you.',
        '<span class="said">&ldquo;Orrin. Charnel-keeper. I say it every morning before I say anything else. You should do the same. Say your names. Say them to each other.&rdquo;</span>'
      ]]);
    }
    for (;;) {
      const v = await UI.pick('Sister Orrin', 'She goes on working while she talks.', [
        { label: 'Ask about the wax', value: 'wax' }, { label: 'Ask about the dead', value: 'dead' },
        { label: 'Ask about this floor', value: 'floor' }, { label: 'Leave her', value: null }
      ], true);
      if (!v) return;
      if (v === 'wax') {
        if (!g.flags.orrinWax) { g.flags.orrinWax = 1; W.Game.give('beeswax'); await UI.say('She presses a twist of beeswax into your hand. &ldquo;Below here the Bell is near enough to take things. Stop your ears, or have your priest speak MEMORIA.&rdquo;', 'good', 1300); }
        else await UI.say('&ldquo;I gave you what I could spare. The chandler above sells it, when she remembers that she does.&rdquo;', 'lore', 1000);
      } else if (v === 'dead') {
        await H.read('a meeting', 'The Charnel-keeper', [[
          '<span class="said">&ldquo;These are not the ones you&rsquo;re thinking of. The four hundred and eleven were never brought here. Most were never found.&rdquo;</span>',
          '<span class="said">&ldquo;There are niches cut for them in the Prior&rsquo;s hall. All empty. All that was ever laid there is the Roll, with their names. It lies on his altar. He will not thank you for touching it, nor will his servers.&rdquo;</span>'
        ]]);
      } else {
        await UI.say('&ldquo;Brother Ansel&rsquo;s reliquary is walled up east of the hall. The mason left a seam. Face the wall and search it. What is inside is hard on the walking dead.&rdquo;', 'lore', 1300);
      }
    }
  }

  W.EVENTS[1] = {
    a: H.well('The Stoup', 'A stone stoup, filled by a slow drip from the vault.', 'Very cold, very clean. Wounds close; venom eases.'),
    c: H.chest('needle', ['helm', 'draught'], [40, 80]),
    d: H.chest('blade', ['longsword', 'antivenin'], [50, 90]),
    e: H.chest('spores', ['flail', 'thread', 'greater'], [120, 200]),
    p: H.chest(null, ['aspergil', 'holywater', 'holywater'], [80, 140]),
    n: { sprite: 'npc', pal: { a: '#8a8a86', b: '#55554f', c: '#b0b0a8' }, run: orrin },
    x: { sprite: 'altar', once: true, run: async (ev, g) => {
      await H.read('the Prior&rsquo;s hall', 'The Empty Niches', [[
        'The walls of this hall are cut with niches, row on row, each the length of a body. Every one is empty and swept clean.',
        'On the altar lies a roll of vellum, tied with black cord.'
      ]]);
      const v = await UI.pick('The Altar', 'The roll is within reach.', [{ label: 'Take it', value: 1 }, { label: 'Leave it', value: 0 }], true);
      if (!v) return false;
      const r = await W.Game.battle([['acolyte', 3], ['bone', 4]], { intro: 'The candles go out. From the empty niches, something answers.' });
      if (r !== 'win') return H.lost(r);
      W.Game.give('roll');
      await H.read('the Prior&rsquo;s hall', 'The Roll of the Dead', [[
        'Four hundred and eleven names, in one careful hand. Beside each, a trade and a street.',
        '<span class="carved">Joan Cooper, alewife, Low Row. Piers Cooper, her son, Low Row. Agnes Tyler, Low Row. Wat Fenner, eel-man, Low Row.</span>',
        'It is the same street all the way down.'
      ]]);
    } },
    B: {
      sprite: M.prior.spr, pal: M.prior.pal, big: M.prior.big, once: true,
      run: async (ev, g) => {
        await H.read('the long passage', 'The Bone Prior', [[
          'He stands in the passage in the rags of a cope, a crook of yellow bone in his hand, and he is reciting the office for the dead.',
          '<span class="said">&ldquo;Grant rest to thy servant &mdash; to thy servant &mdash; to thy servant &mdash;&rdquo;</span>',
          'He has no names to put in it. He has been trying to finish the sentence for sixty years.'
        ]]);
        const hasRoll = W.Game.has('roll');
        const opts = [];
        if (hasRoll) opts.push({ label: 'Read the Roll to him', value: 'read', hint: 'the 411 names' });
        opts.push({ label: 'Stand and fight', value: 'fight' }, { label: 'Back away', value: 0 });
        const go = await UI.pick('The Bone Prior', hasRoll ? 'The Roll of the Dead is in your pack.' : 'There will be no running from this.', opts, true);
        if (!go) return false;
        if (go === 'read') {
          W.Audio.play('chant');
          await H.read('the long passage', 'The Office Finished', [[
            'You untie the black cord and read the first line aloud: <span class="carved">Joan Cooper. Piers Cooper. Agnes Tyler. Wat Fenner.</span>',
            'The Prior stops. The yellow crook lowers to the flagstones. As you read, his jaw moves in silence, fitting each name into the sentence he has carried for sixty years.',
            '<span class="said">&ldquo;&mdash; grant them rest, O Lord, and let light perpetual shine upon them.&rdquo;</span>',
            'When the last name is spoken, the cope folds slowly down into an empty heap of dry bone. Along the walls, his three servers stay still.'
          ]]);
          g.flags.boss1 = 1; g.flags.priorSpared = 1;
          W.Game.give('ring');
          const alive = W.Game.alive(), each = Math.floor(1500 / Math.max(1, alive.length));
          alive.forEach(c => { c.xp += each; });
          await UI.say('Among the folds of his cope: a <b>Ring of Warding</b>. Each survivor earns ' + each + ' experience. The way down is open.', 'gold', 1200);
          W.Game.save();
          return;
        }
        const r = await W.Game.battle([['prior', 1], ['bone', 3]], { noFlee: true, intro: 'The Bone Prior turns. Along the walls, three of his brothers step down out of the masonry.' });
        if (r !== 'win') return H.lost(r);
        g.flags.boss1 = 1; W.Game.give('ring');
        await UI.say('Among the bones: his ring of office. It is a <b>Ring of Warding</b>. The way down is open.', 'gold', 1200);
        W.Game.save();
      }
    }
  };
})();
