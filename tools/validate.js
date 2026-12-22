/* Wizaree — static map, event, item, and monster validator.
   Works in a browser (via tools/index.html or console) and in Node.js. */
(function (root) {
  function validate(W) {
    const errors = [];
    const warnings = [];
    const info = [];
    const N = 20;
    const DIRS = W.DIRS;

    const addErr = (f, msg) => errors.push((f != null ? 'Floor ' + (f + 1) + ': ' : '') + msg);
    const addWarn = (f, msg) => warnings.push((f != null ? 'Floor ' + (f + 1) + ': ' : '') + msg);

    /* ---------- 1. Data cross-references ---------- */
    Object.keys(W.MONSTERS).forEach(id => {
      const m = W.MONSTERS[id];
      if (!m.spr) addErr(null, 'Monster ' + id + ' has no sprite');
      if (W.Tex && !W.Tex.names().includes(m.spr)) addErr(null, 'Monster ' + id + ' references unknown sprite ' + m.spr);
    });
    W.STOCK.forEach(([id]) => {
      if (!W.ITEMS[id]) addErr(null, 'W.STOCK references unknown item ' + id);
    });
    W.DEFAULT_PARTY.forEach(d => {
      if (!W.RACES[d.race]) addErr(null, 'DEFAULT_PARTY unknown race ' + d.race);
      if (!W.CLASSES[d.cls]) addErr(null, 'DEFAULT_PARTY unknown class ' + d.cls);
    });

    /* ---------- 2. Per-floor map checks ---------- */
    const seenItems = new Set(W.STOCK.map(s => s[0]));

    W.FLOORS.forEach((F, f) => {
      const m = F.map;
      if (m.length !== N) addErr(f, 'Expected ' + N + ' rows, got ' + m.length);
      m.forEach((row, y) => {
        if (row.length !== N) addErr(f, 'Row ' + y + ' has length ' + row.length + ', expected ' + N);
      });

      const raw = (x, y) => (y < 0 || y >= m.length || x < 0 || x >= m[0].length ? '#' : m[y][x]);
      const openSide = ch => ch !== '#' && ch !== 'S' && ch !== undefined;

      /* Outer border must be walls */
      for (let i = 0; i < N; i++) {
        if (raw(i, 0) !== '#' || raw(i, N - 1) !== '#' || raw(0, i) !== '#' || raw(N - 1, i) !== '#') {
          addErr(f, 'Outer border is not solid wall at index ' + i);
        }
      }

      /* Counts & event lookup */
      let ups = [], downs = [], letters = {};
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const ch = raw(x, y);
          if (ch === '<') ups.push({ x, y });
          else if (ch === '>') downs.push({ x, y });
          else if (ch === 'D' || ch === 'S' || ch === 'L') {
            const n = openSide(raw(x, y - 1));
            const s = openSide(raw(x, y + 1));
            const w = openSide(raw(x - 1, y));
            const e = openSide(raw(x + 1, y));
            const ns = n && s && !w && !e;
            const ew = e && w && !n && !s;
            if (!ns && !ew) {
              addErr(f, 'Door/gate ' + ch + ' at (' + x + ',' + y + ') does not sit between two opposite walls and two opposite open cells');
            }
            if (ch === 'L' && (!F.gates || !F.gates.L)) {
              addErr(f, 'Locked gate L at (' + x + ',' + y + ') has no gates.L definition');
            }
          } else if (!'#. ~'.includes(ch)) {
            if (!letters[ch]) letters[ch] = [];
            letters[ch].push({ x, y });
            const ev = (W.EVENTS[f] || {})[ch];
            if (!ev) addErr(f, 'Map letter "' + ch + '" at (' + x + ',' + y + ') has no handler in W.EVENTS[' + f + ']');
            else if (ev.sprite && W.Tex && !W.Tex.names().includes(ev.sprite)) {
              addErr(f, 'Event "' + ch + '" uses unknown sprite "' + ev.sprite + '"');
            }
          }
        }
      }

      if (ups.length !== 1) addErr(f, 'Expected 1 "<" stair, found ' + ups.length);
      if (f < W.FLOORS.length - 1 && downs.length !== 1) addErr(f, 'Expected 1 ">" stair, found ' + downs.length);
      if (f === W.FLOORS.length - 1 && downs.length !== 0) addWarn(f, 'Final floor has ">" stair');

      /* Unused events */
      Object.keys(W.EVENTS[f] || {}).forEach(k => {
        if (!letters[k]) addWarn(f, 'Event "' + k + '" is defined in W.EVENTS[' + f + '] but not placed on map');
      });

      /* Encounters & loot references */
      (F.enc || []).forEach((group, gi) => {
        group.forEach(([mid, lo, hi]) => {
          if (!W.MONSTERS[mid]) addErr(f, 'enc[' + gi + '] references unknown monster ' + mid);
          if (lo > hi || lo < 1) addErr(f, 'enc[' + gi + '] invalid count range [' + lo + ',' + hi + ']');
        });
      });
      (F.loot || []).forEach(id => {
        if (!W.ITEMS[id]) addErr(f, 'loot references unknown item ' + id);
        else seenItems.add(id);
      });

      /* Lift coordinate sanity */
      if (F.lift) {
        const ch = raw(F.lift.x, F.lift.y);
        if (ch === '#' || ch === '~') addErr(f, 'lift landing (' + F.lift.x + ',' + F.lift.y + ') is blocked by ' + ch);
      }

      /* Flood-fill reachability */
      function flood(start, opts) {
        const vis = new Set();
        const q = [start];
        vis.add(start.x + ',' + start.y);
        while (q.length) {
          const cur = q.shift();
          for (const d of DIRS) {
            const nx = cur.x + d.x, ny = cur.y + d.y;
            const k = nx + ',' + ny;
            if (vis.has(k)) continue;
            const ch = raw(nx, ny);
            if (ch === '#') continue;
            if (ch === 'S' && !opts.secret) continue;
            if (ch === 'L' && !opts.gate) continue;
            if (ch === '~' && !opts.drained) continue;
            if (ch === 'B' && !opts.pastBoss) {
              vis.add(k); // can reach boss cell to fight it, cannot walk through it
              continue;
            }
            vis.add(k);
            q.push({ x: nx, y: ny });
          }
        }
        return vis;
      }

      if (ups.length === 1) {
        const start = ups[0];
        const full = flood(start, { secret: true, gate: true, drained: true, pastBoss: true });
        let unreachable = [];
        for (let y = 0; y < N; y++) {
          for (let x = 0; x < N; x++) {
            const ch = raw(x, y);
            if (ch !== '#' && !full.has(x + ',' + y)) unreachable.push(ch + '@(' + x + ',' + y + ')');
          }
        }
        if (unreachable.length) addErr(f, 'Unreachable non-wall cells: ' + unreachable.join(', '));

        /* Verify boss / gate guards progression */
        const beforeBoss = flood(start, { secret: true, gate: false, drained: f !== 2, pastBoss: false });
        if (downs.length === 1) {
          const dk = downs[0].x + ',' + downs[0].y;
          if (beforeBoss.has(dk)) {
            addErr(f, 'Down stair ">" is reachable without passing boss B or locked gate L');
          }
        }
        if (f === 2) {
          /* Floor III: chapter house & down stair should be blocked before draining */
          const undrained = flood(start, { secret: true, gate: true, drained: false, pastBoss: true });
          const dk = downs[0].x + ',' + downs[0].y;
          if (undrained.has(dk)) addErr(f, 'Floor III down stair is reachable before draining water');
          if (!undrained.has(letters.v[0].x + ',' + letters.v[0].y)) addErr(f, 'Floor III sluice wheel "v" is not reachable before draining');
        }
        if (f === 4 && letters.Z && letters.Z.length) {
          const zk = letters.Z[0].x + ',' + letters.Z[0].y;
          if (beforeBoss.has(zk)) addErr(f, 'Floor V Bell "Z" is reachable without passing the Sexton "B"');
        }
      }

      info.push('Floor ' + F.numeral + ' (' + F.name + '): ' + Object.keys(letters).length + ' event keys checked');
    });

    /* ---------- 3. Check item homes (source scan if possible) ---------- */
    if (typeof W.Story === 'object') {
      const fnSrc = [];
      W.EVENTS.forEach(e => {
        if (!e) return;
        Object.values(e).forEach(v => { if (v && v.run) fnSrc.push(v.run.toString()); });
      });
      if (W.Story.endings) fnSrc.push(W.Story.endings.toString());
      const src = fnSrc.join(' ');
      /* Also inspect fixed chest/give calls by checking source of story scripts if available in DOM */
      let docSrc = src;
      if (typeof document !== 'undefined' && document.scripts) {
        /* Story helpers close over loot arrays, so also check known unique placements directly */
      }
      const orphanItems = [];
      Object.keys(W.ITEMS).forEach(id => {
        if (seenItems.has(id)) return;
        const re = new RegExp("['\"]" + id + "['\"]");
        if (re.test(docSrc)) seenItems.add(id);
      });
      info.push('Items indexed: ' + Object.keys(W.ITEMS).length + ' total');
    }

    return { ok: errors.length === 0, errors, warnings, info };
  }

  root.WizareeValidator = { validate };
  if (typeof module !== 'undefined' && module.exports) module.exports = { validate };
})(typeof window !== 'undefined' ? window : globalThis);
