/* Wizaree — DOM interface: menus, log, roster, automap, pages. Everything async returns a Promise. */
W.UI = (function () {
  const $ = id => document.getElementById(id);
  const SPEEDS = [{ name: 'normal', v: 1 }, { name: 'brisk', v: 0.45 }, { name: 'fast', v: 0.12 }];
  let menu = null, waiting = null, input = null, speedIdx = 0, speed = 1;
  try { const sv = +localStorage.getItem('wizaree.speed'); if (SPEEDS[sv]) { speedIdx = sv; speed = SPEEDS[sv].v; } } catch (e) {}
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function init() {
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', () => W.Audio.init(), { passive: true });
    $('pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { W.Audio.init(); press(b.dataset.k); } });
    $('view').addEventListener('click', e => { if (!e.target.closest('button')) skip(); });
    $('log').addEventListener('click', skip);
    const mb = $('mute-btn');
    if (mb) mb.addEventListener('click', () => { W.Audio.init(); log(W.Audio.toggle() ? 'Sound off.' : 'Sound on.'); if (!menu && W.Game && W.Game.exploring()) idle(); });
    if (W.Guide) W.Guide.init();
    idle();
  }
  function skip() { if (waiting) { const w = waiting; waiting = null; clearTimeout(w.timer); w.resolve(); return true; } return false; }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    W.Audio.init();
    if (W.Guide && W.Guide.isOpen()) return W.Guide.onKey(e);
    if (input) return;
    if (e.key === '?' || e.key === 'F1') { e.preventDefault(); if (W.Guide) W.Guide.toggle(); return; }
    if (e.key === 'F5') { e.preventDefault(); if (W.Game && W.Game.quickSave) W.Game.quickSave(); return; }
    if (e.key === 'F9') { e.preventDefault(); if (W.Game && W.Game.quickLoad) W.Game.quickLoad(); return; }
    let k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', 'Escape', 'Backspace', 'Tab'].includes(e.key) || /^[a-z0-9]$/.test(k)) e.preventDefault();
    if (e.repeat && (menu || waiting)) return;
    press(k);
  }
  function press(k) {
    if (k === '?' && W.Guide) return W.Guide.toggle();
    if (k === 'F5' && W.Game && W.Game.quickSave) return W.Game.quickSave();
    if (k === 'F9' && W.Game && W.Game.quickLoad) return W.Game.quickLoad();
    if (menu) return menuKey(k);
    if (skip()) return;
    if (W.Game) W.Game.key(k);
  }

  /* ---------- log ---------- */
  function log(html, cls) {
    const el = $('log'), p = document.createElement('p');
    if (cls) p.className = cls;
    p.innerHTML = html; el.appendChild(p);
    while (el.children.length > 60) el.removeChild(el.firstChild);
    el.scrollTop = el.scrollHeight;
  }
  function pause(ms) {
    return new Promise(resolve => { waiting = { resolve, timer: setTimeout(() => { waiting = null; resolve(); }, ms * speed) }; });
  }
  function say(html, cls, ms) { log(html, cls); return pause(ms == null ? 520 : ms); }

  /* ---------- menus ---------- */
  function menuOpts(o) {
    // options: [{label, value, hint, disabled}]  -> resolves to value, or null when cancelled
    return new Promise(resolve => {
      const box = o.container ? $(o.container) : $('cmd');
      let idx = o.options.findIndex(x => !x.disabled);
      if (o.start != null && o.options[o.start] && !o.options[o.start].disabled) idx = o.start;
      menu = { o, box, idx, resolve };
      drawMenu();
    });
  }
  function drawMenu() {
    if (W.Game && W.Game.G) where();
    const { o, box, idx } = menu;
    let h = '';
    if (!o.container) {
      if (o.title) h += '<div class="m-title">' + o.title + '</div>';
      if (o.text) h += '<div class="m-text">' + o.text + '</div>';
    }
    o.options.forEach((x, i) => {
      const key = i < 9 ? String(i + 1) : (i === 9 ? '0' : '');
      h += '<button class="opt' + (i === idx ? ' cur' : '') + '" data-i="' + i + '"' + (x.disabled ? ' disabled' : '') + '>' +
        (o.container ? '' : '<span class="k">' + key + '</span>') + '<span class="l">' + x.label + '</span>' + (x.hint ? '<span class="h">' + x.hint + '</span>' : '') + '</button>';
    });
    if (!o.container && o.options.some(x => x.desc)) h += '<div class="m-desc"></div>';
    if (!o.container) {
      h += '<div class="m-foot">' +
        (o.cancel ? '<button class="m-foot-btn" data-act="back" title="Go back (Esc)">&larr; Back <small>(Esc)</small></button>' : '<span></span>') +
        '<button class="m-foot-btn" data-act="codex" title="Reference Codex (? or F1)">? Codex</button></div>';
    }
    box.innerHTML = h;
    updateDesc();
    box.querySelectorAll('button.opt').forEach(b => {
      b.addEventListener('click', () => { W.Audio.init(); choose(+b.dataset.i); });
      b.addEventListener('mouseenter', () => { if (menu && !b.disabled && menu.idx !== +b.dataset.i) { menu.idx = +b.dataset.i; mark(); if (menu.o.onFocus) menu.o.onFocus(menu.o.options[menu.idx]); } });
    });
    const backBtn = box.querySelector('[data-act="back"]');
    if (backBtn) backBtn.addEventListener('click', () => { W.Audio.init(); cancelMenu(); });
    const codexBtn = box.querySelector('[data-act="codex"]');
    if (codexBtn) codexBtn.addEventListener('click', () => { W.Audio.init(); if (W.Guide) W.Guide.toggle(); });
    const cur = box.querySelector('.cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    if (o.onFocus && o.options[idx]) o.onFocus(o.options[idx]);
  }
  function updateDesc() {
    if (!menu) return;
    const d = menu.box.querySelector('.m-desc');
    if (d) d.innerHTML = (menu.o.options[menu.idx] && menu.o.options[menu.idx].desc) || '';
  }
  function mark() {
    menu.box.querySelectorAll('button.opt').forEach(b => {
      const on = +b.dataset.i === menu.idx; b.classList.toggle('cur', on);
      if (on && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
    });
    updateDesc();
  }
  function cancelMenu() {
    if (!menu || !menu.o.cancel) return;
    const m = menu; menu = null; W.Audio.play('back');
    if (!m.o.container) idle();
    m.resolve(null);
  }
  function choose(i) {
    if (!menu) return;
    const x = menu.o.options[i]; if (!x || x.disabled) return;
    const m = menu; menu = null; W.Audio.play('select');
    if (!m.o.container) idle(); else m.box.innerHTML = '';
    m.resolve(x.value);
  }
  function menuKey(k) {
    const n = menu.o.options.length;
    const step = d => {
      let i = menu.idx;
      for (let c = 0; c < n; c++) { i = (i + d + n) % n; if (!menu.o.options[i].disabled) break; }
      if (i !== menu.idx) { menu.idx = i; W.Audio.play('move'); mark(); if (menu.o.onFocus) menu.o.onFocus(menu.o.options[i]); }
    };
    if (k === 'ArrowUp' || k === 'w') step(-1);
    else if (k === 'ArrowDown' || k === 's') step(1);
    else if (k === 'Enter' || k === ' ') choose(menu.idx);
    else if ((k === 'Escape' || k === 'Backspace') && menu.o.cancel) cancelMenu();
    else if (/^[0-9]$/.test(k)) { const i = k === '0' ? 9 : +k - 1; if (i < n) choose(i); }
  }
  const pick = (title, text, options, cancel, extra) => menuOpts(Object.assign({ title, text, options, cancel }, extra || {}));
  const confirm = (title, text) => pick(title, text, [{ label: 'Yes', value: true }, { label: 'No', value: false }], true).then(v => !!v);
  const cont = (title, label) => pick(title || '', '', [{ label: label || 'Continue', value: 1 }], false);

  function ask(title, text, def, max) {
    return new Promise(resolve => {
      $('cmd').innerHTML = '<div class="m-title">' + title + '</div><div class="m-text">' + text + '</div><input id="ask" maxlength="' + (max || 12) + '" value="' + esc(def || '') + '" autocomplete="off" spellcheck="false">' +
        '<div class="m-foot"><button class="m-foot-btn" data-act="back">&larr; Back <small>(Esc)</small></button><button class="m-foot-btn primary" data-act="ok">Accept <small>(Enter)</small></button></div>';
      const el = $('ask'); input = el; el.focus(); el.select();
      const finish = ok => {
        const v = ok ? el.value.trim() : null;
        input = null; idle();
        W.Audio.play(ok ? 'select' : 'back');
        resolve(v || null);
      };
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(e.key === 'Enter'); }
      });
      $('cmd').querySelector('[data-act="back"]').addEventListener('click', () => finish(false));
      $('cmd').querySelector('[data-act="ok"]').addEventListener('click', () => finish(true));
    });
  }

  function abort() {
    menu = null; input = null;
    if (waiting) { clearTimeout(waiting.timer); waiting = null; }
    if (W.Guide && W.Guide.isOpen()) W.Guide.close();
    closePage();
    $('cmd').innerHTML = '';
    const tm = $('title-menu'); if (tm) tm.innerHTML = '';
  }

  /* ---------- idle command panel ---------- */
  function idle() {
    const box = $('cmd');
    if (!W.Game || !W.Game.exploring()) { box.innerHTML = ''; $('pad').hidden = true; return; }
    $('pad').hidden = false;
    if (W.Game.busy) { box.innerHTML = '<div class="m-text">&hellip;</div>'; return; }
    const rows = [['W / &uarr;', 'forward', 'w'], ['S / &darr;', 'back', 's'], ['A D / &larr; &rarr;', 'turn', null], ['Q E', 'sidestep', null],
      ['Space', 'search / use', ' '], ['C', 'camp &amp; menu', 'c'],
      ['F5', 'quick save', 'F5'], ['F9', 'quick load', 'F9'],
      ['V', 'view: ' + W.World.mode, 'v'],
      ['T', 'pace: ' + SPEEDS[speedIdx].name, 't'], ['N', W.Audio.muted ? 'sound: off' : 'sound: on', 'n'],
      ['?', 'codex &amp; guide', '?']];
    box.innerHTML = '<div class="m-title">Explore</div><div class="keys">' +
      rows.map(r => '<kbd>' + r[0] + '</kbd>' + (r[2] ? '<button data-k="' + r[2] + '">' + r[1] + '</button>' : '<span>' + r[1] + '</span>')).join('') + '</div>';
    box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { W.Audio.init(); press(b.dataset.k); }));
  }

  /* ---------- page overlay ---------- */
  function page(o) {
    const el = $('page');
    el.className = o.veil ? 'veil' : '';
    el.innerHTML = (o.kicker ? '<div class="kicker">' + o.kicker + '</div>' : '') + (o.title ? '<h2>' + o.title + '</h2>' : '') + (o.html || '');
    el.hidden = false; el.scrollTop = 0;
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  }
  function closePage() { $('page').hidden = true; $('page').innerHTML = ''; }
  const prose = (paras, cls) => '<div class="prose' + (cls ? ' ' + cls : '') + '">' + paras.map(p => '<p>' + p + '</p>').join('') + '</div>';
  /* A sequence of prose pages, each waiting for Continue. */
  async function tell(kicker, title, pages, veil) {
    for (const p of pages) { page({ kicker, title, html: prose(Array.isArray(p) ? p : [p]), veil }); await cont(title); }
    closePage();
  }

  /* ---------- roster ---------- */
  function roster(active) {
    const G = W.Game.G, el = $('roster');
    if (!G || !G.party.length) { el.innerHTML = ''; return; }
    let h = '';
    for (let i = 0; i < 6; i++) {
      const c = G.party[i];
      if (!c) { h += '<div class="pc empty">&mdash;</div>'; continue; }
      const dead = c.hp <= 0, pct = Math.max(0, Math.round(100 * c.hp / c.maxhp));
      let st = 'ok', sc = 'ok';
      if (dead) { st = 'dead'; sc = 'dead'; } else if (c.stun > 0) { st = 'stunned'; sc = 'ill'; } else if (c.sleep > 0) { st = 'asleep'; sc = 'ill'; } else if (c.poison) { st = 'poisoned'; sc = 'ill'; }
      else if (W.Rules.canLevel(c)) { st = 'rest to advance'; sc = 'ill'; }
      const sl = W.Rules.slotText(c);
      h += '<div class="pc' + (dead ? ' dead' : '') + (i === active ? ' act' : '') + '" data-i="' + i + '">' +
        '<div class="nm">' + esc(c.name) + '</div>' +
        '<div class="cl"><span>' + W.CLASSES[c.cls].name + ' <b>' + c.level + '</b></span><span>ac ' + W.Rules.ac(c) + '</span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="hp"><span><b>' + Math.max(0, c.hp) + '</b> / ' + c.maxhp + '</span><span class="pips">' + sl + '</span></div>' +
        '<div class="st ' + sc + '">' + (i < 3 ? 'front' : 'rear') + ' &middot; ' + st + '</div></div>';
    }
    el.innerHTML = h;
  }
  function pcFx(i, cls) {
    const el = $('roster').children[i]; if (!el) return;
    el.classList.remove('hit', 'heal'); void el.offsetWidth; el.classList.add(cls);
  }

  /* ---------- automap ---------- */
  function map() {
    const cv = $('map'), c = cv.getContext('2d'), G = W.Game.G, S = cv.width;
    c.fillStyle = '#090705'; c.fillRect(0, 0, S, S);
    if (!G || G.inTown || !G.party.length) {
      c.strokeStyle = '#3b3024'; c.lineWidth = 2; c.strokeRect(14, 14, S - 28, S - 28);
      c.strokeStyle = '#8e2413'; c.beginPath(); c.moveTo(150, 70); c.lineTo(150, 84);
      c.moveTo(150, 84); c.bezierCurveTo(110, 90, 108, 150, 104, 180); c.lineTo(88, 206); c.lineTo(212, 206); c.lineTo(196, 180); c.bezierCurveTo(192, 150, 190, 90, 150, 84); c.stroke();
      c.fillStyle = '#8e2413'; c.beginPath(); c.arc(150, 218, 8, 0, 7); c.fill();
      c.fillStyle = '#6b5f4c'; c.font = '15px "Fell SC", serif'; c.textAlign = 'center'; c.fillText('no map is needed above', 150, 262);
      return;
    }
    const f = G.floor, m = W.FLOORS[f].map, n = m.length, cs = S / n, seen = G.seen[f];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (!seen[y * n + x]) continue;
      const ch = W.Game.cell(x, y, f), px = x * cs, py = y * cs;
      if (ch === '#' || ch === 'S') { c.fillStyle = '#2b241c'; c.fillRect(px, py, cs, cs); c.fillStyle = '#3a3026'; c.fillRect(px + 1, py + 1, cs - 2, 2); continue; }
      c.fillStyle = ch === '~' ? '#1d4a46' : '#6a5c48'; c.fillRect(px, py, cs, cs);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(px, py, cs, 1); c.fillRect(px, py, 1, cs);
      if (ch === 'D' || ch === 'L') {
        c.fillStyle = W.Game.isOpen(x, y, f) ? '#a58f62' : (ch === 'L' ? '#c7391f' : '#cda653');
        const ns = W.Game.cell(x, y - 1, f) !== '#' && W.Game.cell(x, y - 1, f) !== 'S';
        if (ns) c.fillRect(px + 1, py + cs / 2 - 2, cs - 2, 4); else c.fillRect(px + cs / 2 - 2, py + 1, 4, cs - 2);
      } else if (ch === '<' || ch === '>') {
        c.fillStyle = '#0b0907'; c.font = 'bold ' + Math.floor(cs) + 'px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(ch === '<' ? '\u25B2' : '\u25BC', px + cs / 2, py + cs / 2 + 1);
      }
      if (W.Game.objectAt(x, y, f)) { c.fillStyle = '#c7391f'; c.fillRect(px + cs / 2 - 2.5, py + cs / 2 - 2.5, 5, 5); }
    }
    const px = G.x * cs + cs / 2, py = G.y * cs + cs / 2;
    c.save(); c.translate(px, py); c.rotate(G.dir * Math.PI / 2);
    c.fillStyle = '#ffd24a'; c.strokeStyle = '#0b0907'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, -cs * 0.48); c.lineTo(cs * 0.36, cs * 0.38); c.lineTo(0, cs * 0.16); c.lineTo(-cs * 0.36, cs * 0.38); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  function where() {
    const G = W.Game.G, st = $('status');
    if (!G || !G.party.length) {
      $('where-name').textContent = 'Hollowmere'; $('where-dir').textContent = '';
      if (st) st.hidden = true;
      return;
    }
    if (st) {
      st.hidden = false;
      $('st-gold').textContent = G.gold + ' gold';
      const fx = [];
      if (G.light > 0) fx.push('light');
      if (G.ward > 0) fx.push('ward \u00D7' + G.ward);
      $('st-fx').textContent = fx.join(' \u00B7 ');
    }
    if (G.inTown) { $('where-name').textContent = 'Hollowmere'; $('where-dir').textContent = ''; return; }
    $('where-name').textContent = W.FLOORS[G.floor].numeral + ' \u00B7 ' + W.FLOORS[G.floor].name;
    $('where-dir').textContent = W.DIRS[G.dir].n;
  }

  /* ---------- effects ---------- */
  function retrigger(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function banner(kicker, text) { const b = $('banner'); b.innerHTML = '<small>' + kicker + '</small>' + text; retrigger(b, 'show'); }
  function flash(color) { const f = $('flash'); f.style.background = color || '#fff'; retrigger(f, 'on'); }
  function shake() { retrigger($('view'), 'shake'); }
  function toll() { retrigger($('view'), 'toll'); shake(); }
  function foes(groups, hot) {
    $('foes').innerHTML = (groups || []).map(g => {
      const n = g.members.filter(m => m.hp > 0).length; if (!n) return '';
      const z = g.members.filter(m => m.hp > 0 && m.sleep > 0).length;
      return '<div class="foe' + (g === hot ? ' hot' : '') + '"><b>' + n + '</b>' + (n > 1 ? g.def.pl : g.def.n) + (z ? '<i>' + z + ' asleep</i>' : '') + '</div>';
    }).join('');
  }
  function title(show) { $('title').hidden = !show; }

  function cycleSpeed() {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    speed = SPEEDS[speedIdx].v;
    try { localStorage.setItem('wizaree.speed', String(speedIdx)); } catch (e) {}
    return SPEEDS[speedIdx].name;
  }

  return { init, log, say, pause, pick, confirm, cont, ask, abort, menu: menuOpts, idle, page, closePage, prose, tell, roster, pcFx, map, where, banner, flash, shake, toll, foes, title, esc,
    clearLog() { $('log').innerHTML = ''; }, get busy() { return !!menu || !!waiting || !!input; }, setSpeed(s) { speed = s; }, cycleSpeed };
})();
