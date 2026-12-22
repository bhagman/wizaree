/* Wizaree — the story, continued: floors III and IV. */
(function () {
  const UI = W.UI, R = W.Rules, H = W.Story;

  /* ---------- III · The Drowned Cloister ---------- */
  H.arrive[2] = async () => {
    await H.read('floor III', 'The Drowned Cloister', [[
      'The stair comes out beneath a cloister walk. Water drips from every arch. Where the garth should be, with its grass and its well, there is a square of black water, and in the middle of it the roof of the chapter house.',
      'Then, from under your feet, the Bell. One stroke. It goes through the stone and through you, and when it has passed, each of you is looking at the others as if about to ask something.',
      '<em>From here down the Bell tolls as you walk. Each toll takes something: part of your map, a spell held ready, now and then something smaller. Beeswax, or the priest&rsquo;s MEMORIA, will guard you for a few tolls.</em>'
    ]]);
  };

  async function wheel(ev, g) {
    if (g.flags.drained) return UI.say('The wheel is hard over. It will not turn back.', '', 600);
    await H.read('the south undercroft', 'The Sluice Wheel', [[
      'An iron wheel as tall as a man, on a shaft that goes down through the floor. The rust on it is sixty years deep and unbroken.',
      'No one has ever turned it.'
    ]]);
    const v = await UI.pick('The Sluice Wheel', 'It would take all of you.', [{ label: 'Turn it', value: 1 }, { label: 'Leave it', value: 0 }], true);
    if (!v) return;
    W.Audio.play('wheel'); UI.shake();
    await UI.say('It gives a hand&rsquo;s breadth. Then another. Then it runs.', '', 900);
    W.Audio.play('splash');
    g.flags.drained = 1; H.reload();
    await UI.say('Somewhere under the garth a drain opens, and the black water goes down into it with a long sigh.', 'good', 1400);
    const r = await W.Game.battle([['chorister', 4], ['monk', 2]], { intro: 'What was standing on the bottom is still standing. It has turned to face the sound of the wheel, and is coming.' });
    if (r === 'gone') return 'gone';
    W.Game.save();
  }

  W.EVENTS[2] = {
    w: H.windlass('lift2'),
    c: H.chest('chime', ['greater', 'beeswax'], [100, 180]),
    e: H.chest('spores', ['plate', 'antivenin', 'thread'], [100, 160]),
    f: H.chest('chime', ['keensword', 'ring', 'greater'], [200, 320]),
    k: H.chest('blade', ['wand', 'tallowed'], [120, 200]),
    m: H.plaque('painted on the wall', 'The Rule of the House', [
      'Vespers at dusk. All shall attend.',
      'After Vespers none shall speak of the Low Row, nor of the spring of that year, nor ask after any who are not at table.',
      'What is not spoken of will, in time, be no trouble to anyone.'
    ]),
    u: H.plaque('cut in stone', 'The Sluice', [
      'In time of flood, the wheel in the south undercroft opens the drain beneath the garth, and the water passes under this house and away.',
      'It is not to be turned without the Abbot&rsquo;s word.',
      'Below, scratched with a knife: <span class="carved">he gave the other word instead.</span>'
    ]),
    i: H.note('The door to the south breathes cold. Past it the dark is thick as wool. A torch, or LUMEN, would serve you there.'),
    j: { once: true, run: async (ev, g) => {
      if (g.flags.drained) return;
      const r = await W.Game.battle([['leech', 4], ['lurker', 1]], { intro: 'The black water beside the walk bulges, and comes over the kerb.' });
      if (r === 'gone') return 'gone';
    } },
    v: { sprite: 'wheel', run: wheel },
    B: H.boss({
      id: 'master', kicker: 'the chapter house', title: 'The Choirmaster',
      pages: [
        'Stalls for forty, and forty drowned brothers in them, mouths open, making no sound at all. At the lectern a tall grey shape beats time with both arms.',
        'The antiphon lies open before him. The words have been scraped from every line, and one word written in their place, over and over, in the same brown ink: <span class="carved">forget.</span>'
      ],
      spec: [['master', 1], ['chorister', 3]], intro: 'The Choirmaster brings down his arms. Three of the choir rise in their stalls.',
      after: async g => {
        g.flags.boss2 = 1; W.Game.give('verdigris');
        await UI.say('Folded under the lectern: a coat of <b>Verdigris Mail</b>, green as the water was. The stair down is behind the east door.', 'gold', 1300);
      }
    })
  };

  /* ---------- IV · The Foundry of Hours ---------- */
  H.arrive[3] = () => H.read('floor IV', 'The Foundry of Hours', [[
    'Heat comes up the stair to meet you. Here the abbey kept its foundry, and furnaces that should have been cold for sixty years are lit and tended.',
    'Someone is still at work down here. Something that was made to be kept in tune is being kept in tune.'
  ]]);

  async function clay(ev, g) {
    if (!g.flags.clayMet) {
      g.flags.clayMet = 1;
      await H.read('a meeting', 'The Mould-maker', [[
        'A woman in a leather apron is packing loam about a wooden pattern by the light of a furnace mouth. There is wax in her ears, and a slate hangs at her neck on which is chalked, large: <span class="carved">Clay. Founder. Do not go up.</span>',
        '<span class="said">&ldquo;I&rsquo;m the third to wear the slate,&rdquo; she says. &ldquo;We hand it on. Somebody must keep the Bell sweet. If the metal sickens the note goes sour, and then it takes more than it should.&rdquo;</span>'
      ]]);
    }
    for (;;) {
      const price = 1800;
      const v = await UI.pick('Mother Clay', g.gold + ' gold', [
        { label: 'Ask about the Bell', value: 'bell' },
        { label: 'Have a blade made', value: 'blade', hint: g.flags.clayBlade ? 'done' : price + ' gold', disabled: !!g.flags.clayBlade },
        { label: 'Leave her', value: null }
      ], true);
      if (!v) return;
      if (v === 'bell') {
        await H.read('a meeting', 'The Mould-maker', [[
          '<span class="said">&ldquo;We never chose that it be rung. We only keep it from being worse. That is the whole of what we do, and I could not tell you now whether it is enough.&rdquo;</span>',
          '<span class="said">&ldquo;The casting record is at the foot of the long gallery, if you can read. The Abbot&rsquo;s own page is on the altar in the north chapel. Nobody has had the heart to move it.&rdquo;</span>'
        ]]);
      } else if (g.gold < price) {
        await UI.say('&ldquo;There&rsquo;s bell-metal left from the second pour. It remembers what it was cast for. But not for nothing.&rdquo;', 'lore', 1000);
      } else {
        g.gold -= price; g.flags.clayBlade = 1; W.Game.give('bellblade'); W.Audio.play('gate');
        await UI.say('She works an hour without a word, and hands you a <b>Bell-metal Blade</b>. It hums when it moves.', 'gold', 1300);
      }
    }
  }

  W.EVENTS[3] = {
    a: H.well('The Quenching Trough', 'A stone trough for tempering. The water is warm and tastes of iron.', 'It is like drinking a forge. Wounds close; venom eases.'),
    c: H.chest('alarm', ['greater', 'firescroll'], [200, 350]),
    e: H.chest('chime', ['hward', 'beeswax'], [220, 380]),
    g: H.chest('blade', ['rapier', 'sacrament'], [300, 450]),
    h: H.chest('blade', ['fplate'], [150, 250]),
    p: H.chest(null, ['hammer', 'signet'], [300, 500]),
    n: { sprite: 'npc', pal: { a: '#6a3a22', b: '#3a1f12', c: '#a8683a' }, hidden: g => g.flags.ending === 'names', run: clay },
    v: { repeat: true, run: async () => {
      W.Audio.play('fire'); UI.flash('#ff7a2a');
      W.Game.alive().forEach(c => { c.hp = Math.max(1, c.hp - R.roll([1, 8, 2])); });
      UI.roster(); UI.log('A furnace vent in the floor exhales as you cross it. Everyone is scalded.', 'bad');
    } },
    y: H.ambush([['automaton', 2], ['imp', 2]], 'Two of the brass figures along the gallery were not statues.'),
    z: H.plaque('the casting record', 'One Bell, Tenor', [
      'Cast on the eve of All Souls, for the Lord Abbot: one bell, tenor, to be called <em>Mercy</em>.',
      'Metal: copper and tin in the common measure. And to the pot, by the Abbot&rsquo;s own hand, four hundred and eleven grave-plates, each with its name, none having a grave to be fixed upon.',
      'At the lip: <span class="carved">I take away.</span>',
      'The first casting cracked in cooling. The Founder says a bell cracks when it is asked to hold too much. The second was poured with the names face down.'
    ]),
    x: { sprite: 'altar', once: true, run: async (ev, g) => {
      const v = await UI.pick('The North Chapel', 'A single folded page lies on the altar, under a stone.', [{ label: 'Take it', value: 1 }, { label: 'Leave it', value: 0 }], true);
      if (!v) return false;
      const r = await W.Game.battle([['founder', 3], ['automaton', 1]], { intro: 'A hammer rings on the chapel door. The founders do not want that page read.' });
      if (r !== 'win') return H.lost(r);
      W.Game.give('confession');
      await H.read('a single page, much folded', 'The Abbot&rsquo;s Confession', [[
        'I, Aldous, Abbot of St Ansel&rsquo;s, write this so that it is known once, by someone, before it is known by no one.',
        'On the night of the spring flood the mere stood a hand below the dyke. The Reeve and four of the council came to me. If the dyke were cut at the Low Row, they said, the water would go there, and not to the market, nor the granary, nor this house. They asked my blessing. I gave it.'
      ], [
        'And I had the cloister sluice barred. It would have taken the water under us and spared the Row, at the cost of our cellars and our foundry.',
        'Four hundred and eleven. I counted the roofs from the tower in the morning.',
        'The town could not live with what it had done, and nor could I. So I had the Bell made. I told them it would take the grief. I did not tell them it cannot tell grief from anything else.'
      ]]);
    } },
    B: H.boss({
      id: 'bellfounder', kicker: 'the casting floor', title: 'The Bellfounder',
      pages: [
        'The pit where the Bell was poured is still here, and over it stands the thing the founders built to do the pouring: brass, and twice the height of a man, with a crucible for a heart.',
        'It has had no bell to cast in sixty years. It turns toward you with what looks very much like relief.'
      ],
      spec: [['bellfounder', 1]], intro: 'The Bellfounder lifts its hammer. The crucible in its chest begins to glow.',
      after: async g => {
        g.flags.boss3 = 1; W.Game.give('founderkey');
        await UI.say('In the slag of its chest, unmelted: the <b>Founder&rsquo;s Key</b>, cast in bell-metal, and still warm.', 'gold', 1300);
      }
    })
  };
})();
