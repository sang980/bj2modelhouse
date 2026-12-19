/* 12-19 사용자: 118동 앞 주민공동시설2 위층(데크 높이)에 '주민 카페' — 데크 쪽 유리 현관으로 걸어 들어가 실내, 2인 테이블 4개(의자 마주 보게)·4인 테이블 3개, 의자에 앉으면 그 테이블 사람끼리 화상 채팅(video.js).
   12-19 '퀄리티가 너무 떨어진다, 실내 인테리어처럼 현실같이 이쁘게': 나무 마루·회벽·초록 징두리판·흰 타일·대리석 카운터·에스프레소 머신·케이크 진열장·펜던트 조명·커튼 창·화분·액자.
   빛은 미리 구움 — 꼭짓점마다 조명(테이블 위 펜던트·카운터 등·천장 매입등·창빛) 밝기와 구석·바닥 그늘을 계산해 색으로 넣음(장면에 조명을 더하지 않아 다른 화면이 다시 컴파일되지 않음).
   실제 건물 안(주민공동시설2 데크 쪽 벽 안)에 방을 지음. 건물 안쪽 1.8m 높이에 원래 지붕면(위에서만 보이는 면)이 있어 실내 카메라는 바닥 위 1.72m까지만 올라감. 걷기 충돌·카메라 막기는 walk.js가 window.__cafe로 물어봄 */
export function initCafe(T, D) {
  if (window.__cafe) return window.__cafe;
  const A = [-100.94, 16.96], B = [-126.75, 31.8], LEN = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN], n = [-u[1], u[0]].map(v => -v); /* n: 앞벽에서 건물 안쪽 */
  const Y0 = 9, CAMY = Y0 + 1.72, R0 = 7.3, R1 = 21.7, N0 = 1.35, N1 = 11.55, DU = 14.5, DW = .62, PN = -2.0, PH = .95, RH = 3.2;
  const W = (U, N) => [A[0] + u[0] * U + n[0] * N, A[1] + u[1] * U + n[1] * N], L = (x, z) => { const dx = x - A[0], dz = z - A[1]; return [dx * u[0] + dz * u[1], dx * n[0] + dz * n[1]]; };
  const LO = matchMedia('(pointer:coarse)').matches || innerWidth < 760, TS = LO ? 512 : 1024;
  const G = new T.Group(); G.name = 'cafe'; G.position.set(A[0], 0, A[1]); G.rotation.y = Math.atan2(-u[1], u[0]); G.updateMatrixWorld(true);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tex = (w, h, draw, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  const grain = (g, x, y, w, h, base, k, dir = 0) => { g.fillStyle = base; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < k; i++) { g.strokeStyle = `rgba(${rnd() < .5 ? '60,35,15' : '255,235,200'},${.05 + rnd() * .1})`; g.lineWidth = .6 + rnd() * 1.4; g.beginPath(); const yy = y + rnd() * h, a = rnd() * 3, f = .01 + rnd() * .02; for (let xx = x; xx <= x + w; xx += 6) { const v = yy + Math.sin(xx * f + a) * (2 + rnd() * .6); dir ? g.lineTo(x + (v - y) * w / h, y + (xx - x) * h / w) : g.lineTo(xx, v); } g.stroke(); } g.restore(); };
  /* 바닥: 넓은 오크 마루(이음매 엇갈림) 2.4m 반복 */
  const tFloor = tex(TS, TS, (g, s) => { const pw = s / 13, cols = ['#b7895b', '#c0956a', '#a97c50', '#c49c70', '#b08458', '#ba8e60']; for (let r = 0; r < 13; r++) { let x = -rnd() * s * .5; while (x < s) { const l = s * (.38 + rnd() * .3), c = cols[(rnd() * cols.length) | 0]; for (const o of [0, s]) { grain(g, x - o, r * pw, l, pw, c, 9); grain(g, x + o, r * pw, l, pw, c, 0); } g.fillStyle = 'rgba(40,22,10,.55)'; g.fillRect(((x % s) + s) % s, r * pw, 1.5, pw); x += l; } g.fillStyle = 'rgba(40,22,10,.5)'; g.fillRect(0, r * pw, s, 1.4); } });
  const tPlaster = tex(TS / 2, TS / 2, (g, s) => { g.fillStyle = '#f1ebe1'; g.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '120,100,80' : '255,255,250'},${rnd() * .022})`; const r = 2 + rnd() * 10; g.beginPath(); g.arc(rnd() * s, rnd() * s, r, 0, 7); g.fill(); } });
  const tBead = tex(256, 256, (g, s) => { g.fillStyle = '#3d5a4b'; g.fillRect(0, 0, s, s); for (let i = 0; i < 8; i++) { const x = i * s / 8; g.fillStyle = 'rgba(15,30,22,.55)'; g.fillRect(x, 0, 3, s); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 3, 0, 4, s); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x + s / 8 - 6, 0, 6, s); } });
  const tTile = tex(256, 256, (g, s) => { g.fillStyle = '#cfc9bf'; g.fillRect(0, 0, s, s); const tw = s / 4, th = s / 8; for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const x = c * tw + (r % 2) * tw / 2, y = r * th; const gr = g.createLinearGradient(0, y, 0, y + th); gr.addColorStop(0, '#fbfaf7'); gr.addColorStop(.5, '#f1efea'); gr.addColorStop(1, '#e4e0d8'); g.fillStyle = gr; g.fillRect(x + 2, y + 2, tw - 4, th - 4); } });
  const tMarble = tex(TS / 2, TS / 2, (g, s) => { g.fillStyle = '#f3f1ee'; g.fillRect(0, 0, s, s); if ('filter' in g) g.filter = 'blur(1.5px)'; for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(120,118,115,${.12 + rnd() * .25})`; g.lineWidth = .5 + rnd() * 2.5; g.beginPath(); let x = rnd() * s, y = rnd() * s; g.moveTo(x, y); for (let k = 0; k < 30; k++) { x += (rnd() - .3) * 30; y += (rnd() - .5) * 30; g.lineTo(x, y); } g.stroke(); } g.filter = 'none'; });
  const wood = (b) => tex(256, 256, (g, s) => grain(g, 0, 0, s, s, b, 46));
  const tOak = wood('#b9875a'), tWal = wood('#5b3a26');
  const tFlute = tex(256, 64, (g, s, h) => { for (let i = 0; i < 16; i++) { const x = i * s / 16, gr = g.createLinearGradient(x, 0, x + s / 16, 0); gr.addColorStop(0, '#6b4630'); gr.addColorStop(.5, '#a77650'); gr.addColorStop(1, '#5c3b27'); g.fillStyle = gr; g.fillRect(x, 0, s / 16, h); } });
  const tFab = (c) => tex(64, 64, (g, s) => { g.fillStyle = c; g.fillRect(0, 0, s, s); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * .08})`; g.fillRect(rnd() * s, rnd() * s, 1, 1); } });
  /* 재질: 빛은 꼭짓점 색으로 구워서 조명 없이(MeshBasic) 그림. s = 텍스처 1장이 덮는 길이(m) */
  const K = {}, mk = (k, o) => { K[k] = { m: new T.MeshBasicMaterial({ map: o.map || null, color: o.c || '#ffffff', vertexColors: true, toneMapped: false, transparent: !!o.t, opacity: o.t || 1, depthWrite: !o.t, side: o.ds ? T.DoubleSide : T.FrontSide }), s: o.s || 1, L: [] }; };
  mk('floor', { map: tFloor, s: 2.4 }); mk('plaster', { map: tPlaster, s: 2 }); mk('ceil', { c: '#f6f2ec' }); mk('bead', { map: tBead, s: .8 }); mk('tile', { map: tTile, s: .6 }); mk('marble', { map: tMarble, s: 1.2 });
  mk('oak', { map: tOak, s: .9 }); mk('wal', { map: tWal, s: .9 }); mk('flute', { map: tFlute, s: .75 }); mk('fab', { map: tFab('#c48a3a'), s: .3 }); mk('fab2', { map: tFab('#3f6b68'), s: .3 });
  mk('metal', { c: '#2a2b2d' }); mk('brass', { c: '#b89455' }); mk('chrome', { c: '#c5c9cd' }); mk('white', { c: '#f4f2ee' }); mk('leaf', { c: '#4d7b3c', ds: 1 }); mk('leaf2', { c: '#6a9548', ds: 1 }); mk('terra', { c: '#b8704f' }); mk('pot', { c: '#e3ddd3' });
  mk('glass', { c: '#dcecf0', t: .2, ds: 1 }); mk('amber', { c: '#b9773a', t: .75 }); mk('shade', { c: '#2f4a3f', ds: 1 }); mk('dark', { c: '#2c2521' }); mk('pink', { c: '#e8b4b0' }); mk('choc', { c: '#5b3626' }); mk('cream', { c: '#f1e2c2' }); mk('book', { c: '#ffffff' }); mk('linen', { c: '#f4efe6', t: .72, ds: 1 }); mk('frame', { c: '#1f1b18' });
  const add = (k, g) => { K[k].L.push(g.index ? g.toNonIndexed() : g); };
  const at = (g, U, y, N, ry = 0) => { if (ry) g.rotateY(ry); g.translate(U, y, -N); return g; };
  const seg = v => Math.max(1, Math.min(40, Math.round(v / .3)));
  function box(k, U, y, N, w, h, d, ry = 0, s = 0) { add(k, at(new T.BoxGeometry(w, h, d, s ? seg(w) : 1, s ? seg(h) : 1, s ? seg(d) : 1), U, y, N, ry)); }
  function cyl(k, U, y, N, r0, r1, h, sg = 18, open = false) { add(k, at(new T.CylinderGeometry(r0, r1, h, sg, 1, open), U, y, N)); }
  function quad(k, U, y, N, w, h, f) { const g = new T.PlaneGeometry(w, h, seg(w), seg(h)); if (f === 'up') g.rotateX(-Math.PI / 2); else if (f === 'down') g.rotateX(Math.PI / 2); else if (f === 'n+') g.rotateY(Math.PI); else if (f === 'u+') g.rotateY(Math.PI / 2); else if (f === 'u-') g.rotateY(-Math.PI / 2); add(k, at(g, U, y, N)); }
  const LAMP = [], BLOB = [];
  /* ── 방 껍데기: 마루·천장·벽(아래 1.05m 초록 징두리판+오크 띠, 위 회벽), 앞벽엔 문과 큰 창 두 개 ── */
  const cu = (R0 + R1) / 2, cn = (N0 + N1) / 2, WH = 1.05, TX = 15.9;
  quad('floor', cu, Y0 + .005, cn, R1 - R0, N1 - N0, 'up'); quad('ceil', cu, Y0 + RH, cn, R1 - R0, N1 - N0, 'down');
  const wall = (a, b, fixed, f, lo = 0, hi = RH, k2) => { const w = b - a, c = (a + b) / 2, h0 = Math.max(lo, WH), along = f[0] === 'n'; const P = (y, h, k) => along ? quad(k, c, Y0 + y + h / 2, fixed, w, h, f) : quad(k, fixed, Y0 + y + h / 2, c, w, h, f);
    if (lo < WH) P(lo, Math.min(hi, WH) - lo, k2 || 'bead'); if (hi > h0) P(h0, hi - h0, 'plaster'); if (lo < WH && hi >= WH && !k2) { const ov = f === 'n-' ? -.02 : f === 'n+' ? .02 : 0, ou = f === 'u+' ? .02 : f === 'u-' ? -.02 : 0; along ? box('oak', c, Y0 + WH, fixed + ov, w, .05, .04) : box('oak', fixed + ou, Y0 + WH, c, .04, .05, w); along ? box('wal', c, Y0 + .05, fixed + ov, w, .1, .03) : box('wal', fixed + ou, Y0 + .05, c, .03, .1, w); } };
  wall(R0, TX, N1, 'n-'); quad('tile', (TX + R1) / 2, Y0 + 1.25, N1, R1 - TX, 2.5, 'n-'); quad('plaster', (TX + R1) / 2, Y0 + 2.85, N1, R1 - TX, .7, 'n-');
  wall(N0, N1, R0, 'u+'); wall(N0, N1, R1, 'u-');
  const WIN = [[8.3, 12.9], [16.1, 20.7]], WY0 = .9, WY1 = 2.6;
  { let a = R0; for (const [w0, w1] of [...WIN.slice(0, 1), [DU - DW, DU + DW], ...WIN.slice(1)]) { wall(a, w0, N0, 'n+'); a = w1; } wall(a, R1, N0, 'n+');
    for (const [w0, w1] of WIN) { wall(w0, w1, N0, 'n+', 0, WY0); wall(w0, w1, N0, 'n+', WY1, RH); } wall(DU - DW, DU + DW, N0, 'n+', 2.3, RH); }
  /* 창: 밝은 바깥(우윳빛 유리)+창틀+얇은 리넨 커튼+창턱 */
  const tSky = tex(64, 128, (g, s, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e9f2fa'); gr.addColorStop(.55, '#fbfbf7'); gr.addColorStop(1, '#e8e4d8'); g.fillStyle = gr; g.fillRect(0, 0, s, h); }, false);
  const sky = new T.MeshBasicMaterial({ map: tSky, toneMapped: false });
  for (const [w0, w1] of WIN) { const c = (w0 + w1) / 2, w = w1 - w0, m = new T.Mesh(new T.PlaneGeometry(w, WY1 - WY0), sky); m.position.set(c, Y0 + (WY0 + WY1) / 2, -(N0 - .06)); m.rotation.y = Math.PI; G.add(m);
    box('frame', c, Y0 + WY0, N0 + .02, w + .08, .06, .08); box('frame', c, Y0 + WY1, N0 + .02, w + .08, .06, .08); for (let i = 0; i <= 4; i++) box('frame', w0 + w * i / 4, Y0 + (WY0 + WY1) / 2, N0 + .02, i % 4 ? .035 : .06, WY1 - WY0, .06); box('frame', c, Y0 + 1.95, N0 + .02, w, .03, .05);
    box('oak', c, Y0 + WY0 - .02, N0 + .12, w + .2, .04, .24); box('wal', c, Y0 + RH - .2, N0 + .12, w + .5, .03, .03);
    for (const s of [-1, 1]) { const g = new T.PlaneGeometry(.75, RH - .3 - .2, 12, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 26) * .035); g.computeVertexNormals(); g.rotateY(Math.PI); add('linen', at(g, s < 0 ? w0 + .3 : w1 - .3, Y0 + (RH - .2 + .3) / 2 - .02, N0 + .2)); }
    LAMP.push({ x: c, y: Y0 + 1.75, z: -(N0 + .25), I: .55, r: 2.6, c: [.92, .97, 1.05], wide: 1, face: [0, 0, -1] }); }
  /* 문틀 통로(앞벽 두께) — 짙은 나무 틀 */
  quad('floor', DU, Y0 + .005, N0 / 2, DW * 2, N0 + .05, 'up'); quad('ceil', DU, Y0 + 2.3, N0 / 2, DW * 2, N0, 'down'); for (const s of [-1, 1]) quad('wal', DU + s * DW, Y0 + 1.15, N0 / 2, N0, 2.3, s < 0 ? 'u+' : 'u-');
  for (const s of [-1, 1]) box('wal', DU + s * (DW + .04), Y0 + 1.17, N0 + .03, .08, 2.34, .07); box('wal', DU, Y0 + 2.33, N0 + .03, DW * 2 + .16, .07, .07);
  quad('fab2', DU, Y0 + .012, N0 + .55, 1.3, .8, 'up'); box('dark', DU, Y0 + 2.5, N0 / 2, DW * 2 + .02, .38, N0);
  /* ── 유리 현관(데크로 내밈): 철 프레임·캐노피·간판 ── */
  box('dark', DU, Y0 + 2.72, PN / 2 - .1, PH * 2 + .3, .14, -PN + .3); box('metal', DU, Y0 + .02, PN / 2, PH * 2, .04, -PN); for (const s of [-1, 1]) box('dark', DU + s * (DW + (PH - DW) / 2), Y0 + 1.32, N0 / 2 - .02, PH - DW, 2.64, N0 + .04);
  for (const s of [-1, 1]) { box('glass', DU + s * PH, Y0 + 1.33, PN / 2, .03, 2.64, -PN); box('metal', DU + s * PH, Y0 + 1.33, PN + .03, .07, 2.66, .07); box('metal', DU + s * PH, Y0 + 1.33, -.03, .07, 2.66, .07); box('metal', DU + s * PH, Y0 + 2.62, PN / 2, .07, .07, -PN); }
  box('metal', DU, Y0 + 2.62, PN + .03, PH * 2, .07, .07); for (const s of [-1, 1]) box('glass', DU + s * (PH + DW) / 2, Y0 + 1.31, PN + .02, PH - DW, 2.58, .03);
  LAMP.push({ x: DU, y: Y0 + 2.6, z: -(PN / 2), I: .5, r: 1.6, c: [1, .86, .66] });
  /* ── 테이블·의자(앉는 자리 = 화상 채팅 자리) ── */
  const TB = [{ U: 12.1, N: 4.6, k: 4 }, { U: 16.9, N: 4.6, k: 4 }, { U: 12.1, N: 8.3, k: 4 }, { U: 8.55, N: 3.4, k: 2 }, { U: 8.55, N: 6.6, k: 2 }, { U: 20.45, N: 3.4, k: 2 }, { U: 20.45, N: 6.6, k: 2 }];
  const SEATS = [], seatY = Y0 + .46;
  function chair(U, N, ry, k) { const g0 = []; const P = (kk, g) => g0.push([kk, g]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const g = new T.CylinderGeometry(.016, .013, .45, 8); g.rotateZ(a * .05); g.rotateX(-b * .05); g.translate(a * .165, .225, b * .165); P('wal', g); }
    P('wal', new T.CylinderGeometry(.215, .215, .035, 24).translate(0, .45, 0)); P(k, new T.CylinderGeometry(.2, .205, .045, 24).translate(0, .49, 0));
    for (const a of [-1, 1]) P('wal', new T.CylinderGeometry(.014, .014, .38, 8).translate(a * .16, .64, .17));
    for (const [y, t] of [[.82, .022], [.68, .012]]) { const g = new T.TorusGeometry(.17, t, 6, 18, Math.PI); g.rotateX(Math.PI / 2); g.translate(0, y, .01); P('wal', g); }
    { const g = new T.TorusGeometry(.17, .008, 5, 18, Math.PI * 2); g.rotateX(Math.PI / 2); g.translate(0, .16, 0); P('wal', g); }
    for (const [kk, g] of g0) { g.rotateY(ry); g.translate(U, Y0, -N); add(kk, g); } BLOB.push([U, N, .3, .22]); }
  TB.forEach((t, ti) => { const four = t.k === 4;
    if (four) { box('oak', t.U, Y0 + .735, t.N, .9, .035, .9); box('wal', t.U, Y0 + .69, t.N, .8, .06, .8); for (const a of [-1, 1]) for (const b of [-1, 1]) box('metal', t.U + a * .38, Y0 + .34, t.N + b * .38, .035, .68, .035); BLOB.push([t.U, t.N, .62, .3]); }
    else { cyl('marble', t.U, Y0 + .74, t.N, .36, .36, .03, 32); cyl('brass', t.U, Y0 + .72, t.N, .345, .345, .012, 32); cyl('metal', t.U, Y0 + .37, t.N, .03, .035, .7, 10); cyl('metal', t.U, Y0 + .015, t.N, .21, .23, .03, 24); BLOB.push([t.U, t.N, .42, .3]); }
    const tc = ['white', 'white', 'white']; cyl(tc[0], t.U + .1, Y0 + .79, t.N - .05, .04, .035, .08, 14); cyl('white', t.U + .1, Y0 + .758, t.N - .05, .075, .07, .008, 18); if (rnd() < .6) { cyl('terra', t.U - .12, Y0 + .79, t.N + .08, .035, .03, .07, 10); for (let i = 0; i < 5; i++) { const g = new T.SphereGeometry(.03, 6, 4); g.scale(1, .45, 1.6); g.rotateY(i * 1.25); g.rotateX(-.5); g.translate(t.U - .12 + Math.cos(i * 1.25) * .025, Y0 + .85, -(t.N + .08) + Math.sin(i * 1.25) * .025); add('leaf2', g); } }
    LAMP.push({ x: t.U, y: Y0 + 2.05, z: -t.N, I: 1.3, r: 1.3, c: [1, .8, .55], down: 1 });
    cyl('dark', t.U, Y0 + (RH + 2.18) / 2, t.N, .004, .004, RH - 2.18, 4); cyl('shade', t.U, Y0 + 2.12, t.N, .05, four ? .24 : .19, .2, 24, true); cyl('brass', t.U, Y0 + 2.23, t.N, .05, .05, .03, 12);
    const bulb = new T.Mesh(new T.SphereGeometry(.05, 12, 8), new T.MeshBasicMaterial({ color: '#fff1cc', toneMapped: false })); bulb.position.set(t.U, Y0 + 2.04, -t.N); G.add(bulb);
    const pos = four ? [[0, -1], [0, 1], [-1, 0], [1, 0]] : [[0, -1], [0, 1]];
    pos.forEach(([du, dn], si) => { const off = four ? .78 : .7, U = t.U + du * off, N = t.N + dn * off, ry = Math.atan2(du, -dn); chair(U, N, ry, ti % 2 ? 'fab2' : 'fab');
      const w = W(U, N), fl = [t.U - U, t.N - N], fw = [u[0] * fl[0] + n[0] * fl[1], u[1] * fl[0] + n[1] * fl[1]], fln = Math.hypot(fw[0], fw[1]), f = [fw[0] / fln, fw[1] / fln];
      SEATS.push({ k: 'bench', x: w[0], y: seatY, z: w[1], ax: -f[1], az: f[0], hl: .36, f, cafe: { t: ti, s: si }, U, N }); }); });
  /* ── 카운터: 세로 홈 나무 앞판·대리석 상판·에스프레소 머신·그라인더·케이크 진열장·컵 ── */
  const C0 = 16.4, C1 = 20.8, CN = 10.55;
  box('flute', (C0 + C1) / 2, Y0 + .53, CN, C1 - C0, 1.02, .7, 0, 1); box('marble', (C0 + C1) / 2, Y0 + 1.06, CN - .03, C1 - C0 + .08, .05, .82); box('wal', (C0 + C1) / 2, Y0 + .04, CN - .33, C1 - C0, .08, .06); BLOB.push([(C0 + C1) / 2, CN, C1 - C0, .35, 1]);
  { const x = 17.25, y = Y0 + 1.085; box('chrome', x, y + .21, CN + .05, .74, .42, .5); box('metal', x, y + .43, CN + .05, .76, .03, .52); for (const d of [-.2, .2]) { cyl('metal', x + d, y + .27, CN - .22, .045, .05, .08, 14); box('metal', x + d, y + .2, CN - .3, .03, .03, .14); } box('metal', x, y + .02, CN - .22, .66, .03, .2);
    for (let i = 0; i < 6; i++) cyl('white', x - .25 + i * .1, y + .48, CN + .05, .035, .03, .06, 12); }
  { const x = 18.15, y = Y0 + 1.085; cyl('metal', x, y + .17, CN + .05, .08, .09, .34, 16); cyl('amber', x, y + .45, CN + .05, .09, .05, .22, 16); box('metal', x, y + .12, CN - .07, .1, .05, .12); }
  { const x = 19.05, y = Y0 + 1.085; box('metal', x, y + .03, CN, .3, .06, .22); const g = new T.BoxGeometry(.26, .18, .02); g.rotateX(-.5); g.translate(x, y + .16, -CN); add('dark', g); }
  { const x = 20.15, y = Y0 + 1.085; box('wal', x, y + .03, CN, .75, .06, .5); box('glass', x, y + .26, CN, .74, .42, .48); for (const [yy, d] of [[.07, 0], [.25, 0]]) { box('glass', x, y + yy, CN, .7, .008, .44); for (let i = 0; i < 4; i++) { const cx = x - .25 + i * .17 + d; cyl(i % 2 ? 'choc' : 'pink', cx, y + yy + .045, CN, .06, .06, .08, 16); cyl('cream', cx, y + yy + .09, CN, .06, .06, .012, 16); } } }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) cyl('white', 16.62 + i * .12, Y0 + 1.11 + j * .055, CN + .25, .04, .035, .055, 12);
  for (const x of [17.2, 18.6, 20.0]) { LAMP.push({ x, y: Y0 + 2.25, z: -CN, I: .85, r: 1.4, c: [1, .82, .58], down: 1 }); cyl('dark', x, Y0 + (RH + 2.36) / 2, CN, .004, .004, RH - 2.36, 4); cyl('brass', x, Y0 + 2.3, CN, .03, .13, .16, 20, true); const b = new T.Mesh(new T.SphereGeometry(.04, 10, 6), new T.MeshBasicMaterial({ color: '#fff1cc', toneMapped: false })); b.position.set(x, Y0 + 2.23, -CN); G.add(b); }
  /* 뒷벽: 흰 타일 앞 뒷장·떠 있는 오크 선반(유리병·머그·작은 화분) */
  box('oak', (TX + R1) / 2 + .1, Y0 + .45, N1 - .3, R1 - TX - .2, .9, .58); box('marble', (TX + R1) / 2 + .1, Y0 + .92, N1 - .3, R1 - TX - .16, .04, .62);
  for (const y of [1.5, 1.98]) { box('oak', (TX + R1) / 2 + .2, Y0 + y, N1 - .14, R1 - TX - .9, .04, .26); for (let x = TX + .5; x < R1 - .6; x += .19 + rnd() * .12) { const r = rnd(); if (r < .35) cyl('amber', x, Y0 + y + .1, N1 - .14, .05, .05, .16, 12); else if (r < .7) { cyl('white', x, Y0 + y + .06, N1 - .14, .045, .04, .085, 12); } else if (r < .85) { cyl('terra', x, Y0 + y + .06, N1 - .14, .05, .04, .09, 10); for (let i = 0; i < 6; i++) { const g = new T.SphereGeometry(.035, 6, 4); g.scale(1, .4, 1.7); g.rotateY(i); g.rotateX(-.6); g.translate(x + Math.cos(i) * .03, Y0 + y + .14, -(N1 - .14) + Math.sin(i) * .03); add('leaf', g); } } } }
  /* 메뉴판(칠판) 3장 */
  const chalk = (title, L0) => tex(512, 300, (g, s, h) => { g.fillStyle = '#262b28'; g.fillRect(0, 0, s, h); g.strokeStyle = '#8a6a48'; g.lineWidth = 14; g.strokeRect(7, 7, s - 14, h - 14); g.fillStyle = '#f2ecdc'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.fillText(title, s / 2, 62); g.font = '27px sans-serif'; g.textAlign = 'left'; L0.forEach(([a, b], i) => { g.fillText(a, 38, 112 + i * 40); g.textAlign = 'right'; g.fillText(b, s - 38, 112 + i * 40); g.textAlign = 'left'; }); }, false);
  const plane = (t, w, h, U, y, N, ry = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, toneMapped: false, color: '#e6e0d6' })); m.position.set(U, y, -N); m.rotation.y = ry; G.add(m); return m; };
  [['COFFEE', [['아메리카노', '2,500'], ['카페라떼', '3,000'], ['카푸치노', '3,000'], ['바닐라라떼', '3,500']]], ['NON-COFFEE', [['녹차라떼', '3,500'], ['초코라떼', '3,500'], ['자몽에이드', '4,000'], ['유자차', '3,500']]], ['DESSERT', [['치즈케이크', '4,500'], ['초코케이크', '4,500'], ['크루아상', '3,000'], ['마들렌', '2,000']]]].forEach(([a, b], i) => { const x = 16.75 + i * 1.6; box('frame', x, Y0 + 2.78, N1 - .02, 1.5, .62, .03); plane(chalk(a, b), 1.44, .56, x, Y0 + 2.78, N1 - .04); });
  /* 왼쪽 뒷벽: 낮은 장(책·화분·스탠드), 액자 3개, 안내 액자 */
  box('wal', 10.6, Y0 + .38, N1 - .24, 2.6, .76, .46); box('oak', 10.6, Y0 + .78, N1 - .24, 2.66, .04, .5); for (const x of [9.6, 10.6, 11.6]) box('dark', x, Y0 + .38, N1 - .47, .02, .6, .01);
  for (let i = 0, x = 9.45; i < 9; i++) { const h = .2 + rnd() * .08, w = .025 + rnd() * .02; box('book', x, Y0 + .8 + h / 2, N1 - .25, w, h, .16); K.book.L[K.book.L.length - 1].userData = { tint: ['#7a3b2e', '#2f4b5e', '#c9b27c', '#3f5f45', '#d8d2c4', '#6b4a6b'][(rnd() * 6) | 0] }; x += w + .004; }
  cyl('pot', 11.7, Y0 + .9, N1 - .24, .09, .07, .2, 14); for (let i = 0; i < 9; i++) { const g = new T.SphereGeometry(.05, 6, 4); g.scale(1, .35, 1.8); g.rotateY(i * .7); g.rotateX(-.7 + rnd() * .4); g.translate(11.7 + Math.cos(i * .7) * .05, Y0 + 1.03 + rnd() * .08, -(N1 - .24) + Math.sin(i * .7) * .05); add('leaf', g); }
  cyl('brass', 9.9, Y0 + .81, N1 - .24, .08, .08, .015, 16); cyl('brass', 9.9, Y0 + 1.0, N1 - .24, .008, .008, .38, 6); cyl('cream', 9.9, Y0 + 1.22, N1 - .24, .07, .13, .16, 18, true); LAMP.push({ x: 9.9, y: Y0 + 1.15, z: -(N1 - .3), I: .45, r: .8, c: [1, .82, .58] });
  const art = (k) => tex(256, 320, (g, s, h) => { const P = [['#e8dccb', '#c66b4a', '#2f4b5e', '#e0b15c'], ['#efe7da', '#3f5f45', '#d49a7a', '#26302a'], ['#f2ece2', '#b5524a', '#e3c28a', '#5c7a8c'], ['#e9e2d4', '#2b3a4a', '#c9a36a', '#a14f3c']][k]; g.fillStyle = P[0]; g.fillRect(0, 0, s, h); g.fillStyle = P[1]; g.beginPath(); g.arc(s * .5, h * .62, s * .32, Math.PI, 0); g.fill(); g.fillRect(s * .18, h * .62, s * .64, h * .2); g.fillStyle = P[2]; g.beginPath(); g.arc(s * (.3 + k * .1), h * .3, s * .12, 0, 7); g.fill(); g.fillStyle = P[3]; g.fillRect(s * .1, h * .86, s * .8, h * .04); }, false);
  const frame = (k, w, h, U, y, N, f) => { const ry = f === 'n-' ? 0 : f === 'u+' ? Math.PI / 2 : -Math.PI / 2, o = .025; const dU = f === 'u+' ? o : f === 'u-' ? -o : 0, dN = f === 'n-' ? -o : 0; const g = new T.BoxGeometry(w + .08, h + .08, .04); g.rotateY(ry); g.translate(U + dU, y, -(N + dN)); add('frame', g); plane(art(k), w, h, U + dU * 2.1, y, N + dN * 2.1, ry).material.color.set('#d8d2c8'); };
  frame(0, .5, .62, 8.6, Y0 + 1.8, N1, 'n-'); frame(1, .5, .62, 9.35, Y0 + 1.8, N1, 'n-'); frame(2, .7, .88, 12.4, Y0 + 1.9, N1, 'n-'); frame(3, .6, .75, R0, Y0 + 1.85, 5, 'u+'); frame(1, .6, .75, R1, Y0 + 1.85, 5, 'u-'); frame(0, .45, .56, R0, Y0 + 1.8, 8.2, 'u+');
  const info = tex(512, 360, (g, s, h) => { g.fillStyle = '#f7f1e6'; g.fillRect(0, 0, s, h); g.strokeStyle = '#5a4030'; g.lineWidth = 6; g.strokeRect(20, 20, s - 40, h - 40); g.fillStyle = '#5a4030'; g.textAlign = 'center'; g.font = 'bold 44px serif'; g.fillText('주민 카페', s / 2, 92); g.font = '30px sans-serif'; g.fillText('의자에 앉으면', s / 2, 170); g.fillText('같은 테이블 주민과 화상 채팅', s / 2, 215); g.font = '24px sans-serif'; g.fillText('테이블마다 최대 4명 · 녹화하지 않아요', s / 2, 290); }, false);
  { const g = new T.BoxGeometry(.86, .64, .04); g.translate(14.6, Y0 + 1.85, -(N1 - .02)); add('frame', g); plane(info, .8, .56, 14.6, Y0 + 1.85, N1 - .045); }
  /* 큰 화분(떡갈고무나무 느낌) */
  function tree(U, N, h) { cyl('pot', U, Y0 + .22, N, .2, .15, .44, 18); cyl('dark', U, Y0 + .43, N, .18, .18, .02, 16); cyl('wal', U, Y0 + .44 + h * .4, N, .015, .02, h * .8, 6); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .6 + (i / 26) * h * .85, r = .1 + rnd() * .22; const g = new T.SphereGeometry(.09, 7, 5); g.scale(1, .3, 1.5); g.rotateX(-.4 - rnd() * .5); g.rotateY(a); g.translate(U + Math.sin(a) * r, Y0 + y, -(N) + Math.cos(a) * r); add(i % 3 ? 'leaf' : 'leaf2', g); } BLOB.push([U, N, .28, .3]); }
  const PLANT = [[R0 + .45, N1 - .5, 1.5], [R1 - .45, N0 + .5, 1.6], [R0 + .45, N0 + .5, 1.4], [TX - .45, N1 - .5, 1.5]]; for (const [U, N, h] of PLANT) tree(U, N, h);
  /* 천장: 오크 보 3줄·매입등 */
  for (const N of [3.9, 6.9, 9.6]) box('oak', cu, Y0 + RH - .08, N, R1 - R0, .16, .12);
  for (const U of [9.4, 14.5, 19.3]) for (const N of [2.6, 8.2]) { cyl('white', U, Y0 + RH - .01, N, .07, .07, .01, 14); LAMP.push({ x: U, y: Y0 + RH - .05, z: -N, I: .42, r: 2.2, c: [1, .9, .76], down: 1 }); }
  /* ── 빛 굽기: 꼭짓점마다 주변광×그늘 + 조명들 ── */
  const AMB = [.4, .385, .36];
  function shadeV(x, y, z, nx, ny, nz, out) { const U = x, N = -z, h = y - Y0; let ao = 1;
    if (ny > .6 && h < .05) { const d = Math.min(U - R0, R1 - U, N - N0, N1 - N); if (d > -0.01 && N > N0) ao *= 1 - .4 * Math.exp(-Math.max(0, d) / .3); for (const [bu, bn, r, s, rect] of BLOB) { const dd = rect ? Math.max(Math.abs(U - bu) - r / 2, Math.abs(N - bn) - .38, 0) / .2 : Math.hypot(U - bu, N - bn) / r; ao *= 1 - s * Math.exp(-dd * dd * 1.6); } }
    else if (Math.abs(ny) < .5 && N > N0 - .1) { ao *= 1 - .32 * Math.exp(-Math.max(0, h) / .28); ao *= 1 - .15 * Math.exp(-Math.max(0, RH - h) / .3); const dc = Math.min(Math.abs(U - R0), Math.abs(U - R1), Math.abs(N - N0), Math.abs(N - N1)); const dc2 = Math.abs(nx) > .5 ? Math.min(Math.abs(N - N0), Math.abs(N - N1)) : Math.min(Math.abs(U - R0), Math.abs(U - R1)); ao *= 1 - .22 * Math.exp(-dc2 / .35); }
    else if (ny < -.6 && h > RH - .05) { const dc = Math.min(U - R0, R1 - U, N - N0, N1 - N); ao *= 1 - .25 * Math.exp(-Math.max(0, dc) / .4); }
    if (ny < -.5 && h < RH - .1) ao *= .6; else if (Math.abs(ny) < .5) ao *= .9;
    let r = AMB[0] * ao, g = AMB[1] * ao, b = AMB[2] * ao;
    for (const l of LAMP) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) + 1e-4; let nd = (nx * dx + ny * dy + nz * dz) / d; if (nd <= 0) continue; if (l.wide) nd = .4 + .6 * nd; let f = l.I * nd / (1 + d2 / (l.r * l.r)); if (l.down) f *= .25 + .75 * Math.max(0, -dy / d); if (l.face) { const fd = -(l.face[0] * dx + l.face[1] * dy + l.face[2] * dz) / d; f *= Math.max(0, fd) * .8 + .2; } f *= .55 + .45 * ao; r += f * l.c[0]; g += f * l.c[1]; b += f * l.c[2]; }
    const e = 1.08; out[0] = Math.min(1.25, r * e); out[1] = Math.min(1.25, g * e); out[2] = Math.min(1.25, b * e); }
  const tmp = [0, 0, 0], col = new T.Color();
  for (const k in K) { const o = K[k]; if (!o.L.length) continue; let cnt = 0; for (const g of o.L) cnt += g.attributes.position.count; const P = new Float32Array(cnt * 3), Nn = new Float32Array(cnt * 3), UV = new Float32Array(cnt * 2), C = new Float32Array(cnt * 3); let q = 0;
    for (const g of o.L) { const p = g.attributes.position, nm = g.attributes.normal, tint = g.userData && g.userData.tint ? col.set(g.userData.tint) : null; for (let i = 0; i < p.count; i++, q++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = nm.getX(i), ny = nm.getY(i), nz = nm.getZ(i); P[q * 3] = x; P[q * 3 + 1] = y; P[q * 3 + 2] = z; Nn[q * 3] = nx; Nn[q * 3 + 1] = ny; Nn[q * 3 + 2] = nz;
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); let a, bq; if (ay >= ax && ay >= az) { a = x; bq = z; } else if (ax >= az) { a = z; bq = y; } else { a = x; bq = y; } UV[q * 2] = a / o.s; UV[q * 2 + 1] = bq / o.s;
        shadeV(x, y, z, nx, ny, nz, tmp); if (tint) { tmp[0] *= tint.r * 1.6; tmp[1] *= tint.g * 1.6; tmp[2] *= tint.b * 1.6; } C[q * 3] = tmp[0]; C[q * 3 + 1] = tmp[1]; C[q * 3 + 2] = tmp[2]; } g.dispose(); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(Nn, 3)); geo.setAttribute('uv', new T.BufferAttribute(UV, 2)); geo.setAttribute('color', new T.BufferAttribute(C, 3));
    const me = new T.Mesh(geo, o.m); if (o.m.transparent) me.renderOrder = 3; G.add(me); o.L = null; }
  /* 전구 빛 번짐 */
  const tGlow = tex(64, 64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,220,160,.9)'); gr.addColorStop(.3, 'rgba(255,200,130,.25)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }, false);
  const gm = new T.SpriteMaterial({ map: tGlow, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); for (const l of LAMP) if (l.down && l.y < Y0 + 2.5) { const s = new T.Sprite(gm); s.position.set(l.x, l.y - .02, l.z); s.scale.setScalar(.55); G.add(s); }
  /* 간판(현관 위) */
  { const t = tex(512, 128, g => { g.fillStyle = '#2c2521'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#f3e3c3'; g.font = 'bold 60px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('주민 카페', 256, 66); }, false); const m = plane(t, 1.9, .48, DU, Y0 + 3.05, PN - .02, Math.PI); m.material.color.set('#ffffff'); }
  /* 유리문 두 짝(가까이 가면 열림) */
  const gl = K.glass.m, mt = new T.MeshBasicMaterial({ color: '#2a2b2d' });
  const doors = [-1, 1].map(s => { const h = new T.Group(); h.position.set(DU + s * DW, Y0, -(PN + .03)); const lf = new T.Mesh(new T.BoxGeometry(DW, 2.5, .03), new T.MeshBasicMaterial({ color: '#dcecf0', transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide })); lf.position.set(-s * DW / 2, 1.27, 0); lf.renderOrder = 3; const fr = new T.Mesh(new T.BoxGeometry(.05, 2.5, .05), mt); fr.position.set(-s * (DW - .03), 1.27, 0); const f2 = new T.Mesh(new T.BoxGeometry(.05, 2.5, .05), mt); f2.position.set(-s * .03, 1.27, 0); const tp = new T.Mesh(new T.BoxGeometry(DW, .05, .05), mt); tp.position.set(-s * DW / 2, 2.5, 0); const hd = new T.Mesh(new T.CylinderGeometry(.012, .012, .6, 8), new T.MeshBasicMaterial({ color: '#b89455' })); hd.position.set(-s * (DW - .12), 1.1, -.06); h.add(lf, fr, f2, tp, hd); G.add(h); return { h, s }; });
  G.traverse(o => { o.userData.noWall = 1; o.castShadow = false; o.receiveShadow = false; }); D.scene.add(G); G.updateMatrixWorld(true);
  const dw = W(DU, PN); let dOpen = 0;
  const TBL = TB.map(t => ({ U: t.U, N: t.N, r: t.k === 4 ? .52 : .42 })).concat(PLANT.map(([U, N]) => ({ U, N, r: .3 })));
  const RECT = [[C0 - .05, C1 + .05, CN - .45, CN + .4], [9.25, 11.95, N1 - .5, N1], [TX, R1, N1 - .62, N1]];
  const inRoom = (U, N) => U > R0 - .05 && U < R1 + .05 && N > N0 - .05 && N < N1 + .05, inPass = (U, N) => Math.abs(U - DU) < PH + .1 && N > PN - .3 && N < N0 + .05;
  const api = {
    SEATS, TB, y: Y0,
    /* 이 자리에서 바깥 벽 충돌을 끌지(방·통로·현관 안) */
    skip(x, z) { const [U, N] = L(x, z); return inRoom(U, N) || inPass(U, N); },
    in(x, z) { const [U, N] = L(x, z); return inRoom(U, N) || (Math.abs(U - DU) < DW + .1 && N > -.2 && N < N0 + .05); },
    /* 사람(반지름 .28) 밀어내기: 방 벽·통로 벽·현관 유리·테이블·화분·카운터·장 */
    push(p, r = .28) { const [U, N] = L(p.x, p.z); if (!inRoom(U, N) && !inPass(U, N)) return false; let U2 = U, N2 = N;
      if (N >= N0 + r || (N >= N0 - .05 && Math.abs(U - DU) > DW - r)) { U2 = Math.max(R0 + r, Math.min(R1 - r, U)); N2 = Math.max(N0 + r, Math.min(N1 - r, N)); if (N < N0 + r && Math.abs(U - DU) <= DW - r) N2 = N; }
      else if (N >= -.05) U2 = Math.max(DU - DW + r, Math.min(DU + DW - r, U)); else { U2 = Math.max(DU - PH + r, Math.min(DU + PH - r, U)); }
      if (N2 >= N0) { for (const t of TBL) { const dx = U2 - t.U, dn = N2 - t.N, d = Math.hypot(dx, dn), m = t.r + r * .6; if (d < m && d > 1e-4) { U2 = t.U + dx / d * m; N2 = t.N + dn / d * m; } }
        for (const [a, b, c, d] of RECT) if (U2 > a - r && U2 < b + r && N2 > c - r && N2 < d + r) { const m = [U2 - (a - r), b + r - U2, N2 - (c - r), d + r - N2], i = m.indexOf(Math.min(...m)); if (i === 0) U2 = a - r; else if (i === 1) U2 = b + r; else if (i === 2) N2 = c - r; else N2 = d + r; } }
      if (U2 === U && N2 === N) return false; p.x = A[0] + u[0] * U2 + n[0] * N2; p.z = A[1] + u[1] * U2 + n[1] * N2; return true; },
    /* 카메라 막기: 안에 있는 사람의 카메라가 방 밖·원래 지붕면 위로 못 나감 */
    cam(px, pz, x, y, z) { const [pU, pN] = L(px, pz); if (!(inRoom(pU, pN) || inPass(pU, pN))) return false; const [U, N] = L(x, z); if (y > CAMY) return true; if (inRoom(U, N)) return U < R0 + .12 || U > R1 - .12 || N < N0 + .12 && Math.abs(U - DU) > DW - .1 || N > N1 - .12; return !(Math.abs(U - DU) < (N < 0 ? PH : DW) - .1 && N > PN + .1); },
    seatAt(x, y, z) { for (const s of SEATS) if (Math.hypot(s.x - x, s.z - z) < .32 && Math.abs(y - s.y) < .5) return s; return null; },
    tick(px, pz, others) { const near = (x, z) => Math.hypot(x - dw[0], z - dw[1]) < 2.6; let o = near(px, pz); if (!o && others) for (const q of others) if (near(q.x, q.z)) { o = true; break; } dOpen += ((o ? 1 : 0) - dOpen) * .12; for (const d of doors) d.h.rotation.y = d.s * dOpen * 1.45; }
  };
  (window.__play = window.__play || []).push(...SEATS);
  window.__cafe = api; return api;
}
