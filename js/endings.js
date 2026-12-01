/* Wizaree — where the tale stops for now. Raise LAST_FLOOR (and load story2.js) when the lower floors are ready. */
W.LAST_FLOOR = 1;

W.Story.finale = async function (g) {
  const UI = W.UI, H = W.Story, roll = W.Game.has('roll');
  if (g.flags.ended === 2 || (g.flags.ended === 1 && !roll)) {
    await UI.say(roll ? 'The water has not gone down. Not yet.' : 'Black water, and the Bell beneath it. You still have nothing to answer it with.', 'lore', 900);
    return;
  }
  await H.read('the stair below the ossuary', 'Black Water', [[
    'The stair behind the Prior goes down eleven steps. The twelfth is under water.',
    'It fills the stairwell from wall to wall, black and perfectly still. You hold the lantern out over it. Far down there are arches, a cloister walk, and something pale that might be a face turned up toward the light.',
    'Then the water shivers. From beneath it comes one stroke of a bell. Rings spread across the surface, and for a moment not one of you can think what you came down here to do.'
  ]]);
  if (!roll) {
    g.flags.ended = 1;
    await H.read('the stair below the ossuary', 'Black Water', [[
      'You say your names to each other, as the charnel-keeper taught you, until the moment passes.',
      'There is no going further, and you have nothing to answer the Bell with. Sister Orrin spoke of a Roll that lies on the altar in the Prior&rsquo;s hall, with the names of the dead on it. <em>Perhaps that should not be left down here.</em>'
    ]]);
    return;
  }
  g.flags.ended = 2;
  g.party.forEach(c => { if (c.hp > 0) c.xp += 600; });
  await H.read('the stair below the ossuary', 'Black Water', [[
    'You say your names to each other, as the charnel-keeper taught you. Then, because it is in your hands, you untie the black cord and read from the Roll, aloud, over the water.',
    '<span class="carved">Joan Cooper, alewife, Low Row. Piers Cooper, her son, Low Row. Agnes Tyler, Low Row.</span>',
    'The water goes quiet. You would swear that it is listening.'
  ], [
    'In Hollowmere you read the Roll at the market cross, all four hundred and eleven names, and it takes until dark.',
    'Nobody knows them. But an old woman begins to weep at <em>Agnes Tyler</em> and cannot say why, and the Reeve stands with his hat in his hands, looking at the place where the mere comes in among the houses, where a street might once have been.',
    'At dusk the Bell tolls, as it always has. In the morning there is a name chalked on the well-head, and for the first time in sixty years nobody has forgotten whose it is.'
  ]]);
  W.Audio.play('bell');
  UI.page({ kicker: 'here ends the first book', title: 'The Drowned Bell', html: UI.prose([
    'The stair is still flooded, and somebody below is still ringing the Bell. That is a tale for another night.',
    g.steps + ' steps taken in the dark. ' + g.kills + ' foes laid to rest. ' + g.party.filter(c => c.hp > 0).length + ' of the company came home.',
    '<em>Your company is kept. You may go on exploring the Cellarage and the Ossuary.</em>'
  ], 'plain') + '<div class="fin">Finis</div>' });
  await UI.cont('The First Book', 'Return to Hollowmere');
  await W.Game.toTown();
  return 'gone';
};
