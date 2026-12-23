/* Wizaree — three.js dungeon renderer. Grid cells are CS wide; the camera steps between cell centres. */
W.World = (function () {
  const CS = 2, WH = 2.2, EYE = 1.05, BACK = 0.62;
  const MODES = ['retro', 'fine', 'vector'];
  let renderer, scene, camera, torch, ambient, canvasEl;
  let level = null, floorIdx = -1, theme = null;
  let surfaces = [], vecOnly = [], litOnly = [], billboards = [], doors = {}, objMeshes = {}, water = null;
  let mode = 'retro', glow = 1, lightBoost = 0, darkHere = false, lastW = 0, lastH = 0;
  let pose = { x: 0, z: 0, ang: 0 }, tween = null, bob = 0;
  let battle = null, foes = [];
  const clock = { last: 0, t: 0 };
  const blackMat = () => new THREE.MeshBasicMaterial({ color: 0x000000, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  let lineMat, black;

  function init(canvas) {
    canvasEl = canvas;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.autoClear = false;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(72, 1.6, 0.05, 60);
    camera.rotation.order = 'YXZ';
    torch = new THREE.PointLight(0xffb26b, 9, 0, 1.5);
    ambient = new THREE.AmbientLight(0x6a5a4a, 0.55);
    scene.add(torch, ambient, camera);
    lineMat = new THREE.LineBasicMaterial({ color: 0xe7dabd });
    black = blackMat();

    battle = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(60, 1.6, 0.1, 30) };
    battle.light = new THREE.PointLight(0xffc890, 14, 0, 1.4);
    battle.light.position.set(0.4, 0.9, 0.6);
    battle.scene.add(battle.light, new THREE.AmbientLight(0x8a8078, 1.1));

    window.addEventListener('resize', resize);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(canvasEl.parentElement);
    resize();
    requestAnimationFrame(frame);
  }

  function resize() {
    const p = canvasEl.parentElement;
    const w = Math.max(64, Math.floor(p.clientWidth)), h = Math.max(64, Math.floor(p.clientHeight));
    lastW = w; lastH = h;
    const scale = mode === 'retro' ? Math.max(2, Math.round(h / 270)) : 1;
    renderer.setPixelRatio(mode === 'retro' ? 1 / scale : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = battle.cam.aspect = w / h;
    camera.updateProjectionMatrix(); battle.cam.updateProjectionMatrix();
  }

  /* ---------- geometry helpers ---------- */
  function Quads() { this.p = []; this.n = []; this.u = []; this.i = []; }
  Quads.prototype.add = function (v, n, uw, uh) {
    const b = this.p.length / 3;
    v.forEach(q => this.p.push(q[0], q[1], q[2]));
    for (let k = 0; k < 4; k++) this.n.push(n[0], n[1], n[2]);
    this.u.push(0, 0, uw, 0, uw, uh, 0, uh);
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  Quads.prototype.mesh = function (mat) {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    return new THREE.Mesh(g, mat);
  };
  function wallQuad(q, lines, x, y, d, y0, y1) {
    const D = W.DIRS[d], cx = x * CS + D.x * CS / 2, cz = y * CS + D.y * CS / 2, rx = -D.y, rz = D.x, h = CS / 2;
    const v = [[cx - rx * h, y0, cz - rz * h], [cx + rx * h, y0, cz + rz * h], [cx + rx * h, y1, cz + rz * h], [cx - rx * h, y1, cz - rz * h]];
    q.add(v, [-D.x, 0, -D.y], 1, (y1 - y0) / WH);
    if (lines) for (let k = 0; k < 4; k++) { const a = v[k], b = v[(k + 1) % 4]; lines.push(a[0], a[1], a[2], b[0], b[1], b[2]); }
  }
  function surf(mesh, keepInVector) {
    if (!mesh) return null;
    mesh.userData.lit = mesh.material;
    if (keepInVector) mesh.userData.keep = true;
    surfaces.push(mesh); level.add(mesh);
    return mesh;
  }
  function edges(mesh) {
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), lineMat);
    l.visible = mode === 'vector'; mesh.add(l); vecOnly.push(l);
  }
  const solid = ch => ch === '#' || ch === 'S' || ch === undefined;

  /* ---------- level construction ---------- */
  function load(f) {
    floorIdx = f; theme = W.FLOORS[f].theme;
    if (level) { scene.remove(level); level.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    level = new THREE.Group(); scene.add(level);
    surfaces = []; vecOnly = []; litOnly = []; billboards = []; doors = {}; objMeshes = {}; water = null;
    const G = W.Game, map = W.FLOORS[f].map, H = map.length, Wd = map[0].length;
    const wallMat = new THREE.MeshLambertMaterial({ map: W.Tex.wall(theme, f) });
    const secMat = new THREE.MeshLambertMaterial({ map: W.Tex.secret(theme, f) });
    const floorMat = new THREE.MeshLambertMaterial({ map: W.Tex.floor(theme, f) });
    const ceilMat = new THREE.MeshLambertMaterial({ map: W.Tex.ceil(theme, f) });
    const stepMat = new THREE.MeshLambertMaterial({ map: W.Tex.step(theme) });
    const walls = new Quads(), secs = new Quads(), floors = new Quads(), ceils = new Quads(), beds = new Quads(), waters = new Quads();
    const lines = [];

    for (let y = 0; y < H; y++) for (let x = 0; x < Wd; x++) {
      const ch = G.cell(x, y, f);
      if (solid(ch)) continue;
      const x0 = x * CS - 1, x1 = x * CS + 1, z0 = y * CS - 1, z1 = y * CS + 1;
      const fq = fy => [[x0, fy, z1], [x1, fy, z1], [x1, fy, z0], [x0, fy, z0]];
      if (ch === '~') { beds.add(fq(-0.45), [0, 1, 0], 1, 1); waters.add(fq(-0.04), [0, 1, 0], 1, 1); }
      else if (ch !== '>') floors.add(fq(0), [0, 1, 0], 1, 1);
      if (ch !== '<') ceils.add([[x0, WH, z0], [x1, WH, z0], [x1, WH, z1], [x0, WH, z1]], [0, -1, 0], 1, 1);
      for (let d = 0; d < 4; d++) {
        const n = G.cell(x + W.DIRS[d].x, y + W.DIRS[d].y, f);
        if (!solid(n)) continue;
        wallQuad(n === 'S' ? secs : walls, lines, x, y, d, 0, WH);
        if (ch === '>') wallQuad(walls, null, x, y, d, -WH, 0);
        if (ch === '<') wallQuad(walls, null, x, y, d, WH, WH * 2);
      }
      if (ch === 'D' || ch === 'L') buildDoor(x, y, ch, wallMat, f);
      if (ch === '<' || ch === '>') buildStairs(x, y, ch, stepMat, f);
    }
    surf(walls.mesh(wallMat)); surf(secs.mesh(secMat)); surf(floors.mesh(floorMat)); surf(ceils.mesh(ceilMat)); surf(beds.mesh(floorMat));
    const wm = waters.mesh(new THREE.MeshLambertMaterial({ map: W.Tex.water(), transparent: true, opacity: 0.86, emissive: 0x0a2a26 }));
    if (wm) { water = wm; level.add(wm); litOnly.push(wm); }

    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    const ls = new THREE.LineSegments(lg, lineMat); level.add(ls); vecOnly.push(ls);

    scene.background = new THREE.Color(theme.fog);
    torch.color.setHex(theme.light); glow = theme.glow;
    refreshObjects();
    applyMode();
  }

  function axisOf(x, y, f) {
    // true when the passage runs north-south, so the door leaf spans east-west
    const G = W.Game;
    return !solid(G.cell(x, y - 1, f)) || !solid(G.cell(x, y + 1, f));
  }
  function buildDoor(x, y, ch, wallMat, f) {
    const ns = axisOf(x, y, f), g = new THREE.Group();
    g.position.set(x * CS, 0, y * CS); if (!ns) g.rotation.y = Math.PI / 2;
    const dw = 1.1, dh = 1.75, pw = (CS - dw) / 2;
    [[-(dw + pw) / 2, WH / 2, pw, WH], [(dw + pw) / 2, WH / 2, pw, WH], [0, dh + (WH - dh) / 2, dw, WH - dh]].forEach(b => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b[2], b[3], 0.36), wallMat);
      m.position.set(b[0], b[1], 0); m.userData.lit = wallMat; surfaces.push(m); g.add(m); edges(m);
    });
    const gate = ch === 'L';
    const mat = gate
      ? new THREE.MeshLambertMaterial({ map: W.Tex.gate(), alphaTest: 0.5, side: THREE.DoubleSide })
      : new THREE.MeshLambertMaterial({ map: W.Tex.door() });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, gate ? 0.02 : 0.1), mat);
    leaf.userData.lit = mat; leaf.userData.keep = gate; surfaces.push(leaf);
    const open = W.Game.isOpen(x, y, f);
    leaf.position.set(0, open ? dh * 1.5 + 0.2 : dh / 2, 0); leaf.visible = !open;
    edges(leaf); g.add(leaf); level.add(g);
    doors[x + ',' + y] = { leaf, dh };
  }
  function buildStairs(x, y, ch, mat, f) {
    const G = W.Game; let open = 0;
    for (let d = 0; d < 4; d++) if (!solid(G.cell(x + W.DIRS[d].x, y + W.DIRS[d].y, f))) { open = d; break; }
    const B = W.DIRS[(open + 2) % 4], n = 5, sd = CS / n, sh = WH / n;
    for (let i = 0; i < n; i++) {
      const off = -CS / 2 + (i + 0.5) * sd;
      const top = ch === '<' ? (i + 1) * sh : -(i + 1) * sh;
      const hgt = ch === '<' ? top : 0.6;
      const m = new THREE.Mesh(new THREE.BoxGeometry(B.x ? sd : CS, hgt, B.x ? CS : sd), mat);
      m.position.set(x * CS + B.x * off, top - hgt / 2, y * CS + B.y * off);
      surf(m); edges(m);
    }
  }

  /* ---------- objects (chests, people, wheels...) ---------- */
  function refreshObjects() {
    Object.keys(objMeshes).forEach(k => { level.remove(objMeshes[k]); billboards.splice(billboards.indexOf(objMeshes[k]), 1); });
    objMeshes = {};
    W.Game.objects(floorIdx).forEach(o => {
      const size = 1.35 * (o.big || 1);
      const mat = new THREE.MeshLambertMaterial({ map: W.Tex.sprite(o.sprite, o.pal), alphaTest: 0.5, side: THREE.DoubleSide });
      if (o.glow) { mat.emissive = new THREE.Color(o.glow); mat.emissiveMap = mat.map; }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
      m.position.set(o.x * CS, size / 2 + (o.lift || 0), o.y * CS);
      level.add(m); billboards.push(m); objMeshes[o.x + ',' + o.y] = m;
    });
  }

  /* ---------- pose and movement ---------- */
  function setPose(x, y, dir) {
    tween = null; pose = { x: x * CS, z: y * CS, ang: dir * Math.PI / 2 }; place();
  }
  function moveTo(x, y, dir, ms) {
    let target = dir * Math.PI / 2;
    while (target - pose.ang > Math.PI) target -= Math.PI * 2;
    while (target - pose.ang < -Math.PI) target += Math.PI * 2;
    return new Promise(res => {
      tween = { from: Object.assign({}, pose), to: { x: x * CS, z: y * CS, ang: target }, t: 0, ms: ms || 190, res, walk: pose.x !== x * CS || pose.z !== y * CS };
    });
  }
  function bump(dir) {
    const D = W.DIRS[dir], from = Object.assign({}, pose);
    return new Promise(res => { tween = { from, to: from, t: 0, ms: 150, res, nudge: { x: D.x * 0.22, z: D.y * 0.22 } }; });
  }
  function place() {
    const fx = Math.sin(pose.ang), fz = -Math.cos(pose.ang);
    camera.position.set(pose.x - fx * BACK + (pose.nx || 0), EYE + bob, pose.z - fz * BACK + (pose.nz || 0));
    camera.rotation.set(0, -pose.ang, 0);
    torch.position.set(camera.position.x + fx * 0.25, EYE + 0.35, camera.position.z + fz * 0.25);
  }
  function openDoor(x, y) {
    const d = doors[x + ',' + y];
    if (!d) return Promise.resolve();
    return new Promise(res => { d.anim = { t: 0, res }; });
  }

  /* ---------- light ---------- */
  function setLight(boost, dark) { lightBoost = boost ? 1 : 0; darkHere = !!dark; }

  /* ---------- render modes ---------- */
  function applyMode() {
    const vec = mode === 'vector';
    surfaces.forEach(m => { m.material = vec && !m.userData.keep ? black : m.userData.lit; });
    vecOnly.forEach(l => { l.visible = vec; });
    litOnly.forEach(l => { l.visible = !vec; });
    if (theme) scene.background = new THREE.Color(vec ? 0x000000 : theme.fog);
    canvasEl.style.imageRendering = mode === 'retro' ? 'pixelated' : 'auto';
    resize();
  }
  function cycleMode() { mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length]; applyMode(); return mode; }
  function setMode(m) { if (MODES.includes(m)) { mode = m; applyMode(); } }

  /* ---------- battle overlay ---------- */
  function showFoes(groups) {
    clearFoes();
    const multi = groups.length > 1, per = multi ? 4 : 5;
    const slots = groups.reduce((n, g) => n + Math.min(g.members.length, per) * (g.def.big || 1), 0) + (groups.length - 1) * 0.5;
    const pitch = Math.min(1.35, 5.3 / slots);
    let cursor = -slots * pitch / 2;
    groups.forEach((g, gi) => {
      const def = g.def, size = 1.5 * (def.big || 1), shown = Math.min(g.members.length, per), w = pitch * (def.big || 1);
      const z = -(3.1 + gi * 0.5) - (def.big ? 0.4 : 0);
      for (let i = 0; i < shown; i++) {
        const mat = new THREE.MeshLambertMaterial({ map: W.Tex.sprite(def.spr, def.pal), alphaTest: 0.4, transparent: true });
        mat.emissive = new THREE.Color(0x3a3a3a); mat.emissiveMap = mat.map;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
        const bx = cursor + w / 2; cursor += w;
        const by = -EYE + size / 2 + (def.fly ? 0.75 : 0) + (i % 2) * 0.05;
        m.renderOrder = 10 - gi;
        m.position.set(bx, by - 0.6, z); m.userData = { g, idx: i, bx, by, z, phase: Math.random() * 6, fly: !!def.fly, alive: true, enter: 0, size };
        battle.scene.add(m); foes.push(m);
      }
      cursor += pitch * 0.5;
    });
  }
  function syncFoes() {
    // hide sprites beyond the number of living members in each group
    const count = new Map();
    foes.forEach(m => {
      const u = m.userData, alive = u.g.members.filter(x => x.hp > 0).length;
      const n = count.get(u.g) || 0; count.set(u.g, n + 1);
      if (n >= alive && u.alive) { u.alive = false; u.dying = 0; }
      const asleep = u.g.members.some(x => x.hp > 0 && x.sleep > 0);
      u.asleep = asleep;
    });
  }
  function foeFx(group, kind) {
    foes.forEach(m => { if (m.userData.g === group && m.userData.alive) m.userData[kind] = 1; });
  }
  function clearFoes() { foes.forEach(m => { battle.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); foes = []; }

  /* ---------- frame ---------- */
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - clock.last) / 1000 || 0); clock.last = now; clock.t += dt;
    if (!level) return;
    const vp = canvasEl.parentElement;
    if (vp) {
      const cw = Math.max(64, Math.floor(vp.clientWidth)), ch = Math.max(64, Math.floor(vp.clientHeight));
      if (cw !== lastW || ch !== lastH) resize();
    }
    if (tween) {
      tween.t += dt * 1000 / tween.ms;
      const k = Math.min(1, tween.t), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      pose.x = tween.from.x + (tween.to.x - tween.from.x) * e;
      pose.z = tween.from.z + (tween.to.z - tween.from.z) * e;
      pose.ang = tween.from.ang + (tween.to.ang - tween.from.ang) * e;
      bob = tween.walk ? Math.sin(k * Math.PI) * 0.045 : 0;
      if (tween.nudge) { const s = Math.sin(k * Math.PI); pose.nx = tween.nudge.x * s; pose.nz = tween.nudge.z * s; }
      if (k >= 1) { const r = tween.res; pose.nx = pose.nz = 0; pose.x = tween.to.x; pose.z = tween.to.z; pose.ang = tween.to.ang; tween = null; bob = 0; r(); }
    }
    place();
    Object.keys(doors).forEach(key => {
      const d = doors[key]; if (!d.anim) return;
      d.anim.t += dt / 0.45; const k = Math.min(1, d.anim.t);
      d.leaf.position.y = d.dh / 2 + k * (d.dh + 0.2);
      if (k >= 1) { d.leaf.visible = false; const r = d.anim.res; d.anim = null; r(); }
    });
    billboards.forEach(m => { m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z); });
    if (water) { water.material.map.offset.set(clock.t * 0.03, Math.sin(clock.t * 0.5) * 0.04); }

    const flick = 0.9 + Math.sin(clock.t * 11) * 0.035 + Math.sin(clock.t * 23.7) * 0.03 + Math.random() * 0.03;
    const vec = mode === 'vector';
    const base = darkHere && !lightBoost ? 2.4 : (lightBoost ? 16 : 10);
    torch.intensity = base * glow * flick;
    ambient.intensity = darkHere && !lightBoost ? 0.12 : (lightBoost ? 0.85 : 0.6);
    const dens = vec ? 0 : (darkHere && !lightBoost ? 0.34 : (lightBoost ? 0.085 : 0.13));
    if (!scene.fog) scene.fog = new THREE.FogExp2(theme.fog, dens);
    scene.fog.color.setHex(vec ? 0x000000 : theme.fog); scene.fog.density = dens;

    foes.forEach(m => {
      const u = m.userData;
      u.enter = Math.min(1, u.enter + dt * 3.5);
      let y = u.by - (1 - u.enter) * 0.6 + (u.fly ? Math.sin(clock.t * 2 + u.phase) * 0.09 : Math.sin(clock.t * 1.6 + u.phase) * 0.015);
      let z = u.z, x = u.bx, op = u.enter;
      m.material.color.setHex(u.asleep ? 0x7a86b0 : 0xffffff);
      if (u.hit) { u.hit = Math.max(0, u.hit - dt * 4); m.material.color.setRGB(1, 1 - u.hit * 0.8, 1 - u.hit * 0.8); x += Math.sin(u.hit * 40) * 0.07 * u.hit; }
      if (u.lunge) { u.lunge = Math.max(0, u.lunge - dt * 3.5); z += Math.sin(u.lunge * Math.PI) * 0.9; }
      if (u.cast) { u.cast = Math.max(0, u.cast - dt * 2.5); m.material.emissive.setRGB(0.23 + u.cast, 0.23 + u.cast * 0.8, 0.23 + u.cast * 0.4); }
      if (!u.alive) { u.dying = Math.min(1, (u.dying || 0) + dt * 2.2); op = 1 - u.dying; y -= u.dying * 0.5; m.scale.set(1 + u.dying * 0.2, 1 - u.dying * 0.5, 1); }
      m.material.opacity = op; m.visible = op > 0.02;
      m.position.set(x, y, z);
    });
    battle.light.intensity = 13 * flick; battle.light.color.copy(torch.color);

    renderer.clear();
    renderer.render(scene, camera);
    if (foes.length) { renderer.clearDepth(); renderer.render(battle.scene, battle.cam); }
  }

  return {
    init, load, setPose, moveTo, bump, openDoor, refreshObjects, setLight, cycleMode, setMode, resize,
    showFoes, syncFoes, foeFx, clearFoes,
    get mode() { return mode; }, get busy() { return !!tween; }, get floor() { return floorIdx; },
    info: () => renderer.info.render
  };
})();
