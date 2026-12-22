/* Wizaree — the story, concluded: floor V (The Belfry Below). */
(function () {
  const UI = W.UI, M = W.MONSTERS, H = W.Story, e = s => UI.esc(s);

  /* ---------- V · The Belfry Below ---------- */
  H.arrive[4] = async () => {
    await H.read('floor V', 'The Belfry Below', [[
      'The stair ends in a hush thicker than stone. Every course of masonry from floor to vault is cut with names, small and regular as a clerk&rsquo;s ledger, packed side by side until there is no plain stone left.',
      'Ahead of you, in the centre of the spiral, the Bell hangs. You no longer feel it from beneath your boots. You feel it waiting ahead in the dark.'
    ]]);
  };

  async function wallNames(ev, g) {
    const names = g.party.map(c => e(c.name));
    const last = names[names.length - 1] || 'Anon';
    const cut = last.slice(0, Math.max(1, Math.ceil(last.length * 0.55)));
    const carved = names.slice(0, -1).concat([cut]).join('. ');
    await H.read('cut into the bottom course', 'Fresh Stone', [[
      'There are far more than four hundred and eleven names upon these walls. Merchants, drovers, three whole companies of hired blades &mdash; everyone who ever lingered too long under the abbey.',
      'Near the flagstones the stone dust is still white and dry. In a small, unhurried hand, six fresh names have been chiselled into the wall:',
      '<span class="carved">' + carved + '</span>',
      'The last name stops mid-word. A cold chisel lies at the foot of the masonry, still warm from a hand.'
    ]]);
  }

  async function thirdCamp(ev, g) {
    if (!g.flags.campRead) {
      g.flags.campRead = 1;
      await H.read('the third company&rsquo;s camp', 'A Field Book', [[
        'Ash, cold for a year, and six bedrolls folded neatly beside an iron box. On the lid lies a leather pocket-book, open to its last pages:',
        '<span class="carved">Day 1: Six of us. Found the lift. Good dry stone.<br>Day 3: Five. The priest lost his words at the second turn.<br>Day 5: Water. Rope. Names.<br>Day &mdash;: Bell.<br>Day &mdash;: Wait.</span>',
        'After that, the pages are blank.'
      ]]);
    }
    return W.Game.chest({ trap: null, loot: ['rosary', 'greater', 'beeswax'], gold: [350, 550] });
  }

  async function joan(ev, g) {
    g.flags.threshold = 1;
    if (!g.flags.joanMet) {
      g.flags.joanMet = 1;
      await H.read('the threshold', 'A Quiet Shape', [[
        'The Bell does not toll here. The air is still as a chapel after Evensong.',
        'In the narrow arch stands a woman in torn wool, pale as tallow, kneeling to trace letters in the dust with one raw fingernail. She does not raise her hands against you. She only watches the dust: <span class="carved">J &middot; O &middot; A &middot; N</span>'
      ]]);
    }
    for (;;) {
      const hasRoll = W.Game.has('roll');
      const opts = [];
      if (hasRoll && !g.flags.joan) opts.push({ label: 'Read her name from the Roll', value: 'roll', hint: 'Joan Cooper' });
      opts.push(
        { label: 'Speak to her', value: 'talk' },
        { label: 'Step gently past her', value: 'pass', hint: 'toward the Bell' },
        { label: 'Turn back', value: null }
      );
      const v = await UI.pick('The Threshold', 'She looks up without fear.', opts, true);
      if (!v) return false;
      if (v === 'talk') {
        await H.read('the threshold', 'Joan Cooper', [[
          '<span class="said">&ldquo;I wrote it on the brick upstairs,&rdquo;</span> she whispers, looking at her fingers. <span class="said">&ldquo;So I would not lose it. I came down after someone small. A boy, I think. I cannot remember whether he had dark hair or fair.&rdquo;</span>'
        ]]);
      } else if (v === 'roll') {
        g.flags.joan = 1; g.flags.joanCleared = 1;
        W.Audio.play('chant');
        const alive = W.Game.alive(), each = Math.floor(1200 / Math.max(1, alive.length));
        alive.forEach(c => { c.xp += each; });
        await H.read('the threshold', 'Joan Cooper', [[
          'You kneel beside her and lay the Roll of the Dead in the lantern-light, pointing to the very first line.',
          '<span class="carved">Joan Cooper, alewife, Low Row. Piers Cooper, her son, Low Row.</span>',
          'Her breath catches. For a long minute she does not move at all; then tears cut clean tracks through the dust on her cheeks.'
        ], [
          '<span class="said">&ldquo;Piers,&rdquo;</span> she says, and her voice is whole again. <span class="said">&ldquo;He was six, the spring they cut the dyke. I thought the water had him. The brothers pulled him out of the mud, and the fever took his hearing &mdash; so the Bell could never touch him. That is why they gave him the rope.&rdquo;</span>',
          'She presses back into the alcove to let you pass, clutching the memory like a coal. <span class="said">&ldquo;He is just ahead. Do not hate him. He only wanted nobody else to wake up screaming.&rdquo;</span>',
          '<em>Each survivor earns ' + each + ' experience.</em>'
        ]]);
        W.World.refreshObjects();
        W.Game.save();
        return;
      } else if (v === 'pass') {
        g.flags.joanCleared = 1;
        await UI.say('She draws back against the carved stone, tracing the four letters again as you pass into the quiet beyond.', 'lore', 1000);
        W.World.refreshObjects();
        return;
      }
    }
  }

  async function sexton(ev, g) {
    const pages = [[
      'Under the central vault a hemp rope as thick as a wrist drops out of the dark, knotted to an iron bell-weight. Beside it stands an old man in a black cassock, white-haired and calm.',
      'He does not turn at the sound of your boots. He turns only when the lantern-light touches his sleeve. His eyes are clear and unemptied &mdash; the clearest eyes you have seen below the ground.'
    ]];
    if (g.flags.joan) {
      pages.push([
        'He watches your lips as you speak a single name: <em>Joan Cooper</em>.',
        'His knuckles whiten on the rope. For a long beat the iron weight hangs still. <span class="said">&ldquo;She lived?&rdquo;</span> he says, in the flat, careful voice of one who has not heard himself speak in sixty years. <span class="said">&ldquo;Then she has carried the flood alone all this time, because I could not bear for the town to carry it.&rdquo;</span>',
        'He lifts the iron weight. <span class="said">&ldquo;Every dusk I pull the rope, and every morning they wake lighter. If I let go, four hundred and eleven ghosts walk back into Hollowmere tonight. Take the rope from me, if you believe they can bear it.&rdquo;</span>'
      ]);
    } else {
      pages.push([
        '<span class="said">&ldquo;I remember every roof that went under,&rdquo;</span> he says, in the flat, careful voice of one who has not heard himself speak in sixty years. <span class="said">&ldquo;I remember every name on the Low Row, and the colour of every door. I carry them down here so the town does not have to.&rdquo;</span>',
        'He lifts the iron weight at the end of the rope. <span class="said">&ldquo;Go back up the stair, while you still know who you are. No one takes the rope from me.&rdquo;</span>'
      ]);
    }
    await H.read('the belfry below', 'The Sexton', pages);
    const go = await UI.pick('The Sexton', 'There will be no running from this.', [{ label: 'Take the rope from him', value: 1 }, { label: 'Back away', value: 0 }], true);
    if (!go) return false;
    const r = await W.Game.battle([['sexton', 1]], { noFlee: true, intro: 'The Sexton swings the iron bell-weight, and pulls the great rope taut.' });
    if (r !== 'win') return H.lost(r);
    g.flags.sexton = 1; g.flags.boss4 = 1;
    await H.read('the belfry below', 'The Rope Falls Still', [[
      'The iron weight strikes the flagstones and rolls to a stop. Piers Cooper sinks down against the base of the arch, hands open in his lap, looking up into the dark where the Bell hangs silent.',
      g.flags.joan
        ? '<span class="said">&ldquo;Tell her,&rdquo;</span> he murmurs, very softly, <span class="said">&ldquo;that I still remember the smell of the bread she baked on market days.&rdquo;</span>'
        : '<span class="said">&ldquo;Four hundred and eleven,&rdquo;</span> he murmurs, <span class="said">&ldquo;and I did not drop a single one.&rdquo;</span>',
      'He closes his eyes. The Bell tolls no more. Beyond the arch, its great bronze mouth waits for your hands.'
    ]]);
    W.Game.save();
  }

  W.EVENTS[4] = {
    w: H.windlass('lift4'),
    c: H.chest('chime', ['echobow', 'cowl', 'greater'], [300, 450]),
    e: H.chest('blade', ['hush', 'shroud', 'beeswax'], [350, 500]),
    f: H.chest('chime', ['crozier', 'sacrament', 'firescroll'], [400, 600]),
    g: H.ambush([['knight', 2], ['echo', 2]],
      'Iron boots turn in the dark. Two tall figures in battered harness bar the walk &mdash; the Reeve&rsquo;s second company, wearing the silence like armour.',
      () => UI.say('They wore no wax in their ears. Now they keep the outer walk for the Bell.', 'lore', 1200)),
    i: { once: true, run: wallNames },
    j: { sprite: 'chest', once: true, run: thirdCamp },
    k: H.well('The Last Font', 'A shallow basin cut from dark slate, catching a thin trickle from the vault above.', 'Cold as winter rain. Wounds close; venom eases. The last clear water before the centre.'),
    l: { sprite: 'hollow', pal: { a: '#8c8370', b: '#524c3e', c: '#b8af9a', s: '#c9b49c' }, hidden: g => !!g.flags.joanCleared, run: joan },
    B: { sprite: M.sexton.spr, pal: M.sexton.pal, big: M.sexton.big, once: true, run: sexton },
    Z: { sprite: 'bell', big: 1.55, glow: '#cda653', run: (ev, g) => W.Story.endings(g) }
  };
})();
