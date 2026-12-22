/* Wizaree — the Book I bridge (Black Water) and the three endings at the Bell. */
W.LAST_FLOOR = 4;

/* One-time interlude at the stair below Floor II (The Ossuary).
   Returns 'descend' if the player should immediately proceed down to Floor III,
   'gone' if returned to town, or undefined to remain on Floor II. */
W.Story.blackWater = async function (g) {
  const UI = W.UI, H = W.Story, roll = W.Game.has('roll');

  if (g.flags.ended === 1 && !roll) {
    await H.read('the stair below the ossuary', 'Receding Water', [[
      'The black water has fallen a span since you last stood here. The lower steps are slick and foul, yet passable now.',
      'Sister Orrin spoke of the Roll of the Dead upon the altar in the Prior&rsquo;s hall. You may go down as you are, or fetch those names first.'
    ]]);
    const go = await UI.pick('The Flooded Stair', 'The Drowned Cloister lies below.', [
      { label: 'Descend into the Cloister', value: 1 },
      { label: 'Stay in the Ossuary', value: 0 }
    ], true);
    if (!go) return;
    g.flags.stair2Open = 1;
    return 'descend';
  }

  if (!g.flags.ended) {
    await H.read('the stair below the ossuary', 'Black Water', [[
      'The stair behind the Prior goes down eleven steps. The twelfth is under water.',
      'It fills the stairwell from wall to wall, black and perfectly still. You hold the lantern out over it. Far down there are arches, a cloister walk, and something pale that might be a face turned up toward the light.',
      'Then the water shivers. From beneath it comes one stroke of a bell. Rings spread across the surface, and for a moment not one of you can think what you came down here to do.'
    ]]);
  }

  if (!roll) {
    g.flags.ended = 1;
    await H.read('the stair below the ossuary', 'Black Water', [[
      'You say your names to each other, as the charnel-keeper taught you, until the moment passes.',
      'The water is too deep to cross just now, and you have nothing to answer the Bell with. Sister Orrin spoke of a Roll that lies on the altar in the Prior&rsquo;s hall, with the names of the dead on it. <em>Perhaps that should not be left down here.</em>'
    ]]);
    W.Game.save();
    return;
  }

  g.flags.ended = 2;
  g.flags.stair2Open = 1;
  g.party.forEach(c => { if (c.hp > 0) c.xp += 600; });
  await H.read('the stair below the ossuary', 'Black Water', [[
    'You say your names to each other, as the charnel-keeper taught you. Then, because it is in your hands, you untie the black cord and read from the Roll, aloud, over the water.',
    '<span class="carved">Joan Cooper, alewife, Low Row. Piers Cooper, her son, Low Row. Agnes Tyler, Low Row.</span>',
    'The water goes quiet. You would swear that it is listening.'
  ], [
    'In Hollowmere you read the Roll at the market cross, all four hundred and eleven names, and it takes until dark.',
    'Nobody knows them. But an old woman begins to weep at <em>Agnes Tyler</em> and cannot say why, and the Reeve stands with his hat in his hands, looking at the place where the mere comes in among the houses, where a street might once have been.',
    'At dusk the Bell tolls, as it always has. In the morning there is a name chalked on the well-head, and the mere has dropped two feet &mdash; leaving the lower stair beneath the ossuary open.'
  ]]);
  W.Audio.play('bell', 2);
  UI.page({ kicker: 'end of the first book', title: 'The Drowned Bell', html: UI.prose([
    'The town has begun to remember, and the water below the ossuary has gone down enough to let you pass.',
    '<em>Speak with the Reeve, rest, and descend into the Drowned Cloister when you are ready.</em>'
  ], 'plain') });
  await UI.cont('The First Book', 'Return to Hollowmere');
  await W.Game.toTown();
  return 'gone';
};

/* The three endings at the Bell on Floor V. */
W.Story.endings = async function (g) {
  const UI = W.UI, H = W.Story, e = s => UI.esc(s);

  if (g.flags.ending) {
    const lines = {
      mercy: 'The great bronze Bell hangs silent in the dark. You cannot quite remember why you came down here.',
      silence: 'Broken bronze lies in dark shards across the flagstones. The vault is entirely quiet.',
      names: 'Only the empty beams remain above the arch. The Bell hangs in daylight now, beside the market cross.'
    };
    await UI.say(lines[g.flags.ending] || 'The vault is silent.', 'lore', 900);
    return;
  }

  await H.read('the heart of the belfry', 'Mercy', [[
    'It hangs two spans above the flagstones, taller than a tall man and green-dark with sixty years of damp. Along the lip runs a single band of raised letters: <span class="carved">I take away.</span>',
    'Look closer, and the bronze is seamed like patchwork. Four hundred and eleven grave-plates were tipped into the crucible, names turned inward so no eye could read them.',
    'The rope hangs idle before you. There is no one left to tell you what to do with it.'
  ]]);

  const hasBreaker = W.Game.carries('bellblade') || W.Game.carries('hammer');
  const hasRoll = W.Game.has('roll');
  const hasConf = W.Game.has('confession');
  const hasClay = !!g.flags.clayMet;
  const canTurn = hasRoll && hasConf && hasClay;

  const missing = [];
  if (!hasRoll) missing.push('the Roll');
  if (!hasConf) missing.push('the Confession');
  if (!hasClay) missing.push('Mother Clay');

  const choice = await UI.pick('The Bell', 'What will you do with Mercy?', [
    { label: 'Mercy &mdash; ring it once more, with everything', value: 'mercy', hint: 'let them forget' },
    { label: 'Silence &mdash; break it', value: 'silence', disabled: !hasBreaker, hint: hasBreaker ? 'shatter the bronze' : 'needs Hammer or Bell-metal Blade' },
    { label: 'Names &mdash; turn it', value: 'names', disabled: !canTurn, hint: canTurn ? 'recast with Mother Clay' : 'needs ' + missing.join(', ') },
    { label: 'Step back for now', value: null }
  ], true);

  if (!choice) return;

  const statsLine = g.steps + ' steps taken in the dark. ' + g.kills + ' foes laid to rest. ' + g.party.filter(c => c.hp > 0).length + ' of the company stood before the Bell.';
  const partyNames = g.party.map(c => '<span>' + e(c.name) + '</span>').join('');
  const savedNames = [
    g.flags.tam === 'home' ? 'Tam Wherry' : null,
    g.flags.boss0 ? 'Hob Atwell' : null,
    g.flags.priorSpared ? 'The Bone Prior' : null,
    g.flags.joan ? 'Joan Cooper' : null,
    g.flags.sexton ? 'Piers Cooper' : null
  ].filter(Boolean);

  if (choice === 'mercy') {
    g.flags.ending = 'mercy';
    W.Audio.play('bell', 4); UI.toll();
    await H.read('ending I &middot; mercy', 'One Stroke More', [[
      'Six hands take the rope. You haul together, putting the weight of every floor and every bruise into the pull.',
      'The great clapper swings wide and strikes the lip once, with everything left in the bronze. The note does not echo. It simply fills the earth beneath Hollowmere, and climbs through the stone, and goes out across the mere like fog at evening.'
    ], [
      'Upstairs, nobody wakes in the night. Nobody looks at the water where the Low Row stood. The empty stalls in the market are only empty stalls, and have always been.',
      'When you climb out into grey daylight, the six of you stand blinking by the broken arches, pleasant and unburdened, trying politely to recall whose names are written in the leather book in your pack.'
    ]]);
    UI.page({
      kicker: 'ending I &middot; mercy',
      title: 'I Take Away',
      html: UI.prose([
        'Peace has come to Hollowmere, and nothing hurts there anymore.',
        statsLine
      ], 'plain') + '<div class="names fade">' + partyNames + '</div><div class="fin">Finis</div>'
    });
  } else if (choice === 'silence') {
    g.flags.ending = 'silence';
    const wep = W.Game.carries('bellblade') ? 'the Bell-metal Blade' : 'the Founder&rsquo;s Hammer';
    W.Audio.play('shatter'); UI.flash('#ffe8a0'); UI.shake();
    await H.read('ending II &middot; silence', 'Broken Bronze', [[
      'You step in with ' + wep + ' and strike the lip where the old casting seam shows thin. Bell-metal answers bell-metal with a shriek that sets your teeth on edge.',
      'A black crack runs upward through the word <em>away</em>. At the third blow, the great bowl parts cleanly down its side and crashes to the flagstones in ringing shards. The dust settles. For the first time in sixty years, there is no bell under St Ansel&rsquo;s.'
    ], [
      'Four hundred and eleven griefs come home to Hollowmere in a single evening.',
      'Shutters bang open along the mere. An old woman sits down in the street and weeps for a brother she has not spoken of since she was a child. At the Reeve&rsquo;s Hall, men crowd the door demanding to see the old ledgers, and the Reeve lays them open on the table without flinching.',
      'It is cruel, and it is honest, and it will take a generation to mend. Nobody wishes the Bell back.'
    ]]);
    UI.page({
      kicker: 'ending II &middot; silence',
      title: 'The Quiet Dusk',
      html: UI.prose([
        'The Bell is broken. Hollowmere remembers its dead, and its sin, in the open air.',
        savedNames.length ? 'Names carried back into the light: <em>' + savedNames.join(', ') + '</em>.' : '',
        statsLine
      ].filter(Boolean), 'plain') + '<div class="fin">Finis</div>'
    });
  } else {
    g.flags.ending = 'names';
    W.Audio.play('chantFull');
    const storyPages = [[
      'You go back up to the foundry and lay two things on Mother Clay&rsquo;s bench: the Roll of the Dead, and the Abbot&rsquo;s Confession.',
      'She reads them both by furnace-light without a word. Then she lifts the chalk slate from her neck, sets it gently on the stone, and says: <span class="said">&ldquo;Help me draw the fires up. We have a bell to turn.&rdquo;</span>'
    ], [
      'It takes three weeks of heat and soot. Together you haul <em>Mercy</em> back into the casting pit, melt the fouled bronze clean, and pour a new mould &mdash; setting every one of the four hundred and eleven names outward, face to the light.',
      'Along the lip, where the old letters read <em>I take away</em>, Mother Clay cuts three new words with her own hand: <span class="carved">I call back.</span>'
    ]];
    if (g.flags.joan) {
      storyPages.push([
        'When the new tenor is hauled up the shaft in ropes and hung in fresh oak beside the market cross, Joan Cooper comes up into daylight for the first time in forty years. She sits on the well-head beside Bess and Tam Wherry, looking out across the water, saying her son&rsquo;s name softly so she will not lose it again.'
      ]);
    }
    storyPages.push([
      'On the eve of All Souls, Hollowmere gathers at the cross. Mother Clay takes the rope, and rings the new bell once &mdash; clear and bright, with no hollow note in it &mdash; and the Reeve reads the first name from the Roll.',
      'Four hundred and eleven strokes, until well past midnight, and after every name the town answers together. Not to put the grief away, and not to drown in it, but to keep it where it belongs.'
    ]);
    await H.read('ending III &middot; names', 'I Call Back', storyPages);
    const keepList = g.party.map(c => e(c.name)).concat(savedNames).map(n => '<span>' + n + '</span>').join('');
    UI.page({
      kicker: 'ending III &middot; names',
      title: 'I Call Back',
      html: UI.prose([
        'The Bell hangs in daylight above Hollowmere, with every name turned outward to the sky.',
        statsLine
      ], 'plain') + '<div class="names">' + keepList + '</div><div class="fin">Finis</div>'
    });
  }

  W.Game.save();
  await UI.cont('The Drowned Bell', 'Return to Hollowmere');
  await W.Game.toTown();
  return 'gone';
};

W.Story.finale = W.Story.endings;
