/* Wizaree — Reference Codex & optional interactive Primer.
   Opens as an independent overlay over #app without disturbing active menus, combat, or timers. */
W.Guide = (function () {
  const $ = id => document.getElementById(id);
  let openState = false, activeTab = 'primer', stepIdx = 0;

  const TABS = [
    { id: 'primer',   label: 'Tutorial' },
    { id: 'lore',     label: 'Backstory' },
    { id: 'classes',  label: 'Callings &amp; Folk' },
    { id: 'spells',   label: 'Grimoire' },
    { id: 'play',     label: 'Play Guide' }
  ];

  const TGT_LABEL = {
    foe: 'One foe',
    group: 'One foe group',
    all: 'All foes',
    ally: 'One ally',
    party: 'Whole company',
    none: 'Party / field'
  };
  const USE_LABEL = {
    combat: 'Combat only',
    camp: 'Camp only',
    both: 'Combat &amp; Camp'
  };

  function spellSummary(id) {
    const s = W.SPELLS[id];
    if (!s) return '';
    const bits = [];
    bits.push('<b>' + (TGT_LABEL[s.tgt] || s.tgt) + '</b>');
    if (s.elem) bits.push(s.elem[0].toUpperCase() + s.elem.slice(1));
    if (s.only) bits.push(s.only.join('/') + ' only');
    if (s.dmg) bits.push(W.Rules.dice(s.dmg));
    if (s.fx === 'ac') bits.push('AC &minus;' + s.amt);
    if (s.fx === 'hit') bits.push('+' + s.amt + ' to-hit');
    if (s.fx === 'ward') bits.push('blocks ' + s.amt + ' tolls');
    if (s.fx === 'sleep') bits.push('sleep');
    if (s.fx === 'kill') bits.push('instant unmaking or harm');
    if (s.fx === 'revive') bits.push('raises fallen');
    if (s.fx === 'cure') bits.push('cures poison/stun/sleep');
    if (s.fx === 'light') bits.push('lights dark rooms &amp; shows secrets');
    if (s.fx === 'map') bits.push('reveals whole floor');
    if (s.fx === 'recall') bits.push('returns to Hollowmere');
    return bits.join(' &middot; ') + ' &mdash; ' + s.desc;
  }

  const PRIMER_STEPS = [
    {
      kicker: 'lesson I of VI',
      title: 'Walking the Dark',
      body: [
        'You explore the vaults beneath St Ansel&rsquo;s abbey one grid square at a time from a first-person view.',
        'Move with <b>W / S</b> (or <b>&uarr; / &darr;</b>), turn with <b>A / D</b> (or <b>&larr; / &rarr;</b>), and sidestep with <b>Q / E</b>. You can also click the directional pad in the lower-right corner of the viewport.',
        'Walk into a door, chest, fountain, or person &mdash; or press <b>Space / Enter</b> while facing them &mdash; to interact. Press <b>Space</b> beside a suspicious wall to search for secret doors (look closely for a dark vertical crack in the masonry).'
      ],
      tip: 'The automap in the top-right draws itself as you step. Gold bars are wooden doors; crimson bars are locked gates; red squares mark chests, altars, or people.'
    },
    {
      kicker: 'lesson II of VI',
      title: 'Front Rank &amp; Rear Rank',
      body: [
        'Your company marches in two rows of three, shown along the bottom bar. Positions <b>1&ndash;3</b> are the <b>front rank</b>; positions <b>4&ndash;6</b> are the <b>rear rank</b>.',
        'Only the front rank can swing swords, maces, and axes in melee, and enemies aim most blows at the front rank. Put your toughest armour there (Fighter, Templar, Spellblade).',
        'Rear-rank members (Thief, Priest, Mage) stay safer behind them, but need a <b>ranged weapon</b> (Sling, Short Bow, Cinder Wand, Echo Bow) or a <b>spell</b> to attack.'
      ],
      tip: 'Press C (or visit The Company in town) at any time to rearrange Marching Order and equip newly bought or found gear.'
    },
    {
      kicker: 'lesson III of VI',
      title: 'Turn-Based Combat',
      body: [
        'In the old manner of 1981, you choose orders for every able party member first, then the round resolves in Agility order. Press <b>Esc</b> during selection to step back to the previous character.',
        '<b>Armour Class (AC)</b> counts <i>downward</i>: lower is better. AC 10 is unarmoured; AC 4 is stout plate; negative AC is formidable.',
        'Spells are your sharpest edge. Early on, a Mage&rsquo;s <b>SOMNA</b> puts living foes to sleep (sleeping foes are nearly always hit and take 1.5&times; harm), while a Priest&rsquo;s <b>EXORA</b> scours undead and spirits.'
      ],
      tip: 'Highlight any spell in combat to see its exact target and effect below the menu, or press ? at any moment to open the full Grimoire.'
    },
    {
      kicker: 'lesson IV of VI',
      title: 'Chests, Traps &amp; Darkness',
      body: [
        'Fixed chests and treasure left after battles are often trapped with poison needles, scything blades, spore bladders, alarm bells, or forgetting chimes.',
        'Always <b>Inspect for traps</b> first, then <b>Disarm</b> before opening. Your Thief is far better at both than anyone else &mdash; the game automatically puts your best hands forward.',
        'From Floor III down, pockets of deep darkness smother your lantern. Carry <b>Pitch Torches</b> or have your Mage cast <b>LUMEN</b> in camp or combat to push back the gloom.'
      ],
      tip: 'If a chest says &ldquo;hard to say&rdquo;, you can inspect it again safely before attempting to disarm.'
    },
    {
      kicker: 'lesson V of VI',
      title: 'Hollowmere &amp; Advancing',
      body: [
        'Experience earned below does not raise your level until you sleep on it. Return to <b>The Drowned Lamb</b> inn in Hollowmere: taking rooms restores HP, cures poison, refills spells, and advances any member ready to level up (marked <i>rest to advance</i> on the roster).',
        'Sleeping in the stable is free and refills spells &amp; levels up, though it does not mend wounds. Fallen companions must be raised at <b>St Ansel&rsquo;s Almonry</b>.',
        'Visit <b>The Reeve&rsquo;s Hall</b> after major milestones to collect parts of the purse, and check <b>Wherry&rsquo;s Chandlery</b> &mdash; Bess unlocks stronger arms and armour as you defeat each floor&rsquo;s guardian.'
      ],
      tip: 'Items bought at Wherry&rsquo;s go into the shared pack (40 slots). Remember to equip them under The Company.'
    },
    {
      kicker: 'lesson VI of VI',
      title: 'The Bell &amp; Forgetting',
      body: [
        'From Floor III downward, the Drowned Bell tolls as you walk. Unwarded, a toll can wipe parts of your automap from memory or erase a memorised spell slot.',
        'Guard against tolls with <b>Beeswax Plugs</b> (bought from Bess or found below), a Priest&rsquo;s <b>MEMORIA</b> spell, or a <b>Cowl of Quiet</b>.',
        'Above all, read plaques, speak to everyone you meet, and save often via <b>Camp &rarr; Write down your names</b>. Remembering names matters in Hollowmere &mdash; sometimes more than steel.'
      ],
      tip: 'You can press ? or F1 (or click Codex) at any time &mdash; even mid-combat &mdash; to check spells, classes, backstory, or controls without losing your place.'
    }
  ];

  function renderPrimer() {
    const s = PRIMER_STEPS[stepIdx];
    const dots = PRIMER_STEPS.map((st, i) =>
      '<button class="g-dot' + (i === stepIdx ? ' on' : '') + '" data-step="' + i + '" title="' + st.title + '">' + (i + 1) + '</button>'
    ).join('');
    return '<div class="g-primer">' +
      '<div class="g-kicker">' + s.kicker + '</div>' +
      '<h3>' + s.title + '</h3>' +
      '<div class="g-prose">' + s.body.map(p => '<p>' + p + '</p>').join('') + '</div>' +
      '<div class="g-tip"><b>Field note:</b> ' + s.tip + '</div>' +
      '<div class="g-nav">' +
        '<button class="g-btn" data-step="' + (stepIdx - 1) + '"' + (stepIdx <= 0 ? ' disabled' : '') + '>&larr; Previous</button>' +
        '<div class="g-dots">' + dots + '</div>' +
        (stepIdx < PRIMER_STEPS.length - 1
          ? '<button class="g-btn primary" data-step="' + (stepIdx + 1) + '">Next lesson &rarr;</button>'
          : '<button class="g-btn primary" data-close="1">Ready to descend &rarr;</button>') +
      '</div></div>';
  }

  function renderLore() {
    const G = W.Game && W.Game.G;
    const f = (G && G.flags) || {};
    const notes = [];
    if (f.tam === 'home') notes.push('<b>Tam Wherry</b> remembered his name and returned to his daughter Bess at the chandlery.');
    if (f.boss0) notes.push('<b>Hob Atwell</b>, the old Cellarer, kept a note sewn into his shirt: <i>you like plums</i>.');
    if (f.orrinMet) notes.push('<b>Sister Orrin</b> keeps the Ossuary with beeswax in her ears, saying her own name every morning.');
    if (W.Game && W.Game.has('roll')) notes.push('<b>The Roll of the Dead</b> lists four hundred and eleven names, all from one drowned street: <i>Low Row</i>.');
    if (f.drained) notes.push('You turned the sixty-year-rusted sluice wheel and drained the black water from the <b>Drowned Cloister</b>.');
    if (f.clayMet) notes.push('<b>Mother Clay</b> tends the foundry fires below so the Bell stays in tune and takes no more than it must.');
    if (W.Game && W.Game.has('confession')) notes.push('<b>The Abbot&rsquo;s Confession</b> revealed why the dyke at Low Row was cut and the cloister sluice barred.');
    if (f.joan) notes.push('<b>Joan Cooper</b> remembered her son Piers, who survived the flood fever deaf and was given the bell-rope.');

    return '<div class="g-prose">' +
      '<div class="g-kicker">the chronicle of hollowmere</div>' +
      '<h3>The Town That Forgets</h3>' +
      '<p>Hollowmere is a quiet market town at the edge of a dark mere, standing beneath the broken arches of <b>St Ansel&rsquo;s Abbey</b>. Half the market stalls stand empty, and empty houses lean along the water&rsquo;s edge, yet no one in town can say whose they were.</p>' +
      '<p>Every evening at dusk, a single low stroke of a bell climbs up through the stone beneath the ruins. Every morning, Hollowmere knows a little less than the day before: a neighbour&rsquo;s face, the road to the mill, a name once loved. Worse still, nobody minds &mdash; because they have forgotten there was anything to lose.</p>' +
      '<h3>The Reeve&rsquo;s Commission</h3>' +
      '<p>Only the <b>Reeve</b> resists the quiet, writing his own name and office at the top of every page of his ledger so he can read who he is each morning. He has put up a purse, paid in parts as you go deeper, for a company willing to descend the abbey stair and end whatever is ringing below.</p>' +
      '<p>Three hired companies have gone down before yours. None came back up the stair. Write your names down somewhere safe.</p>' +
      '<h3>The Five Vaults</h3>' +
      '<div class="g-grid-2">' +
        '<div class="g-card"><b>I &middot; The Cellarage</b><br>Dry vaulted store-rooms haunted by vermin, robbers, and the Hollow Ones who forgot the way back up.</div>' +
        '<div class="g-card"><b>II &middot; The Ossuary</b><br>Long halls walled with old skulls, watched over by the restless Bone Brothers and their Prior.</div>' +
        '<div class="g-card"><b>III &middot; The Drowned Cloister</b><br>Flooded cloister walks where the Bell&rsquo;s toll begins to strip memory itself.</div>' +
        '<div class="g-card"><b>IV &middot; The Foundry of Hours</b><br>Sixty-year-old furnaces still lit beneath the water, where the Bell was poured and is kept in tune.</div>' +
        '<div class="g-card"><b>V &middot; The Belfry Below</b><br>An inward spiral carved floor to ceiling with names, leading to the rope and the Bell itself.</div>' +
      '</div>' +
      (notes.length ? '<h3>What Your Company Has Uncovered</h3><ul class="g-list">' + notes.map(n => '<li>' + n + '</li>').join('') + '</ul>' : '') +
    '</div>';
  }

  function renderClasses() {
    const classRole = {
      F: 'Front rank &middot; Heavy armour &amp; all martial blades &middot; Gains extra attacks every 5 levels.',
      L: 'Front rank &middot; Heavy armour &amp; shields &middot; Begins casting Priest spells at level 4.',
      S: 'Front rank &middot; Chain/verdigris &amp; blades &middot; Begins casting Mage spells at level 4.',
      T: 'Rear rank (bow/sling) &middot; Best trap inspection &amp; disarming &middot; High critical chance (+8%).',
      P: 'Rear rank (or front in chain) &middot; Full Priest spellbook: healing, curing, warding, and turning undead.',
      M: 'Rear rank &middot; Frail HP, lowest armour &middot; Full Mage spellbook: sleep, light, mapping, and group devastation.'
    };
    const classCards = Object.keys(W.CLASSES).map(k => {
      const c = W.CLASSES[k];
      const primes = c.primes.map(p => W.STAT_NAMES[p]).join(', ');
      const magic = c.school ? (c.school === 'M' ? 'Mage' : 'Priest') + (c.lag ? ' (from Lv ' + (c.lag + 1) + ')' : ' (from Lv 1)') : 'None';
      return '<div class="g-card">' +
        '<div class="g-card-h"><b>' + c.name + '</b> <span>Code: ' + k + ' &middot; d' + c.hd + ' HP</span></div>' +
        '<p class="g-muted">' + c.blurb + '</p>' +
        '<div class="g-meta"><span>Primes: ' + primes + '</span> &middot; <span>Magic: ' + magic + '</span></div>' +
        '<div class="g-small">' + classRole[k] + '</div>' +
      '</div>';
    }).join('');

    const raceRows = Object.keys(W.RACES).map(k => {
      const r = W.RACES[k];
      return '<tr><td><b>' + r.name + '</b></td>' + W.STATS.map(s => '<td class="num">' + r.base[s] + '</td>').join('') + '</tr>';
    }).join('');

    const partyRows = W.DEFAULT_PARTY.map((d, i) =>
      '<tr><td><b>' + d.name + '</b></td><td>' + W.RACES[d.race].name + '</td><td>' + W.CLASSES[d.cls].name + '</td><td>' + (i < 3 ? 'Front rank' : 'Rear rank') + '</td></tr>'
    ).join('');

    return '<div class="g-prose">' +
      '<div class="g-kicker">callings, peoples &amp; attributes</div>' +
      '<h3>The Six Callings (Classes)</h3>' +
      '<div class="g-grid-2">' + classCards + '</div>' +
      '<h3>The Five Peoples (Base Attributes)</h3>' +
      '<table class="g-tbl"><thead><tr><th>People</th>' + W.STATS.map(s => '<th class="num">' + W.STAT_NAMES[s] + '</th>').join('') + '</tr></thead><tbody>' + raceRows + '</tbody></table>' +
      '<h3>What Each Measure Does</h3>' +
      '<div class="g-grid-2">' +
        '<div class="g-card"><b>Strength (STR)</b> &mdash; Melee to-hit and melee damage bonus (at 15+).</div>' +
        '<div class="g-card"><b>Wit (WIT)</b> &mdash; Grants a bonus 1st-circle Mage spell slot at 16+.</div>' +
        '<div class="g-card"><b>Piety (PIE)</b> &mdash; Grants a bonus 1st-circle Priest spell slot at 16+.</div>' +
        '<div class="g-card"><b>Vitality (VIT)</b> &mdash; Adds bonus hit points at creation and every level-up.</div>' +
        '<div class="g-card"><b>Agility (AGI)</b> &mdash; Improves AC, ranged to-hit, initiative, fleeing, and trap handling.</div>' +
        '<div class="g-card"><b>Luck (LUK)</b> &mdash; Raises critical-hit chance, trap disarming, and trap evasion.</div>' +
      '</div>' +
      '<h3>The Default Company</h3>' +
      '<table class="g-tbl"><thead><tr><th>Name</th><th>People</th><th>Calling</th><th>Rank</th></tr></thead><tbody>' + partyRows + '</tbody></table>' +
    '</div>';
  }

  function renderSpells() {
    function schoolTable(school, heading, note) {
      const ids = Object.keys(W.SPELLS).filter(id => W.SPELLS[id].school === school).sort((a, b) => W.SPELLS[a].lv - W.SPELLS[b].lv);
      const rows = ids.map(id => {
        const s = W.SPELLS[id];
        return '<tr>' +
          '<td><b>' + s.name + '</b><div class="g-gloss">' + s.gloss + '</div></td>' +
          '<td class="num">Circle ' + s.lv + '</td>' +
          '<td>' + USE_LABEL[s.use] + '</td>' +
          '<td>' + spellSummary(id) + '</td>' +
        '</tr>';
      }).join('');
      return '<h3>' + heading + '</h3><p class="g-muted">' + note + '</p>' +
        '<table class="g-tbl"><thead><tr><th>Spell</th><th class="num">Circle</th><th>When</th><th>Target &amp; Effect</th></tr></thead><tbody>' + rows + '</tbody></table>';
    }
    return '<div class="g-prose">' +
      '<div class="g-kicker">the grimoire &middot; words of power</div>' +
      '<p>Pure Mages and Priests unlock Circles 1, 2, 3, and 4 at levels <b>1, 3, 5, and 7</b>. Hybrids (Spellblades and Templars) begin casting three levels later (levels <b>4, 6, 8, and 10</b>). Spell slots refill whenever you rest at the Inn.</p>' +
      schoolTable('M', 'Mage Spells (Mage &amp; Spellblade)', 'Offensive elemental magic, sleep, light, mapping, and arcane warding.') +
      schoolTable('P', 'Priest Offices (Priest &amp; Templar)', 'Healing, curing, undead scouring, Bell warding, and calling back the dead.') +
    '</div>';
  }

  function renderPlayGuide() {
    return '<div class="g-prose">' +
      '<div class="g-kicker">field manual &middot; controls &amp; rules</div>' +
      '<h3>Controls</h3>' +
      '<div class="g-grid-2">' +
        '<table class="g-tbl"><tbody>' +
          '<tr><td><b>W / &uarr;</b></td><td>Step forward (or open/interact ahead)</td></tr>' +
          '<tr><td><b>S / &darr;</b></td><td>Step backward</td></tr>' +
          '<tr><td><b>A D / &larr; &rarr;</b></td><td>Turn left / right</td></tr>' +
          '<tr><td><b>Q / E</b></td><td>Sidestep left / right</td></tr>' +
          '<tr><td><b>Space / Enter</b></td><td>Search for secret doors / interact / confirm</td></tr>' +
        '</tbody></table>' +
        '<table class="g-tbl"><tbody>' +
          '<tr><td><b>1&ndash;9, 0</b></td><td>Pick a numbered menu option directly</td></tr>' +
          '<tr><td><b>Esc / Backspace</b></td><td>Cancel / step back (or click <b>&larr; Back</b>)</td></tr>' +
          '<tr><td><b>C</b></td><td>Camp &amp; menu (equip, spells, save/load, title)</td></tr>' +
          '<tr><td><b>F5 / F9</b></td><td>Quick save (outside combat) / Quick load anytime</td></tr>' +
          '<tr><td><b>V / T / N</b></td><td>Cycle view (retro/fine/vector) &middot; text pace &middot; mute</td></tr>' +
          '<tr><td><b>? / F1</b></td><td>Open or close this Reference Codex anytime</td></tr>' +
        '</tbody></table>' +
      '</div>' +
      '<h3>Combat &amp; Survival Rules</h3>' +
      '<ul class="g-list">' +
        '<li><b>Armour Class (AC):</b> Lower is better. Base AC is 10; armour, shields, helms, rings, high Agility, <b>Parry</b> (&minus;2 AC), <b>AEGIS</b> (&minus;2 AC), and <b>MURUS</b> (&minus;4 AC) all lower it further.</li>' +
        '<li><b>Status Effects:</b> <i>Poison</i> drains HP every combat round and every 4 steps (cure with PURA, Antivenin, a font, or the Almonry). <i>Sleep</i> skips turns and amplifies incoming melee hits by 1.5&times;. <i>Stun</i> skips turns and lowers evasion.</li>' +
        '<li><b>Item Restrictions:</b> Shop listings show class codes (<b>F</b> Fighter, <b>L</b> Templar, <b>S</b> Spellblade, <b>T</b> Thief, <b>P</b> Priest, <b>M</b> Mage) so you know who can equip an item before buying.</li>' +
        '<li><b>Saving &amp; Reloading:</b> The game auto-saves on entering Hollowmere, taking stairs, and defeating bosses. Press <b>F5</b> to quick-save anywhere outside combat, <b>F9</b> to quick-load your last save at any moment (even mid-combat), or use <b>Camp</b> to save, reload, or return to the title screen.</li>' +
        '<li><b>Log Scrollback:</b> Scroll the log box at the bottom to review earlier combat lines and clues.</li>' +
      '</ul>' +
      '<h3>Automap Legend</h3>' +
      '<div class="g-grid-2">' +
        '<div class="g-card"><b>Gold arrow</b> &mdash; Your company and facing direction.<br><b>Gold bar</b> &mdash; Wooden door (fades when opened).<br><b>Crimson bar</b> &mdash; Locked iron or bronze gate.</div>' +
        '<div class="g-card"><b>&#9650; / &#9660;</b> &mdash; Stairs up / stairs down.<br><b>Red square</b> &mdash; Chest, NPC, altar, wheel, or guardian.<br><b>Teal tile</b> &mdash; Deep water (impassable until drained).</div>' +
      '</div>' +
    '</div>';
  }

  function render() {
    const el = $('guide');
    if (!el) return;
    const tabsHtml = TABS.map((t, i) =>
      '<button class="g-tab' + (t.id === activeTab ? ' cur' : '') + '" data-tab="' + t.id + '">' +
      '<span class="g-k">' + (i + 1) + '</span>' + t.label + '</button>'
    ).join('');
    let body = '';
    if (activeTab === 'primer') body = renderPrimer();
    else if (activeTab === 'lore') body = renderLore();
    else if (activeTab === 'classes') body = renderClasses();
    else if (activeTab === 'spells') body = renderSpells();
    else body = renderPlayGuide();

    el.innerHTML =
      '<div class="g-panel" role="dialog" aria-modal="true" aria-label="Codex and Reference Guide">' +
        '<div class="g-head">' +
          '<div><div class="g-kicker">codex &amp; field guide</div><h2>The Reeve&rsquo;s Compendium</h2></div>' +
          '<button class="g-close" data-close="1" title="Close (Esc or ?)">Close &times;</button>' +
        '</div>' +
        '<div class="g-tabs">' + tabsHtml + '</div>' +
        '<div class="g-body" id="g-body">' + body + '</div>' +
        '<div class="g-foot">1&ndash;5 switch sections &nbsp;&middot;&nbsp; &larr; &rarr; step lessons &nbsp;&middot;&nbsp; Esc or ? return to the game untouched</div>' +
      '</div>';

    el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
      activeTab = b.dataset.tab; W.Audio.play('move'); render();
    }));
    el.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
      if (b.disabled) return;
      stepIdx = Math.max(0, Math.min(PRIMER_STEPS.length - 1, +b.dataset.step));
      W.Audio.play('move'); render();
    }));
    el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
    const bodyEl = $('g-body');
    if (bodyEl) bodyEl.scrollTop = 0;
  }

  function open(tab, step) {
    if (tab && TABS.some(t => t.id === tab)) activeTab = tab;
    if (step != null) stepIdx = Math.max(0, Math.min(PRIMER_STEPS.length - 1, step));
    openState = true;
    const el = $('guide');
    if (el) { el.hidden = false; render(); }
    W.Audio.play('select');
  }

  function close() {
    if (!openState) return;
    openState = false;
    const el = $('guide');
    if (el) { el.hidden = true; el.innerHTML = ''; }
    W.Audio.play('back');
  }

  function toggle(tab) {
    if (openState) close(); else open(tab);
  }

  function onKey(e) {
    if (!openState) return false;
    const k = e.key;
    if (k === 'Escape' || k === '?' || k === 'F1') { e.preventDefault(); close(); return true; }
    if (/^[1-5]$/.test(k)) { e.preventDefault(); activeTab = TABS[+k - 1].id; W.Audio.play('move'); render(); return true; }
    if (activeTab === 'primer' && (k === 'ArrowRight' || k === 'Enter' || k === ' ')) {
      e.preventDefault();
      if (stepIdx < PRIMER_STEPS.length - 1) { stepIdx++; W.Audio.play('move'); render(); }
      else close();
      return true;
    }
    if (activeTab === 'primer' && (k === 'ArrowLeft' || k === 'Backspace')) {
      e.preventDefault();
      if (stepIdx > 0) { stepIdx--; W.Audio.play('move'); render(); }
      return true;
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault();
      const idx = TABS.findIndex(t => t.id === activeTab);
      activeTab = TABS[(idx + (k === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length].id;
      W.Audio.play('move'); render();
      return true;
    }
    if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'PageUp' || k === 'PageDown') {
      const b = $('g-body');
      if (b) b.scrollBy({ top: (k === 'ArrowDown' ? 60 : k === 'ArrowUp' ? -60 : k === 'PageDown' ? 260 : -260) });
      e.preventDefault();
      return true;
    }
    e.preventDefault();
    return true;
  }

  function init() {
    const el = $('guide');
    if (el) el.addEventListener('click', e => { if (e.target === el) close(); });
    const btn = $('guide-btn');
    if (btn) btn.addEventListener('click', () => { W.Audio.init(); toggle(); });
  }

  return { init, open, close, toggle, onKey, spellSummary, isOpen: () => openState };
})();
