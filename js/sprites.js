/* Wizaree — pixel sprites and procedural textures, all drawn to canvas at load. */
(function () {
  const FIXED = { k: '#0a0807', d: '#1a1412', w: '#e9e2cf', m: '#9aa0a8', r: '#b3261c', g: '#d9b24a', e: '#ffd24a', s: '#c9a88a' };

  /* Rows of 8 are mirrored left-to-right; rows of 16 are drawn as given. */
  const ART = {
    rat: ['........', '........', '........', '........', '..cc....', '.caac...', '.caabaaa', '..bbaaaa', '...aaeaa', '...aaaaa', '...baaac', '..baaacc', '..baaaaw', '.bbaaaaa', '.b.ba.ba', '....k..k'],
    bat: ['........', '........', 'b.......', 'bb.....b', 'bab...ba', 'baab.baa', 'baaabaaa', 'baaaaaea', '.baaaaaa', '.bab.baw', '..b...ba', '.......b', '........', '........', '........', '........'],
    hollow: ['........', '.....sss', '....ssss', '....sdds', '....ssss', '.....sdd', '.....bss', '..aaaaaa', '.aaaaaaa', '.asaabaa', '.as.aaaa', '.as.aaba', '.ss.abaa', '....aa..', '....aa..', '...kkk..'],
    rogue: ['........', '.....aaa', '....aaaa', '....asss', '....aees', '....asss', '.....bbb', '..aaaaaa', '.aaaabaa', '.aa.aaba', '.sa.aaaa', '.m..aaaa', '.m..baab', '.m..aa..', '....bb..', '...kkk..'],
    cultist: ['.......a', '......aa', '.....aaa', '.s...add', '.s...aed', '.a...add', '.aa.aaaa', '..aaaaaa', '...aaaba', '...aaaba', '...aaaba', '..aaaaba', '..aaabaa', '.aaaabaa', '.aaabbaa', '.bbbbbbb'],
    skeleton: ['........', '.....aaa', '....aaca', '....akka', '....aaaa', '.....aka', '......ba', '..aaaaaa', '.a..akak', '.a.baaaa', '.a..akak', '.a...baa', '.c..aa..', '....a...', '....a...', '...aa...'],
    slime: ['........', '........', '........', '........', '........', '........', '.....ccc', '...ccaaa', '..caaaaa', '.caaeaaa', '.aaaeaaa', 'caaaaaaa', 'aaaaabbd', 'aaaaaabb', 'baaaaaaa', '.bbbbbbb'],
    spider: ['........', '........', '........', '.b...b..', 'b.b.b.b.', 'b..b..ba', '...b.baa', '.bbbbaea', 'b...baaa', '..bbbaea', '.b..baaa', 'b..b.baw', 'b.b...b.', '..b.....', '........', '........'],
    hound: ['........', '........', '...b....', '...ab...', '...aabaa', '...aaaaa', '...aeaaa', '...aaaaa', '....aacc', '....bakk', '..aaawrw', '.aaaaaaa', '.aaaaaab', '.aab.aab', '.aa..aa.', '.kk..kk.'],
    wisp: ['........', '........', '.......c', '......ca', '.....caa', '....caaa', '....aacc', '...aacee', '...aaccc', '...baacc', '....baaa', '.....baa', '......ba', '.......b', '........', '........'],
    wraith: ['......aa', '.....aaa', '....aadd', '....aded', '....aadd', '.a...aaa', 'aa..aaaa', '.aaaaaaa', '..aaaaba', '...aaaba', '...aaaba', '...aabaa', '...abaa.', '..a.ba.a', '....b..a', '.......b'],
    golem: ['........', '....bbbb', '....baaa', '....baee', '....baaa', '..bbbbbb', '.baaaaaa', '.bacaaab', '.ba.aaca', 'bbab.aaa', 'baab.aaa', 'baab.bbb', '.bb..bbb', '....baa.', '....baa.', '...bbbb.'],
    knight: ['.......m', '.....aaa', '....aaca', '....akka', '....aaaa', '.m...bbb', '.m.aaaaa', '.maacaaa', '.mabaaca', '.ma.aaaa', '.s..aaba', '.m..baab', '....aa..', '....aa..', '....ab..', '...kkk..'],
    imp: ['...c....', '...ac...', '....aaaa', '....aeaa', 'b...aaaa', 'bb..awwa', 'bab..aaa', 'baabaaaa', '.baaaaca', '..b.aaaa', '....aaaa', '....baab', '....aa..', '....aa..', '...ca...', '..cc....'],
    brute: ['........', '.....sss', '....ssss', '....sdss', '....ssss', '...ssbbs', '..aaaaaa', '.aaaaaaa', 'aaaaccca', 'ass.cccc', 'ass.cccc', '.ss.cccc', '....accc', '....aaaa', '....aaa.', '...kkkk.'],
    sexton: ['...aaaaa', '..aaaaaa', '.....sss', '.....ses', '.....sss', '.....www', '..aaaaww', '.aaaaaaa', '.aaaabaa', '.sa.aaba', '.m..aaba', 'mmm.aaba', '.m..aaba', '....aaba', '...aaaba', '..bbbbbb'],
    leech: ['........', '........', '.....aaa', '....aaww', '....awrr', '....aawr', '....aaww', '.....aaa', '.....baa', '.....baa', '....baaa', '...baaaa', '..baaaab', '.baaaabb', '.baaabb.', '..bbbb..'],
    chest: ['........', '........', '........', '........', '........', '........', '..bbbbbb', '.baaaaaa', '.bamaaaa', '.baaaaag', '.bmmmmgg', '.baaaaag', '.baaaaaa', '.bamaaaa', '.bbbbbbb', '........'],
    fountain: ['........', '........', '........', '........', '.......c', '......cc', '.......c', '.aaaaaaa', 'aacccccc', 'aabccbcc', '.aaaaaaa', '...baaaa', '....baaa', '....baaa', '...bbaaa', '..bbbbbb'],
    npc: ['........', '....bbbb', '...bbbbb', '....ssss', '....sdss', '....ssss', '.....sww', '..aaaaaa', '.aaaaaaa', '.aa.aaaa', '.as.aaba', '.s..aaaa', '....bbbb', '....aa..', '....aa..', '...kkk..'],
    plaque: ['........', '........', '........', '..bbbbbb', '.baaaaaa', '.badddda', '.baaaaaa', '.baddadd', '.baaaaaa', '.badddda', '.baaaaaa', '.baddadd', '.baaaaaa', '.bbbbbbb', '..b.....', '..b.....'],
    wheel: ['........', '.....mmm', '...mm..m', '..m.m..m', '.m...m.m', '.m....mm', '.mmmmmmm', '.m....mm', '.m...m.m', '..m.m..m', '...mm..m', '.....mmm', '......bb', '......bb', '.....bbb', '....bbbb'],
    windlass: ['bbbbbbbb', 'b......w', 'b......w', 'b......w', 'b......w', 'b......w', 'b.....mm', 'b.....mm', 'b......w', 'b......w', 'b....aaa', 'b...aaaa', 'b...a..a', 'b...aaaa', 'b...aaaa', 'bbbbbbbb'],
    altar: ['........', '........', '........', '........', '........', '...g...g', '..gm..w.', '.aaaaaaa', '.acccccc', '.abbbbbb', '..ba.aaa', '..ba.aaa', '..ba.aaa', '..ba.aaa', '.bbbbbbb', '........'],
    bell: ['.......m', '......mm', '.....aaa', '....aaaa', '....acaa', '...aacaa', '...acaaa', '...acaaa', '..aacaaa', '..acaaaa', '..acaaab', '.aacaaab', '.acaaabb', 'aaaaabbb', 'bbbbbbbb', '.....kkk']
  };

  const OBJ_PAL = {
    chest: { a: '#7a5230', b: '#3f2a18', c: '#a67a4a' },
    fountain: { a: '#8a8a84', b: '#55554f', c: '#7fd0c4' },
    npc: { a: '#6a5a3a', b: '#3a2f1e', c: '#8a7a5a' },
    plaque: { a: '#8d887c', b: '#56524a', c: '#aaa598', d: '#3a372f' },
    wheel: { a: '#7a6a50', b: '#4a3f30', m: '#8a6a3a' },
    windlass: { a: '#7a5230', b: '#4a3520', w: '#c9b78a', m: '#8a8a84' },
    altar: { a: '#8a8478', b: '#4f4b43', c: '#a9a394' },
    bell: { a: '#b88a3a', b: '#6a4a18', c: '#f0d080', m: '#6a4a18' }
  };

  function mulberry(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgb(a) { return 'rgb(' + a.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',') + ')'; }
  function shade(c, k) { return rgb(hex(c).map(v => v * k)); }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function noise(ctx, w, h, amt, rnd) {
    const im = ctx.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const n = (rnd() - 0.5) * amt;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    ctx.putImageData(im, 0, 0);
  }
  function tex(c, repeat) {
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  }

  const cache = {};
  function spriteCanvas(name, pal) {
    const rows = ART[name] || ART.hollow;
    const c = canvas(16, rows.length), ctx = c.getContext('2d');
    const P = Object.assign({}, FIXED, OBJ_PAL[name] || {}, pal || {});
    rows.forEach((row, y) => {
      const full = row.length === 16 ? row : row + row.split('').reverse().join('');
      for (let x = 0; x < 16; x++) {
        const ch = full[x];
        if (ch === '.' || !P[ch]) continue;
        ctx.fillStyle = P[ch]; ctx.fillRect(x, y, 1, 1);
      }
    });
    return c;
  }
  function sprite(name, pal) {
    const key = name + JSON.stringify(pal || 0);
    if (!cache[key]) {
      const t = tex(spriteCanvas(name, pal));
      t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
      cache[key] = t;
    }
    return cache[key];
  }

  function blocks(ctx, S, bw, bh, cols, rnd, stagger) {
    ctx.fillStyle = cols[1]; ctx.fillRect(0, 0, S, S);
    for (let y = 0, r = 0; y < S; y += bh, r++) {
      const off = stagger && r % 2 ? bw / 2 : 0;
      for (let x = -bw; x < S; x += bw) {
        const k = 0.8 + rnd() * 0.4;
        ctx.fillStyle = shade(cols[0], k);
        ctx.fillRect(x + off + 1, y + 1, bw - 1, bh - 1);
        ctx.fillStyle = shade(cols[2], k * 0.9);
        ctx.fillRect(x + off + 1, y + 1, bw - 2, 1);
      }
    }
  }

  function wallCanvas(theme, seed, secret) {
    const S = 64, c = canvas(S, S), ctx = c.getContext('2d'), rnd = mulberry(seed), cols = theme.wallCol;
    if (theme.wall === 'brick') {
      blocks(ctx, S, 16, 8, cols, rnd, true);
    } else if (theme.wall === 'bone') {
      blocks(ctx, S, 16, 16, cols, rnd, false);
      for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) {
        if ((bx + by) % 2) continue;
        const x = bx * 16 + 4, y = by * 16 + 4;
        ctx.fillStyle = '#17130f'; ctx.fillRect(x, y, 9, 9);
        ctx.fillStyle = '#d9cfb2'; ctx.fillRect(x + 2, y + 1, 5, 5); ctx.fillRect(x + 3, y + 6, 3, 2);
        ctx.fillStyle = '#17130f'; ctx.fillRect(x + 3, y + 3, 1, 2); ctx.fillRect(x + 5, y + 3, 1, 2);
      }
    } else if (theme.wall === 'wet') {
      blocks(ctx, S, 21, 13, cols, rnd, true);
      for (let i = 0; i < 9; i++) {
        const x = Math.floor(rnd() * S), len = 8 + Math.floor(rnd() * 30);
        ctx.fillStyle = rnd() < 0.5 ? 'rgba(60,110,80,.5)' : 'rgba(20,40,40,.55)';
        ctx.fillRect(x, 0, 1 + Math.floor(rnd() * 2), len);
      }
    } else if (theme.wall === 'brass') {
      blocks(ctx, S, 32, 32, cols, rnd, false);
      ctx.fillStyle = 'rgba(255,120,30,.35)';
      ctx.fillRect(0, 31, S, 1); ctx.fillRect(31, 0, 1, S);
      ctx.fillStyle = cols[2];
      for (let y = 4; y < S; y += 8) for (let x = 4; x < S; x += 8) {
        if ((x % 32 === 4 || x % 32 === 28) || (y % 32 === 4 || y % 32 === 28)) ctx.fillRect(x, y, 1, 1);
      }
    } else {
      blocks(ctx, S, 32, 16, cols, rnd, true);
      ctx.fillStyle = shade(cols[2], 1.25);
      for (let y = 4; y < S; y += 4) {
        if (y % 16 === 0) continue;
        let x = 2 + Math.floor(rnd() * 3);
        while (x < S - 3) { const w = 2 + Math.floor(rnd() * 5); ctx.fillRect(x, y, Math.min(w, S - 2 - x), 1); x += w + 1 + Math.floor(rnd() * 3); }
      }
    }
    if (secret) {
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      let x = 30;
      for (let y = 6; y < 58; y++) { ctx.fillRect(x, y, 1, 1); if (rnd() < 0.35) x += rnd() < 0.5 ? -1 : 1; }
    }
    noise(ctx, S, S, 26, rnd);
    return c;
  }

  function floorCanvas(theme, seed) {
    const S = 64, c = canvas(S, S), ctx = c.getContext('2d'), rnd = mulberry(seed);
    blocks(ctx, S, 32, 32, [theme.floorCol[0], theme.floorCol[1], theme.floorCol[0]], rnd, true);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    for (let i = 0; i < 14; i++) ctx.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * S), 1 + Math.floor(rnd() * 3), 1);
    noise(ctx, S, S, 22, rnd);
    return c;
  }
  function ceilCanvas(theme, seed) {
    const S = 64, c = canvas(S, S), ctx = c.getContext('2d'), rnd = mulberry(seed);
    ctx.fillStyle = theme.ceil; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(0, 0, S, 3); ctx.fillRect(0, 30, S, 3);
    noise(ctx, S, S, 18, rnd);
    return c;
  }
  function doorCanvas() {
    const c = canvas(32, 48), ctx = c.getContext('2d'), rnd = mulberry(77);
    for (let x = 0; x < 32; x += 6) {
      ctx.fillStyle = shade('#5f4126', 0.8 + rnd() * 0.35); ctx.fillRect(x, 0, 6, 48);
      ctx.fillStyle = '#1e140b'; ctx.fillRect(x, 0, 1, 48);
    }
    ctx.fillStyle = '#2a2927';
    [5, 22, 39].forEach(y => { ctx.fillRect(0, y, 32, 4); });
    ctx.fillStyle = '#6f6e6a';
    [5, 22, 39].forEach(y => { for (let x = 2; x < 32; x += 6) ctx.fillRect(x, y + 1, 1, 1); });
    ctx.fillStyle = '#b89a52'; ctx.fillRect(24, 27, 3, 5); ctx.fillStyle = '#1e140b'; ctx.fillRect(25, 29, 1, 2);
    noise(ctx, 32, 48, 18, rnd);
    return c;
  }
  function gateCanvas() {
    const c = canvas(32, 48), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 32, 48);
    for (let x = 1; x < 32; x += 6) { ctx.fillStyle = '#3c3a36'; ctx.fillRect(x, 0, 2, 48); ctx.fillStyle = '#77736a'; ctx.fillRect(x, 0, 1, 48); }
    ctx.fillStyle = '#2e2c29';
    [6, 20, 34].forEach(y => ctx.fillRect(0, y, 32, 3));
    ctx.fillStyle = '#b89a52'; ctx.fillRect(13, 18, 6, 7); ctx.fillStyle = '#0a0807'; ctx.fillRect(15, 20, 2, 3);
    return c;
  }
  function waterCanvas() {
    const S = 32, c = canvas(S, S), ctx = c.getContext('2d'), rnd = mulberry(5);
    ctx.fillStyle = '#12302e'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(120,200,180,.35)' : 'rgba(10,25,25,.5)';
      ctx.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * S), 2 + Math.floor(rnd() * 5), 1);
    }
    return c;
  }
  function stepCanvas(theme) {
    const c = canvas(16, 16), ctx = c.getContext('2d'), rnd = mulberry(9);
    ctx.fillStyle = theme.floorCol[0]; ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = theme.wallCol[2]; ctx.fillRect(0, 0, 16, 2);
    noise(ctx, 16, 16, 20, rnd);
    return c;
  }

  W.Tex = {
    sprite, spriteCanvas,
    wall: (theme, f) => tex(wallCanvas(theme, 100 + f * 7), true),
    secret: (theme, f) => tex(wallCanvas(theme, 100 + f * 7, true), true),
    floor: (theme, f) => tex(floorCanvas(theme, 300 + f * 5), true),
    ceil: (theme, f) => tex(ceilCanvas(theme, 500 + f * 3), true),
    step: theme => tex(stepCanvas(theme), true),
    door: () => cache._door || (cache._door = tex(doorCanvas())),
    gate: () => cache._gate || (cache._gate = tex(gateCanvas())),
    water: () => cache._water || (cache._water = tex(waterCanvas(), true)),
    names: () => Object.keys(ART)
  };
})();
