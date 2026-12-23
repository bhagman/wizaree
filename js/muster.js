/* Wizaree — title screen, mustering the company, and start-up. */
(function () {
  const R = W.Rules, UI = W.UI, e = s => UI.esc(s);

  function cards(party, sel) {
    return '<div class="muster">' + party.map((c, i) =>
      '<div class="card' + (i === sel ? ' sel' : '') + '"><div class="row">' + (i < 3 ? 'front rank' : 'rear rank') + '</div><h4>' + e(c.name) + '</h4>' +
      '<div class="sub">' + W.RACES[c.race].name + ' ' + W.CLASSES[c.cls].name + '</div>' +
      '<div class="st">' + W.STATS.map(s => s + ' ' + c.stats[s]).join(' &middot; ') + '</div>' +
      '<div class="st">' + c.maxhp + ' hp &middot; ' + R.weapon(c).name + '</div></div>').join('') + '</div>';
  }

  async function replace(party) {
    const i = await UI.pick('Replace', 'Whose place?', party.map((c, k) => ({ label: e(c.name), hint: W.CLASSES[c.cls].name, value: k })), true,
      { onFocus: o => UI.page({ kicker: 'the muster', title: 'Who Goes Below', html: cards(party, o.value) }) });
    if (i == null) return;
    const name = await UI.ask('A Name', 'What are they called?', party[i].name, 12);
    if (!name) return;
    const race = await UI.pick(e(name), 'Of what people?', Object.keys(W.RACES).map(k => {
      const b = W.RACES[k].base; return { label: W.RACES[k].name, hint: W.STATS.map(s => b[s]).join(' '), value: k };
    }), true);
    if (!race) return;
    const cls = await UI.pick(e(name), 'Of what calling?', Object.keys(W.CLASSES).map(k => ({ label: W.CLASSES[k].name, value: k })), true,
      { onFocus: o => UI.page({ kicker: 'the calling', title: W.CLASSES[o.value].name, html: UI.prose([W.CLASSES[o.value].blurb], 'plain') }) });
    if (!cls) return;
    for (;;) {
      const c = R.newChar(name, race, cls);
      UI.page({ kicker: W.RACES[race].name + ' ' + W.CLASSES[cls].name, title: e(name), html: W.Camp.sheetHtml(c) });
      const v = await UI.pick(e(name), 'The dice have fallen thus.', [{ label: 'Keep', value: 1 }, { label: 'Roll again', value: 2 }], true);
      if (v === 1) { party[i] = c; return; }
      if (v == null) return;
    }
  }

  async function muster() {
    const G = W.Game.reset();
    UI.title(false); UI.clearLog();
    let party = W.DEFAULT_PARTY.map(d => R.newChar(d.name, d.race, d.cls));
    for (;;) {
      G.party = party;
      UI.page({ kicker: 'the muster', title: 'Who Goes Below', html: UI.prose(['Six answered the Reeve&rsquo;s notice. Take them as they are, or put others in their places.'], 'plain') + cards(party) });
      UI.roster();
      const v = await UI.pick('The Muster', '', [
        { label: 'Set out with these six', value: 'go' }, { label: 'Roll their fortunes again', value: 'roll' },
        { label: 'Replace one of them', value: 'rep' }, { label: 'Back', value: null }
      ], true);
      if (!v) { G.party = []; return W.Town.title(); }
      if (v === 'roll') party = party.map(c => R.newChar(c.name, c.race, c.cls));
      else if (v === 'rep') await replace(party);
      else break;
    }
    await UI.tell('the beginning', 'The Drowned Bell', [[
      'Hollowmere is a market town at the edge of a mere, under the broken arches of St Ansel&rsquo;s abbey. It is a decent place and a quiet one, and it is growing quieter.',
      'Every evening at dusk a bell tolls somewhere beneath the ruins. One stroke, very low. And every morning the town knows a little less than it did: a neighbour&rsquo;s name, the way to the mill, what the empty house on the corner was for.'
    ], [
      'Nobody is troubled by it. That is the worst of it. They have forgotten that there was anything to lose.',
      'The Reeve alone keeps a ledger, and reads it every morning to learn who he is. He has put up a purse for anyone who will go down the abbey stair and find out what is ringing.',
      '<em>Three companies have gone before you. Write your names down somewhere safe.</em>'
    ]]);
    W.Town.run();
  }

  W.Town.title = async function () {
    UI.closePage(); UI.clearLog();
    W.Audio.ambient('town');
    W.Game.reset();
    W.World.clearFoes(); UI.foes(null);
    W.World.load(0); W.World.setPose(5, 5, 1);
    W.Game.refresh(); UI.idle(); UI.title(true);
    for (;;) {
      const v = await UI.menu({ container: 'title-menu', options: [
        { label: 'A new company', value: 'new' },
        { label: 'Continue', value: 'load', disabled: !W.Game.hasSave() },
        { label: 'How to play', value: 'guide' }
      ] });
      if (v === 'guide') {
        if (W.Guide) W.Guide.open('primer', 0);
        continue;
      }
      if (v === 'load' && W.Game.load()) {
        const G = W.Game.G;
        UI.title(false);
        if (G.inTown) return W.Town.run();
        W.Game.enter(G.floor, G.x, G.y, G.dir, true);
        UI.log('You find your place again in ' + W.FLOORS[G.floor].name + '.', 'lore');
        return;
      }
      return muster();
    }
  };

  function boot() {
    try {
      UI.init();
      W.Audio.init();
      W.World.init(document.getElementById('gl'));
      W.Town.title();
    } catch (err) {
      console.error(err);
      document.getElementById('log').innerHTML = '<p class="bad">Wizaree could not start: ' + e(err.message) + '</p>';
    }
  }
  boot();
})();
