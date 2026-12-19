/* 12-19 사용자 '영장산 등산로 연결해줘'(재미있는 기능 73번).
   단지 북서쪽 모서리 → 현충탑 공원 광장 → 능선(실제 OSM 등산로 1165289826) → 영장산 정상(해발 193.7m, OSM 봉우리 37.4485 127.1219 근처)
   길: 흙길 띠(지형 삼각형 위), 가파른 곳 통나무 계단·로프 난간, 들머리 아치·이정표, 정상: 정상석·전망 데크·벤치·안내판
   정상에 오르면 도착 카드(걸린 시간, 오늘·모두 몇 번째) — 기록은 이 브라우저(bjHike) */
export function initTrail(T, D) {
  if (window.__trail) return window.__trail;
  const top = (x, z) => { const t = D.terrTop ? D.terrTop(x, z) : -1e9; return t > -1e8 ? t : D.groundAt(x, z); };
  /* 정상: 지형 격자는 부드럽게 깎여 실제 봉우리(−434,−270)보다 능선 동쪽이 더 높게 나옴 → 반경 45m 안에서 가장 높은 곳 */
  let S = [-434, -270], sy = -1e9; for (let dx = -45; dx <= 45; dx += 3) for (let dz = -45; dz <= 45; dz += 3) { if (dx * dx + dz * dz > 2025) continue; const y = top(-434 + dx, -270 + dz); if (y > sy) { sy = y; S = [-434 + dx, -270 + dz]; } }
  const R0 = [[-174, -40], [-190, -50], [-215, -58], [-244, -64], [-247, -90], [-250, -120], [-255, -150], [-258, -180], [-259, -210], [-260, -240], [-262, -266], [-276, -262], [-290, -258], [-314, -259], [-337, -259], [-353, -248], [-378, -236], [-389, -235], [-404, -236]];
  const R = R0.slice(); { /* 능선 끝에서 정상까지 */ const L = R[R.length - 1]; if (Math.hypot(S[0] - L[0], S[1] - L[1]) > 4) R.push([(L[0] + S[0]) / 2, (L[1] + S[1]) / 2]); R.push([S[0] + 4, S[1] + 3]); }
  /* 1m 간격으로 고르게 + 살짝 매끈하게 */
  const P = []; for (let i = 0; i < R.length - 1; i++) { const [a, b] = [R[i], R[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } P.push(R[R.length - 1]);
  for (let it = 0; it < 3; it++) for (let i = 1; i < P.length - 1; i++) P[i] = [(P[i - 1][0] + P[i][0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + P[i][1] * 2 + P[i + 1][1]) / 4];
  const N = P.length, Y = P.map(p => top(p[0], p[1])), dist = [0]; for (let i = 1; i < N; i++) dist.push(dist[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const LEN = dist[N - 1], dir = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const slope = i => { const a = Math.max(0, i - 2), b = Math.min(N - 1, i + 2); return (Y[b] - Y[a]) / Math.max(.5, dist[b] - dist[a]); };
  const G = new T.Group(); G.name = 'trail'; D.scene.add(G);
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(9157);

  /* ───── 흙길 띠: 폭 1.7m, 가장자리는 풀과 섞이게 투명 ───── */
  const tDirt = cv(256, 512, (g, w, h) => { g.fillStyle = '#8a7258'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 90 + rnd() * 70 | 0; g.fillStyle = `rgba(${v + 30},${v + 12},${v - 12},${.25 + rnd() * .35})`; const r = .6 + rnd() * 2.4; g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, 7); g.fill(); }
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(${150 + rnd() * 40 | 0},${140 + rnd() * 30 | 0},${120 + rnd() * 30 | 0},.8)`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 5, 1.5 + rnd() * 3, rnd() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${60 + rnd() * 30 | 0},${48 + rnd() * 20 | 0},30,.55)`; g.lineWidth = 1 + rnd() * 2; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd() * 30 - 15, y + rnd() * 20, x + rnd() * 40 - 20, y + rnd() * 40); g.stroke(); }
    const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(92,110,60,1)'); e.addColorStop(.16, 'rgba(92,110,60,0)'); e.addColorStop(.84, 'rgba(92,110,60,0)'); e.addColorStop(1, 'rgba(92,110,60,1)'); g.fillStyle = e; g.fillRect(0, 0, w, h); });
  tDirt.wrapT = T.RepeatWrapping;
  { const pos = [], uv = [], idx = [], HW = .85; for (let i = 0; i < N; i++) { const [ux, uz] = dir(i), nx = -uz, nz = ux;
      for (const s of [-1, 1]) { const x = P[i][0] + nx * HW * s * 1.15, z = P[i][1] + nz * HW * s * 1.15; pos.push(x, Math.max(top(x, z), Y[i] - .25) + .07, z); uv.push(s < 0 ? 0 : 1, dist[i] / 3.4); }
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tDirt, transparent: true, alphaTest: .02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.renderOrder = 1; m.receiveShadow = true; G.add(m);
    /* 가장자리 색이 풀색이라 투명 대신 색으로 섞임 — 위 alpha는 0~1 그대로(가장자리 알파 낮춤) */
    m.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= smoothstep(0.0, 0.18, vMapUv.x) * smoothstep(1.0, 0.82, vMapUv.x);'); }; }

  /* ───── 통나무 계단(기울기 12% 넘는 곳, 0.9m마다)·로프 난간(18% 넘는 곳, 양쪽 4m마다) ───── */
  const wood = new T.MeshLambertMaterial({ color: 0x7a5434 }), woodL = new T.MeshLambertMaterial({ color: 0x9a7350 }), rope = new T.MeshLambertMaterial({ color: 0xcdb48a });
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), SC = new T.Vector3(1, 1, 1), YA = new T.Vector3(0, 1, 0), steps = [], posts = [], ropes = [];
  { let next = 0, nextP = 0; for (let i = 2; i < N - 2; i++) { const s = Math.abs(slope(i)), [ux, uz] = dir(i), yaw = Math.atan2(ux, uz);
      if (s > .12 && dist[i] >= next) { steps.push([P[i][0], Y[i] + .06, P[i][1], yaw]); next = dist[i] + Math.max(.6, Math.min(1.4, .16 / s)); }
      if (s > .18 && dist[i] >= nextP) { for (const sd of [-1, 1]) posts.push([P[i][0] - uz * 1.05 * sd, P[i][1] + ux * 1.05 * sd, sd]); nextP = dist[i] + 4; } } }
  const inst = (geo, mat, list, f) => { if (!list.length) return; const im = new T.InstancedMesh(geo, mat, list.length); list.forEach((q, k) => { f(q); im.setMatrixAt(k, M4); }); im.castShadow = true; im.receiveShadow = true; G.add(im); };
  const log = new T.CylinderGeometry(.075, .075, 1.55, 8); log.rotateZ(Math.PI / 2);
  inst(log, woodL, steps, q => { Q.setFromAxisAngle(YA, q[3]); M4.compose(V.set(q[0], q[1], q[2]), Q, SC); });
  const post = new T.CylinderGeometry(.05, .055, .9, 7); post.translate(0, .42, 0);
  inst(post, wood, posts, q => { Q.identity(); M4.compose(V.set(q[0], top(q[0], q[1]) - .02, q[1]), Q, SC); });
  for (const sd of [-1, 1]) { const L = posts.filter(p => p[2] === sd); for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 6) continue; ropes.push([a, b, l]); } }
  const rg = new T.CylinderGeometry(.018, .018, 1, 5); rg.rotateX(Math.PI / 2);
  inst(rg, rope, ropes, ([a, b, l]) => { const ya = top(a[0], a[1]) + .72, yb = top(b[0], b[1]) + .72, dy = yb - ya, L3 = Math.hypot(l, dy); V.set((a[0] + b[0]) / 2, (ya + yb) / 2 - .05, (a[1] + b[1]) / 2); const m = new T.Matrix4().lookAt(new T.Vector3(a[0], ya, a[1]), new T.Vector3(b[0], yb, b[1]), YA); Q.setFromRotationMatrix(m); M4.compose(V, Q, new T.Vector3(1, 1, L3)); });

  /* ───── 글자 판 ───── */
  const board = (lines, w, h, bg = '#5b3f26', fg = '#f6ecd8', fs = 54) => cv(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 12; i++) { g.lineWidth = 1 + rnd() * 2; g.beginPath(); const y = rnd() * H; g.moveTo(0, y); g.bezierCurveTo(W / 3, y + rnd() * 8 - 4, W * 2 / 3, y + rnd() * 8 - 4, W, y + rnd() * 6 - 3); g.stroke(); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((t, i) => { const f = Array.isArray(t) ? t[1] : fs; g.font = `bold ${f}px "Noto Sans KR", sans-serif`; g.fillText(Array.isArray(t) ? t[0] : t, W / 2, H * (i + .5) / lines.length); }); });
  const plate = (tex, w, h, x, y, z, yaw, two) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: tex, side: two ? T.DoubleSide : T.FrontSide })); m.position.set(x, y, z); m.rotation.y = yaw; G.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, yaw = 0) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  const at = d0 => { let i = dist.findIndex(d => d >= d0); if (i < 0) i = N - 1; return i; };
  const km = d => d >= 1000 ? (d / 1000).toFixed(1) + 'km' : Math.round(d / 10) * 10 + 'm';

  /* 들머리: 나무 아치 '영장산 등산로' + 이정표 */
  { const i = at(5), [ux, uz] = dir(i), yaw = Math.atan2(ux, uz), x = P[i][0], z = P[i][1], y = Y[i];
    for (const s of [-1, 1]) box(.18, 2.7, .18, wood, x - uz * 1.25 * s, y + 1.3, z + ux * 1.25 * s, yaw);
    box(2.9, .2, .24, wood, x, y + 2.62, z, yaw);
    const t = board(['영장산 등산로'], 768, 160, '#4a3320', '#f3e3c0', 86); plate(t, 2.2, .46, x - ux * .13, y + 2.28, z - uz * .13, yaw + Math.PI, true);
    const j = at(9), [vx, vz] = dir(j), p = [P[j][0] - vz * 1.5, P[j][1] + vx * 1.5], py = top(p[0], p[1]); box(.12, 1.9, .12, wood, p[0], py + .9, p[1]);
    const a1 = board([['▲ 영장산 정상', 60], [km(LEN - dist[j]), 52]], 512, 200, '#5b3f26'), a2 = board([['▼ 우리 단지', 60], [km(dist[j]), 52]], 512, 200, '#5b3f26'), yaw2 = Math.atan2(vx, vz);
    plate(a1, .9, .35, p[0], py + 1.62, p[1], yaw2 + Math.PI / 2, true); plate(a2, .9, .35, p[0], py + 1.2, p[1], yaw2 - Math.PI / 2, true); }
  /* 가운데 이정표(광장·능선) */
  for (const d0 of [70, Math.round(LEN * .62)]) { const i = at(d0), [ux, uz] = dir(i), p = [P[i][0] - uz * 1.4, P[i][1] + ux * 1.4], py = top(p[0], p[1]), yaw = Math.atan2(ux, uz); box(.12, 1.8, .12, wood, p[0], py + .85, p[1]);
    plate(board([['▲ 정상 ' + km(LEN - dist[i]), 58]], 512, 130), .9, .23, p[0], py + 1.5, p[1], yaw + Math.PI / 2, true); plate(board([['▼ 단지 ' + km(dist[i]), 58]], 512, 130), .9, .23, p[0], py + 1.2, p[1], yaw - Math.PI / 2, true); }
  /* 현충탑 공원 광장 벤치 */
  const bench = (x, z, yaw) => { const y = top(x, z); box(1.6, .06, .42, woodL, x, y + .45, z, yaw); for (const s of [-1, 1]) box(.08, .45, .38, new T.MeshLambertMaterial({ color: 0x3c3f42 }), x + Math.cos(yaw) * .7 * s, y + .22, z - Math.sin(yaw) * .7 * s, yaw); box(1.6, .3, .05, woodL, x - Math.sin(yaw) * .2, y + .72, z - Math.cos(yaw) * .2, yaw); };

  /* ───── 정상: 전망 데크(8×6m, 지면 위 0.45m)·정상석·벤치·안내판 ───── */
  const DK = { x: S[0], z: S[1], y: sy + .45, w: 8, d: 6, yaw: Math.atan2(-S[0], -S[1]) }; /* 데크 긴 변이 단지(남동) 쪽을 봄 */
  { const deck = new T.Group(); deck.position.set(DK.x, DK.y, DK.z); deck.rotation.y = DK.yaw; G.add(deck);
    const tP = cv(256, 256, (g, w, h) => { for (let k = 0; k < 8; k++) { const v = 120 + rnd() * 30 | 0; g.fillStyle = `rgb(${v + 30},${v},${v - 40})`; g.fillRect(0, k * 32, w, 30); g.fillStyle = 'rgba(40,25,10,.5)'; g.fillRect(0, k * 32 + 30, w, 2); for (let q = 0; q < 6; q++) { g.fillStyle = 'rgba(60,40,20,.18)'; g.fillRect(rnd() * w, k * 32 + rnd() * 28, 30 + rnd() * 60, 1.5); } } });
    tP.wrapS = tP.wrapT = T.RepeatWrapping; tP.repeat.set(2, 3);
    const top6 = new T.Mesh(new T.BoxGeometry(DK.w, .12, DK.d), new T.MeshLambertMaterial({ map: tP })); top6.receiveShadow = top6.castShadow = true; deck.add(top6);
    const legM = wood; for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) { const lx = sx * (DK.w / 2 - .2), lz = sz * (DK.d / 2 - .2); const w = new T.Vector3(lx, 0, lz).applyAxisAngle(YA, DK.yaw); const gy = top(DK.x + w.x, DK.z + w.z); const h = Math.max(.3, DK.y - gy + .3); const l = new T.Mesh(new T.BoxGeometry(.16, h, .16), legM); l.position.set(lx, -h / 2, lz); deck.add(l); }
    /* 난간: 앞(남동)과 양옆, 뒤쪽 가운데는 출입구 */
    const rail = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); for (const yy of [.55, 1.05]) { const r = new T.Mesh(new T.BoxGeometry(.07, .07, l), woodL); r.position.set((x0 + x1) / 2, yy, (z0 + z1) / 2); r.rotation.y = a; deck.add(r); } const n = Math.max(1, Math.round(l / 1.4)); for (let k = 0; k <= n; k++) { const p = new T.Mesh(new T.BoxGeometry(.1, 1.1, .1), wood); p.position.set(x0 + (x1 - x0) * k / n, .55, z0 + (z1 - z0) * k / n); deck.add(p); } };
    const hw = DK.w / 2 - .05, hd = DK.d / 2 - .05; rail(-hw, hd, hw, hd); rail(-hw, -hd, -hw, hd); rail(hw, -hd, hw, hd); rail(-hw, -hd, -1, -hd); rail(1, -hd, hw, -hd);
    for (const sx of [-2.2, 2.2]) { const b = new T.Group(); b.position.set(sx, 0, -1.6); deck.add(b); const s1 = new T.Mesh(new T.BoxGeometry(1.6, .06, .42), woodL); s1.position.y = .45; b.add(s1); const s2 = new T.Mesh(new T.BoxGeometry(1.6, .3, .05), woodL); s2.position.set(0, .72, -.2); b.add(s2); for (const s of [-.7, .7]) { const l = new T.Mesh(new T.BoxGeometry(.08, .45, .38), new T.MeshLambertMaterial({ color: 0x3c3f42 })); l.position.set(s, .22, 0); b.add(l); } }
    /* 안내판: 전망 방향 그림 */
    const tInfo = cv(1024, 520, (g, w, h) => { g.fillStyle = '#21402f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2ead6'; g.font = 'bold 66px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.fillText('영장산 전망대', w / 2, 90); g.font = '40px "Noto Sans KR",sans-serif'; g.fillText('해발 193.7m · 성남시 수정구 태평동·복정동', w / 2, 160);
      g.strokeStyle = '#c9b77f'; g.lineWidth = 4; g.beginPath(); g.moveTo(60, 200); g.lineTo(w - 60, 200); g.stroke(); g.font = '44px "Noto Sans KR",sans-serif'; g.textAlign = 'left';
      [['↘ 우리 단지 (복정2 A-1)', '약 ' + km(Math.hypot(DK.x, DK.z))], ['→ 위례·남한산성', '동쪽'], ['↖ 잠실 롯데월드타워', '북쪽 약 7km'], ['↙ 성남 시내·남한산성로', '남서쪽']].forEach((r, k) => { g.fillStyle = '#f2ead6'; g.fillText(r[0], 80, 270 + k * 62); g.fillStyle = '#c9b77f'; g.textAlign = 'right'; g.fillText(r[1], w - 80, 270 + k * 62); g.textAlign = 'left'; }); });
    const ib = new T.Group(); ib.position.set(-hw + .6, 0, -hd + .5); ib.rotation.y = Math.PI * .85; deck.add(ib); for (const s of [-.5, .5]) { const l = new T.Mesh(new T.BoxGeometry(.08, 1.1, .08), wood); l.position.set(s, .55, 0); ib.add(l); } const ip = new T.Mesh(new T.PlaneGeometry(1.2, .61), new T.MeshLambertMaterial({ map: tInfo, side: T.DoubleSide })); ip.position.y = 1.2; ip.rotation.x = -.35; ib.add(ip);
    /* 정상석(데크 뒤 출입구 옆 땅 위) */
    const w = new T.Vector3(2.2, 0, -DK.d / 2 - 1.3).applyAxisAngle(YA, DK.yaw), sx = DK.x + w.x, sz = DK.z + w.z, gy = top(sx, sz);
    const tStone = cv(512, 900, (g, W, H) => { g.fillStyle = '#7d7a72'; g.fillRect(0, 0, W, H); for (let i = 0; i < 3000; i++) { const v = 100 + rnd() * 70 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 10},.5)`; g.fillRect(rnd() * W, rnd() * H, 2, 2); } g.fillStyle = '#2b2925'; g.textAlign = 'center'; g.font = 'bold 150px "Noto Serif KR","Nanum Myeongjo",serif'; ['영', '장', '산'].forEach((c, k) => g.fillText(c, W / 2, 210 + k * 190)); g.font = 'bold 70px "Noto Sans KR",sans-serif'; g.fillText('193.7m', W / 2, 820); });
    const sg = new T.BoxGeometry(.62, 1.25, .38, 1, 1, 1), stone = new T.Mesh(sg, [new T.MeshLambertMaterial({ color: 0x7d7a72 }), new T.MeshLambertMaterial({ color: 0x7d7a72 }), new T.MeshLambertMaterial({ color: 0x86837b }), new T.MeshLambertMaterial({ color: 0x7d7a72 }), new T.MeshLambertMaterial({ map: tStone }), new T.MeshLambertMaterial({ color: 0x7d7a72 })]);
    stone.position.set(sx, gy + .6, sz); stone.rotation.y = DK.yaw + Math.PI; stone.castShadow = true; G.add(stone); const base = new T.Mesh(new T.BoxGeometry(1, .22, .7), new T.MeshLambertMaterial({ color: 0x8d8a82 })); base.position.set(sx, gy + .02, sz); base.rotation.y = stone.rotation.y; G.add(base);
    DK.stone = [sx, sz]; }
  bench(-238, -58, Math.PI * .1);

  /* ───── 걷기 바닥: 데크 위는 데크 높이 ───── */
  const inDeck = (x, z) => { const dx = x - DK.x, dz = z - DK.z, c = Math.cos(-DK.yaw), s = Math.sin(-DK.yaw), lx = dx * c + dz * s, lz = -dx * s + dz * c; return Math.abs(lx) < DK.w / 2 && Math.abs(lz) < DK.d / 2 + (Math.abs(lx) < 1 ? 1.2 : 0); };
  const prev = window.__floorY; window.__floorY = (x, z, g) => { const v = prev ? prev(x, z, g) : g; return inDeck(x, z) ? Math.max(v, DK.y + .06) : v; };

  /* ───── 가는 길 나무 치우기(충돌 원) ───── */
  if (D.TREEC) for (let k = D.TREEC.length - 1; k >= 0; k--) { const t = D.TREEC[k]; let near = false; for (let i = 0; i < N; i += 3) if (Math.abs(P[i][0] - t[0]) < 2 && Math.abs(P[i][1] - t[1]) < 2) { near = true; break; } if (near || inDeck(t[0], t[1])) D.TREEC.splice(k, 1); }

  /* 길 위에 서 있던 숲 나무·풀 덤불(장면의 인스턴스 메시) 치우기: 길 중심 1.4m(키 3m 넘는 나무는 2.2m, 데크 둘레 5m) 안의 것만 크기 0 — 늦게 만들어지는 덩어리도 있어 몇 번 더 봄 */
  const cell = new Map(), CK = (x, z) => Math.floor(x / 4) + ',' + Math.floor(z / 4); P.forEach((p, i) => { const k = CK(p[0], p[1]); (cell.get(k) || cell.set(k, []).get(k)).push(i); });
  const pd = (x, z) => { let b = 1e9; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const i of cell.get((Math.floor(x / 4) + dx) + ',' + (Math.floor(z / 4) + dz)) || []) { const d = Math.hypot(P[i][0] - x, P[i][1] - z); if (d < b) b = d; } return b; };
  const mI = new T.Matrix4(), vI = new T.Vector3(), Z0 = new T.Matrix4().makeScale(0, 0, 0);
  const hit = (x, z, h) => x > -470 && x < -150 && z > -300 && z < -20 && (pd(x, z) < (h > 3 ? 2.4 : 1.4) || inDeck(x, z) || Math.hypot(x - DK.x, z - DK.z) < 6.5 || view(x, z, h));
  /* 전망 데크 앞(단지 쪽) 부채꼴 85m·±24° 안 나무는 치워 단지가 내려다보이게 */
  const view = (x, z, h) => { if (h < 1.2) return false; const dx = x - DK.x, dz = z - DK.z, d = Math.hypot(dx, dz); if (d > 85 || d < 2) return false; const a = Math.atan2(dx, dz) - DK.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .42; };
  const hOf = o => { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; return bb ? bb.max.y - bb.min.y : 0; };
  const clear = () => { let n = 0;
    /* 걷기 때 둘레 나무를 다시 채우는 원본 목록(window.__near: [메시, 원본 행렬들, 색, 개수, 거리²]) — 여기서 지워야 다시 나타나지 않음 */
    for (const e of window.__near || []) { const [o, A, , cnt] = e, tall = hOf(o); for (let k = 0; k < cnt; k++) { const b = k * 16, sy = Math.hypot(A[b + 4], A[b + 5], A[b + 6]); if (sy > 0 && hit(A[b + 12], A[b + 14], tall * sy)) { for (const q of [0, 1, 2, 4, 5, 6, 8, 9, 10]) A[b + q] = 0; n++; } } }
    D.scene.traverse(o => { if (!o.isInstancedMesh || o.parent === G) return; const tall = hOf(o); let any = false; o.updateMatrixWorld();
      for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, mI); const sy = Math.hypot(mI.elements[4], mI.elements[5], mI.elements[6]); if (!sy) continue; vI.setFromMatrixPosition(mI).applyMatrix4(o.matrixWorld); if (hit(vI.x, vI.z, tall * sy)) { o.setMatrixAt(k, Z0); any = true; n++; } }
      if (any) { o.instanceMatrix.needsUpdate = true; if (o.computeBoundingSphere) o.computeBoundingSphere(); } }); return n; };
  window.__trailClear = clear; clear(); setTimeout(clear, 4000); setTimeout(clear, 15000); let cx = 1e9, cz = 1e9; setInterval(() => { const p = window.__walk && window.__walk.P; if (p && p.x < -140 && p.z < -10 && Math.hypot(p.x - cx, p.z - cz) > 10) { cx = p.x; cz = p.z; setTimeout(clear, 400); } }, 1000);

  /* ───── 등산 기록·도착 카드·길 안내 ───── */
  const css = document.createElement('style'); css.textContent = `#hkCard{position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:40;background:rgba(252,250,244,.97);color:#22262d;border-radius:18px;padding:18px 22px;min-width:240px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.3);font:15px/1.55 "Noto Sans KR",system-ui,sans-serif}#hkCard b{display:block;font-size:22px;margin-bottom:4px}#hkCard button{margin-top:10px;border:0;border-radius:10px;background:#2f6b3f;color:#fff;font:700 14px inherit;font-family:inherit;padding:9px 16px;cursor:pointer}
#hkTip{position:fixed;left:50%;top:calc(96px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:31;background:rgba(30,46,34,.82);color:#fff;border-radius:14px;padding:7px 14px;font:600 14px "Noto Sans KR",system-ui,sans-serif;pointer-events:none;transition:opacity .4s}`; document.head.append(css);
  const tip = document.createElement('div'); tip.id = 'hkTip'; tip.style.opacity = 0; document.body.append(tip);
  const today = () => new Date().toLocaleDateString('sv-SE'), rd = () => { try { return JSON.parse(localStorage.getItem('bjHike') || '{}'); } catch (e) { return {}; } };
  let startT = 0, onTop = false, lastTip = '';
  const near = (x, z) => { let b = 1e9, bi = 0; for (let i = 0; i < N; i += 2) { const d = Math.hypot(P[i][0] - x, P[i][1] - z); if (d < b) { b = d; bi = i; } } return [b, bi]; };
  function arrive() { const h = rd(), d = today(), first = h.d !== d; h.n = (h.n || 0) + 1; h.t = first ? 1 : (h.t || 0) + 1; if (first) h.days = (h.days || 0) + 1; h.d = d; const sec = startT ? Math.round((performance.now() - startT) / 1000) : 0; if (sec > 20 && (!h.best || sec < h.best)) { h.best = sec; h.nb = 1; } else h.nb = 0; try { localStorage.setItem('bjHike', JSON.stringify(h)); } catch (e) { }
    const mm = s => Math.floor(s / 60) + '분 ' + (s % 60) + '초'; const c = document.createElement('div'); c.id = 'hkCard';
    c.innerHTML = `<b>🏔️ 영장산 정상 도착!</b>해발 193.7m${sec > 20 ? '<br>걸린 시간 ' + mm(sec) + (h.nb ? ' · 내 최고 기록!' : '') : ''}<br>${first ? '오늘 첫 등정 · ' : '오늘 ' + h.t + '번째 · '}모두 ${h.n}번 올랐어요<br><span style="color:#6b6f75;font-size:13px">전망 데크에서 우리 단지를 내려다보세요</span><br><button>좋아요</button>`;
    for (const t of ['keydown', 'pointerdown', 'mousedown', 'touchstart']) c.addEventListener(t, e => e.stopPropagation()); c.querySelector('button').onclick = () => c.remove(); document.getElementById('hkCard')?.remove(); document.body.append(c); setTimeout(() => c.remove(), 9000); }
  const sayTip = t => { if (t === lastTip) return; lastTip = t; tip.textContent = t; tip.style.opacity = t ? 1 : 0; };
  let acc = 0; const tick = dt => { const w = window.__walk; if (!w || !w.P) return; acc += dt; if (acc < .4) return; acc = 0; const p = w.P, [d, i] = near(p.x, p.z), dS = Math.hypot(p.x - DK.x, p.z - DK.z);
    if (dS < 7) { if (!onTop) { onTop = true; arrive(); } sayTip(''); return; } if (dS > 18) onTop = false;
    if (d < 3) { if (dist[i] < 12) { if (!startT || dist[i] < 4) startT = performance.now(); sayTip('⛰️ 영장산 등산로 · 정상까지 ' + km(LEN - dist[i])); } else sayTip('정상까지 ' + km(LEN - dist[i]) + (Math.abs(slope(i)) > .15 ? ' · 가파른 길' : '')); }
    else sayTip(''); };
  let pt = performance.now(); const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.2, (now - pt) / 1000); pt = now; if (window.__walk && window.__walk.on) tick(dt); else if (lastTip) sayTip(''); }; requestAnimationFrame(loop);

  /* 큰 지도 바로가기: 들머리·정상 */
  const s0 = at(2), s1 = at(6);
  window.__hikePlaces = [['영장산 등산로', P[s0][0], P[s0][1], P[s1][0], P[s1][1], Y[s0]], ['영장산 정상', DK.x, DK.z, DK.x + Math.sin(DK.yaw) * 40, DK.z + Math.cos(DK.yaw) * 40, DK.y + .06]];
  return window.__trail = { P, Y, LEN, DK, G, S };
}
