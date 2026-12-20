/* 12-19 사용자 '48번 베란다 꾸미기': 거실 창가(56T는 테라스) 화분 3개에 식물 10종 중 골라 심기
   하루에 한 번 물 주기 → 물 준 날만큼 자람(새싹 → 어린 식물 → 자라는 중 → 다 자람 → 꽃·열매)
   물을 안 주면 날마다 조금씩 마름(잎 색이 노랗게 → 갈색, 잎이 처짐) — 7일 동안 안 주면 완전히 죽음(치우고 새로 심기)
   저장: localStorage 'mh:veranda:동-호'(homesync로 계정 서버에 함께 저장), 초대 손님은 구경만 */
const PLANTS = [
  { k: 'monstera', f: 45, n: '몬스테라', e: '🌿', d: '구멍 난 큰 잎이 시원한 열대 식물' },
  { k: 'sansevieria', f: 50, n: '산세베리아', e: '🪴', d: '곧게 서는 칼 모양 잎, 공기 정화' },
  { k: 'stuckyi', f: 60, n: '스투키', e: '🌵', d: '통통한 원통 잎, 키우기 쉬움' },
  { k: 'rubber', f: 40, n: '고무나무', e: '🌳', d: '반짝이는 둥근 잎의 작은 나무' },
  { k: 'olive', f: 55, n: '올리브나무', e: '🫒', d: '은빛 작은 잎, 크면 열매' },
  { k: 'tomato', f: 21, n: '방울토마토', e: '🍅', d: '다 자라면 빨간 열매가 열려요' },
  { k: 'lettuce', f: 7, n: '상추', e: '🥬', d: '꼬불꼬불 연두색 잎' },
  { k: 'basil', f: 10, n: '바질', e: '🌱', d: '향긋한 작은 잎 허브' },
  { k: 'geranium', f: 28, n: '제라늄', e: '🌺', d: '다 자라면 빨간 꽃송이' },
  { k: 'sunflower', f: 14, n: '해바라기', e: '🌻', d: '키가 쑥쑥, 다 자라면 큰 노란 꽃' }];
const SLOTS = 3, DIE = 7; /* 12-19 사용자: 받침대는 화분 3개 길이, 소파·공기청정기와 안 겹치게 */
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
/* 거실 창가 줄(도면 좌표): 창(바깥 +z) 안쪽 띠. [x0, x1, z] — 56T는 테라스 난간 쪽이 아니라 거실 창 바로 밖 */
const SPOT = { '55a': [5.2, 8.75, 7.83], '55c': [5.2, 8.75, 7.83], '55b': [2.1, 5.75, 10.86], '56t': [5.3, 8.75, 8.55] }; /* 찾는 범위(도면 x0, x1, 창 안쪽 z) — 이 안에서 가구 없는 빈 곳 가운데 */
const day = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / 864e5);
/* 12-20 사용자: 식물마다 자라는 기간이 다름 — 매일 물 주면 f일(짧은 것 상추 7일 ~ 긴 것 스투키 60일)에 다 자람 */
const FULL = k => (PLANTS.find(p => p.k === k) || { f: 14 }).f, grow = q => Math.min(1, q.g / FULL(q.k));
const stageOf = (g, k) => { const f = g / FULL(k); return f < .1 ? 0 : f < .35 ? 1 : f < .7 ? 2 : f < 1 ? 3 : 4; }, STN = ['새싹', '어린 식물', '자라는 중', '다 자람', '꽃·열매'];

export function initVeranda(o) {
  const { THREE: T, scene, camera, canvas, WX, WZ, type } = o, guest = !!o.guest, KEY = 'mh:veranda:' + (o.home || 'demo-' + type), sp = SPOT[type]; if (!sp) return;
  const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && Array.isArray(d.p)) { if (d.p.length > SLOTS) { const k = d.p.filter(Boolean).slice(0, SLOTS); d.p = k; } while (d.p.length < SLOTS) d.p.push(null); return d; } } catch (e) { } return { v: 1, p: Array(SLOTS).fill(null) }; };
  let S = load(); const save = () => { if (guest) return; S.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  /* 식물 상태: 마른 날수 d(마지막 물 준 날부터), 건강 h(1 → 0), 죽음 */
  const st = q => { if (!q) return null; const d = Math.max(0, day() - q.w), dead = q.dead || d >= DIE, h = dead ? 0 : d <= 1 ? 1 : Math.max(0, 1 - (d - 1) / (DIE - 1)); return { d, dead, h, s: stageOf(q.g, q.k) }; };
  /* 죽은 것은 굳혀 둠(나중에 물 줘도 살아나지 않음) */
  let ch = false; for (const q of S.p) if (q && !q.dead && day() - q.w >= DIE) { q.dead = 1; ch = true; } if (ch) save();

  /* ───── 3D: 화분 3개짜리 나무 받침대 — 창가 띠에서 소파·공기청정기 등 낮은 가구가 없는 가장 넓은 빈 곳 가운데에 놓음 ───── */
  const G = new T.Group(); G.name = 'veranda'; scene.add(G);
  const Z = WZ(sp[2]), PITCH = .4, LEN = PITCH * SLOTS + .06; let X0 = WX(sp[0]), X1 = WX(sp[1]), CX = (X0 + X1) / 2;
  const slotX = i => CX + (i - (SLOTS - 1) / 2) * PITCH;
  const B3 = new T.Box3(), freeSpan = () => { const a = Math.min(X0, X1), b = Math.max(X0, X1), cut = [];
    for (const grp of [o.furn, o.fixed]) for (const c of (grp && grp.children) || []) { if (!c.visible || c.userData.cat === 'plantTable') continue; B3.setFromObject(c); if (B3.isEmpty() || B3.max.y > 1.5 || B3.max.y < .05) continue; if (B3.max.z < Z - .24 || B3.min.z > Z + .24 || B3.max.x < a || B3.min.x > b) continue; if (B3.max.x - B3.min.x > 3) continue; cut.push([B3.min.x - .06, B3.max.x + .06]); }
    cut.sort((p, q) => p[0] - q[0]); let best = [a, a], x = a; for (const [c0, c1] of cut) { if (c0 > x && c0 - x > best[1] - best[0]) best = [x, c0]; x = Math.max(x, c1); } if (b - x > best[1] - best[0]) best = [x, b];
    return best[1] - best[0] >= LEN ? (best[0] + best[1]) / 2 : (a + b) / 2; };
  /* 나무 결 그림 */
  const cvT = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const R0 = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242);
  const tWood = cvT(512, 64, (g, w, h) => { g.fillStyle = '#a07a52'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${90 + R0() * 40 | 0},${60 + R0() * 25 | 0},${35 + R0() * 15 | 0},${.25 + R0() * .3})`; g.lineWidth = .6 + R0() * 1.6; g.beginPath(); const y = R0() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + (R0() - .5) * 10, w * .7, y + (R0() - .5) * 10, w, y + (R0() - .5) * 6); g.stroke(); } });
  const tPot = cvT(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c9774c'); gr.addColorStop(1, '#a95b37'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { const v = R0(); g.fillStyle = v > .5 ? `rgba(240,190,150,${R0() * .18})` : `rgba(90,40,20,${R0() * .16})`; g.fillRect(R0() * w, R0() * h, 1 + R0() * 2, 1 + R0() * 2); } g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1); g.fillStyle = 'rgba(230,220,200,.25)'; g.fillRect(0, h - 14, w, 14); });
  tPot.wrapS = T.RepeatWrapping; tPot.repeat.x = 2;
  const tSoil = cvT(128, 128, (g, w, h) => { g.fillStyle = '#3a281b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 30 + R0() * 50 | 0; g.fillStyle = `rgb(${v + 20},${v + 8},${v})`; g.beginPath(); g.arc(R0() * w, R0() * h, .6 + R0() * 1.8, 0, 7); g.fill(); } for (let i = 0; i < 14; i++) { g.fillStyle = `rgb(${150 + R0() * 60 | 0},${140 + R0() * 50 | 0},${130 + R0() * 40 | 0})`; g.beginPath(); g.ellipse(R0() * w, R0() * h, 2 + R0() * 3, 1.5 + R0() * 2, R0() * 3, 0, 7); g.fill(); } });
  const mWood = new T.MeshStandardMaterial({ map: tWood, roughness: .7 }), mLeg = new T.MeshStandardMaterial({ color: 0x6f5236, roughness: .8 }), mPot = new T.MeshStandardMaterial({ map: tPot, roughness: .88 }), mPotIn = new T.MeshStandardMaterial({ color: 0x7e3f24, roughness: 1, side: T.BackSide }), mSoil = new T.MeshStandardMaterial({ map: tSoil, roughness: 1 }), mTray = new T.MeshStandardMaterial({ color: 0xb36541, roughness: .8 });
  /* 화분: 테두리 있는 테라코타(안쪽 벽·물받침·흙 표면) */
  const potProf = [[.105, 0], [.11, .005], [.14, .2], [.142, .205], [.158, .21], [.16, .245], [.152, .25]].map(([r, y]) => new T.Vector2(r, y));
  const potG = new T.LatheGeometry(potProf, 28), potIn = new T.CylinderGeometry(.145, .11, .23, 28, 1, true), soilG = new T.CircleGeometry(.145, 28), trayG = new T.CylinderGeometry(.14, .125, .025, 28);
  potIn.translate(0, .125, 0); soilG.rotateX(-Math.PI / 2);
  const pots = []; for (let i = 0; i < SLOTS; i++) { const g = new T.Group(); g.userData.slot = i; G.add(g);
    const tr = new T.Mesh(trayG, mTray); tr.position.y = .195; tr.receiveShadow = true; g.add(tr); const pb = new T.Group(); pb.position.y = .205; g.add(pb);
    const p = new T.Mesh(potG, mPot); p.castShadow = p.receiveShadow = true; pb.add(p); const pi = new T.Mesh(potIn, mPotIn); pb.add(pi); const so = new T.Mesh(soilG, mSoil); so.position.y = .215; so.receiveShadow = true; pb.add(so);
    const hit = new T.Mesh(new T.CylinderGeometry(.2, .2, 1, 8), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .6; hit.userData.slot = i; g.add(hit); pots.push({ g, hit, plant: null }); }
  /* 화분 테이블(인테리어 소품 'plantTable')에 화분 3개를 올림 — 테이블을 옮기면 같이, 치우면 화분도 안 보임(식물 기록은 남음)
     S.tbl: 처음(없음) → 기본 자리에 한 번 놓음, 1 놓여 있음, 0 사용자가 치움(다시 놓지 않음) */
  let table = null; const tables = () => { const a = window.__interior; return a ? a.added.filter(g => g.userData.cat === 'plantTable') : []; };
  const attach = () => { const a = window.__interior; if (!a) return; let L = tables();
    if (!guest && L.length > 1) { for (const g of L.slice(1)) a.remove(g); L = tables(); toast('화분 테이블은 하나만 놓을 수 있어요 (화분 3개)'); }
    if (!guest && !L.length && S.tbl === undefined) { CX = freeSpan(); a.add('plantTable', null, [CX, 0, Z, 0], true); if (window.__homeSave) window.__homeSave(); L = tables(); }
    const t = L[0] || null; if (!guest) { if (t && S.tbl !== 1) { S.tbl = 1; save(); } else if (!t && table && S.tbl === 1) { S.tbl = 0; save(); toast('화분 테이블을 치웠어요. 인테리어 목록에서 다시 놓을 수 있어요'); } }
    if (t !== table) { table = t; pots.forEach((p, i) => { (t || G).add(p.g); p.g.position.set(t ? (i - (SLOTS - 1) / 2) * PITCH : 0, 0, 0); p.g.visible = !!t; }); paintBtn(); } };
  pots.forEach(p => { p.g.visible = false; });
  { let n = 0; const w = setInterval(() => { if (window.__interior || ++n > 40) { clearInterval(w); attach(); setInterval(attach, 1000); } }, 250); }

  /* ───── 잎 그림(흑백 결 — 재질 색이 곱해져 건강 색이 그대로 먹음) ───── */
  const LT = {}, leafTex = (k) => LT[k] || (LT[k] = cvT(256, 512, (g, W, H) => { const r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(k.length * 977 + 7); g.clearRect(0, 0, W, H);
    const cx = W / 2, path = () => { g.beginPath(); if (k === 'blade') { g.moveTo(cx, H); g.bezierCurveTo(cx + W * .32, H * .8, cx + W * .3, H * .2, cx, 4); g.bezierCurveTo(cx - W * .3, H * .2, cx - W * .32, H * .8, cx, H); }
        else if (k === 'heart' || k === 'mon') { g.moveTo(cx, H * .97); g.bezierCurveTo(cx + W * .62, H * .78, cx + W * .56, H * .08, cx, H * .02); g.bezierCurveTo(cx - W * .56, H * .08, cx - W * .62, H * .78, cx, H * .97); }
        else if (k === 'narrow') { g.moveTo(cx, H); g.bezierCurveTo(cx + W * .2, H * .7, cx + W * .16, H * .2, cx, 2); g.bezierCurveTo(cx - W * .16, H * .2, cx - W * .2, H * .7, cx, H); }
        else if (k === 'round') { g.moveTo(cx, H * .95); for (let a = 0; a <= 40; a++) { const t = Math.PI * 1.5 + a / 40 * Math.PI * 2, rr = W * .46 * (1 + .05 * Math.sin(a * 2.2 * Math.PI / 4)); g.lineTo(cx + Math.cos(t) * rr, H * .5 + Math.sin(t) * rr * 1.02); } }
        else if (k === 'frill') { g.moveTo(cx, H); const n = 26; for (let a = 0; a <= n; a++) { const t = a / n, y = H * (1 - t), wv = Math.sin(t * Math.PI) * .5 + .05, e = (a % 2 ? 1 : .9); g.lineTo(cx + W * wv * e, y); } for (let a = n; a >= 0; a--) { const t = a / n, y = H * (1 - t), wv = Math.sin(t * Math.PI) * .5 + .05, e = (a % 2 ? .9 : 1); g.lineTo(cx - W * wv * e, y); } }
        else if (k === 'serr') { g.moveTo(cx, H); const n = 18; for (let a = 0; a <= n; a++) { const t = a / n, wv = Math.sin(Math.pow(t, .8) * Math.PI) * .44 * (a % 2 ? 1 : .9); g.lineTo(cx + W * wv, H * (1 - t)); } for (let a = n; a >= 0; a--) { const t = a / n, wv = Math.sin(Math.pow(t, .8) * Math.PI) * .44 * (a % 2 ? .9 : 1); g.lineTo(cx - W * wv, H * (1 - t)); } }
        else { g.moveTo(cx, H); g.bezierCurveTo(cx + W * .48, H * .78, cx + W * .44, H * .12, cx, 3); g.bezierCurveTo(cx - W * .44, H * .12, cx - W * .48, H * .78, cx, H); } g.closePath(); };
    path(); const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, '#d4d4d4'); gr.addColorStop(.5, '#f2f2f2'); gr.addColorStop(1, '#dcdcdc'); g.fillStyle = gr; g.fill();
    g.save(); path(); g.clip();
    /* 결: 가운데 잎맥·곁맥·가장자리 짙게 */
    if (k === 'blade') { for (let y = 10; y < H; y += 14 + r() * 10) { g.strokeStyle = `rgba(40,40,40,${.25 + r() * .2})`; g.lineWidth = 4 + r() * 5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x / 18 + y) * 5); g.stroke(); } g.strokeStyle = 'rgba(255,255,210,.7)'; g.lineWidth = 10; path(); g.stroke(); }
    else { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = k === 'narrow' ? 4 : 6; g.beginPath(); g.moveTo(cx, H); g.lineTo(cx, H * .04); g.stroke();
      const nv = k === 'mon' ? 7 : k === 'frill' ? 9 : k === 'narrow' ? 0 : 8; for (let i = 1; i <= nv; i++) { const y = H * (1 - i / (nv + 1.5)); for (const s of [-1, 1]) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx, y); g.quadraticCurveTo(cx + s * W * .2, y - H * .03, cx + s * W * .44, y - H * .1); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + s * 4, y + 4); g.quadraticCurveTo(cx + s * W * .2, y - H * .03 + 4, cx + s * W * .44, y - H * .1 + 4); g.stroke(); } }
      if (k === 'round') { g.strokeStyle = 'rgba(60,40,30,.35)'; g.lineWidth = 16; g.beginPath(); g.ellipse(cx, H * .5, W * .28, W * .29, 0, 0, 7); g.stroke(); }
      if (k === 'frill') for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${r() * .25})`; g.beginPath(); g.arc(r() * W, r() * H, 6 + r() * 14, 0, 7); g.fill(); } }
    const eg = g.createRadialGradient(cx, H * .5, W * .2, cx, H * .5, W * .75); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = eg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${r() * .05})`; g.fillRect(r() * W, r() * H, 2, 2); }
    g.restore();
    /* 몬스테라: 가장자리 갈라짐 + 구멍 */
    if (k === 'mon') { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i++) { const y = H * (.2 + i * .12); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * W * .6, y - 10); g.lineTo(cx + s * W * .17, y + 6); g.lineTo(cx + s * W * .6, y + 14); g.fill(); if (i > 0 && i < 5) { g.beginPath(); g.ellipse(cx + s * W * .12, y + 22, 7, 15, s * .5, 0, 7); g.fill(); } } } g.globalCompositeOperation = 'source-over'; }
  }));
  /* 휘어진 잎 판: 폭 w, 길이 l, 가로로 오목(cup), 끝으로 갈수록 아래로 휨(arch) */
  const LGc = new Map(), leafGeo = (w, l, cup = .25, arch = .2) => { const key = [w, l, cup, arch].join(); if (LGc.has(key)) return LGc.get(key); const g = new T.PlaneGeometry(w, l, 4, 10); g.translate(0, l / 2, 0); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = x / (w / 2), v = y / l; p.setZ(i, Math.pow(u, 2) * w * cup - v * v * l * arch); } g.computeVertexNormals(); LGc.set(key, g); return g; };
  const tube = (pts, r0, r1, mat) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = 14, g = new T.TubeGeometry(c, n, r0, 6, false); const p = g.attributes.position; for (let i = 0; i <= n; i++) { const t = i / n, s = (r1 + (r0 - r1) * (1 - t)) / r0, cp = c.getPointAt(t); for (let j = 0; j <= 6; j++) { const k = i * 7 + j; p.setXYZ(k, cp.x + (p.getX(k) - cp.x) * s, cp.y + (p.getY(k) - cp.y) * s, cp.z + (p.getZ(k) - cp.z) * s); } } g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.castShadow = true; m.userData.curve = c; return m; };
  const rr = (s => () => (s = (s * 16807) % 2147483647) / 2147483647);
  function build(k, seed) {
    const r = rr(seed * 7919 + 13), P = new T.Group(), leaves = [], extra = { fl: [], fr: [] };
    const tk = { monstera: 'mon', sansevieria: 'blade', rubber: 'oval', olive: 'narrow', tomato: 'serr', lettuce: 'frill', basil: 'oval', geranium: 'round', sunflower: 'serr' }[k];
    const mat = new T.MeshStandardMaterial({ map: tk ? leafTex(tk) : null, alphaTest: .45, side: T.DoubleSide, roughness: k === 'rubber' ? .35 : k === 'olive' ? .75 : .55, metalness: 0 });
    const stemM = new T.MeshStandardMaterial({ color: 0x55723a, roughness: .7 });
    /* 잎: 잎자루 끝 축(pv: 방향) → 기울기 축(t: 마르면 처짐) → 잎 판 */
    const leaf = (geo, parent, pos, yaw, tilt, sc = 1, roll = 0) => { const pv = new T.Group(); pv.position.set(...pos); pv.rotation.y = yaw; parent.add(pv); const t = new T.Group(); t.rotation.x = tilt; pv.add(t); const m = new T.Mesh(geo, mat); m.scale.setScalar(sc); m.rotation.y = roll; m.castShadow = true; m.receiveShadow = true; t.add(m); leaves.push({ t, a0: tilt }); return pv; };
    const base = new T.Color({ monstera: 0x2c6a2b, sansevieria: 0x3f6e3a, stuckyi: 0x38603b, rubber: 0x1d4824, olive: 0x8aa284, tomato: 0x4c8b36, lettuce: 0x9ccb5e, basil: 0x4aa034, geranium: 0x52833a, sunflower: 0x4d8c2f }[k]);
    const fwd = (a, tilt, len) => [Math.sin(a) * Math.sin(tilt) * len, Math.cos(tilt) * len, Math.cos(a) * Math.sin(tilt) * len];
    if (k === 'monstera') for (let i = 0; i < 8; i++) { const a = i * 2.39 + r() * .4, tl = .35 + r() * .45, L = .26 + r() * .18, e = fwd(a, tl, L), m = fwd(a, tl * .6, L * .5);
      P.add(tube([[0, 0, 0], [m[0], m[1], m[2]], [e[0], e[1], e[2]]], .007, .005, stemM)); leaf(leafGeo(.24, .3, .12, .18), P, e, a, .9 + r() * .4, .8 + r() * .5); }
    else if (k === 'sansevieria') for (let i = 0; i < 9; i++) { const a = i * 2.2 + r(); leaf(leafGeo(.075, .6, .55, .02), P, [Math.sin(a) * .03, 0, Math.cos(a) * .03], a, .04 + r() * .2, .65 + r() * .55, (r() - .5) * 1.2); }
    else if (k === 'stuckyi') { const sm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .5, map: cvT(64, 256, (g, w, h) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 9) { g.fillStyle = `rgba(60,60,60,${.2 + Math.random() * .2})`; g.fillRect(0, y, w, 3); } for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, 0, 2, h); } }) });
      for (let i = 0; i < 7; i++) { const h = .36 + r() * .26, g = new T.CylinderGeometry(.006, .017, h, 10, 4); g.translate(0, h / 2, 0); const pv = new T.Group(); pv.rotation.y = i * 1.1 + r(); pv.position.set((r() - .5) * .06, 0, (r() - .5) * .06); P.add(pv); const t = new T.Group(); t.rotation.x = .04 + r() * .18; pv.add(t); const m = new T.Mesh(g, sm); m.castShadow = true; t.add(m); leaves.push({ t, a0: t.rotation.x }); }
      mat.map = null; extra.tint = sm; }
    else if (k === 'rubber' || k === 'olive') { const h = k === 'rubber' ? .6 : .55, bark = new T.MeshStandardMaterial({ color: k === 'olive' ? 0x7a6650 : 0x5a6a3a, roughness: .9 });
      const tr = tube([[0, 0, 0], [.02, h * .4, .01], [-.01, h * .75, -.02], [.01, h, 0]], k === 'olive' ? .018 : .012, .006, bark); P.add(tr); const cv = tr.userData.curve;
      if (k === 'olive') for (let b = 0; b < 4; b++) { const a = b * 1.6 + r(), p0 = cv.getPointAt(.55 + b * .1), e = [p0.x + Math.sin(a) * .13, p0.y + .1 + r() * .06, p0.z + Math.cos(a) * .13]; P.add(tube([[p0.x, p0.y, p0.z], [(p0.x + e[0]) / 2, p0.y + .07, (p0.z + e[2]) / 2], e], .006, .003, bark));
        for (let j = 0; j < 20; j++) { const t = j / 20; leaf(leafGeo(.05, .095, .2, .1), P, [p0.x + (e[0] - p0.x) * t + (r() - .5) * .03, p0.y + (e[1] - p0.y) * t + (r() - .5) * .03, p0.z + (e[2] - p0.z) * t + (r() - .5) * .03], r() * 6.3, .5 + r() * .8, .9 + r() * .4); } }
      else for (let i = 0; i < 11; i++) { const t = .18 + i / 11 * .8, p0 = cv.getPointAt(Math.min(1, t)); leaf(leafGeo(.09, .17, .1, .1), P, [p0.x, p0.y, p0.z], i * 2.4 + r() * .3, .75 + r() * .45 - t * .3, 1 + (1 - t) * .35); }
      if (k === 'olive') for (let i = 0; i < 8; i++) { const f = new T.Mesh(new T.SphereGeometry(.011, 10, 8), new T.MeshStandardMaterial({ color: i % 3 ? 0x3b4a22 : 0x2a2033, roughness: .35 })); const p0 = cv.getPointAt(.6 + r() * .4); f.position.set(p0.x + (r() - .5) * .2, p0.y + r() * .12, p0.z + (r() - .5) * .2); f.scale.y = 1.35; P.add(f); extra.fr.push(f); } }
    else if (k === 'tomato') { const sk = new T.Mesh(new T.CylinderGeometry(.005, .006, .7, 6), new T.MeshStandardMaterial({ color: 0xa88a5c, roughness: .8 })); sk.position.set(.05, .35, -.03); P.add(sk);
      const v = tube([[0, 0, 0], [.03, .2, -.01], [.02, .42, -.03], [.05, .62, -.02]], .007, .004, stemM); P.add(v); const cv = v.userData.curve;
      for (let i = 0; i < 9; i++) { const p0 = cv.getPointAt(.1 + i / 9 * .85), a = i * 2.5 + r(); const br = new T.Group(); br.position.copy(p0); br.rotation.y = a; P.add(br); for (let j = 0; j < 3; j++) leaf(leafGeo(.05, .11, .2, .25), br, [0, 0, .02 + j * .035], (j - 1) * .7, 1.1 + r() * .3, .8 + r() * .3); }
      const tg = new T.SphereGeometry(.02, 14, 10), cal = new T.ConeGeometry(.012, .01, 5); for (let c = 0; c < 3; c++) { const p0 = cv.getPointAt(.35 + c * .2); for (let i = 0; i < 4; i++) { const f = new T.Mesh(tg, new T.MeshPhysicalMaterial({ color: i === 3 ? 0xe79a2a : 0xd2301c, roughness: .25, clearcoat: .6 })); f.position.set(p0.x + .05 + i * .018, p0.y - .03 - i * .025, p0.z + .03); const ca = new T.Mesh(cal, stemM); ca.position.y = .02; f.add(ca); P.add(f); extra.fr.push(f); } } }
    else if (k === 'lettuce') for (let i = 0; i < 16; i++) leaf(leafGeo(.13, .17, .35, .25), P, [0, .005, 0], i * 2.4, .25 + i / 16 * 1.0, .7 + (16 - i) / 16 * .6, (r() - .5) * .4);
    else if (k === 'basil') for (let s = 0; s < 5; s++) { const a = s * 1.3 + r(), h = .16 + r() * .08, st = tube([[0, 0, 0], [Math.sin(a) * .02, h * .5, Math.cos(a) * .02], [Math.sin(a) * .035, h, Math.cos(a) * .035]], .004, .003, stemM); P.add(st); const cv = st.userData.curve;
      for (let j = 0; j < 4; j++) { const p0 = cv.getPointAt(.3 + j * .23); for (const d of [0, Math.PI]) leaf(leafGeo(.045, .065, .45, .12), P, [p0.x, p0.y, p0.z], j * 1.57 + d, .9 - j * .1, 1.15 - j * .12); } leaf(leafGeo(.03, .04, .45, .05), P, [cv.getPointAt(1).x, cv.getPointAt(1).y, cv.getPointAt(1).z], r() * 6, .2, 1); }
    else if (k === 'geranium') { for (let i = 0; i < 11; i++) { const a = i * 2.3 + r(), tl = .6 + r() * .4, e = fwd(a, tl, .1 + r() * .07); P.add(tube([[0, 0, 0], [e[0] * .5, e[1] * .7, e[2] * .5], e], .004, .003, stemM)); leaf(leafGeo(.1, .1, .25, .05), P, e, a, 1.25 + r() * .2, .9 + r() * .4); }
      const tf = cvT(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.beginPath(); g.ellipse(32 + Math.cos(a) * 14, 32 + Math.sin(a) * 14, 13, 10, a, 0, 7); g.fill(); } g.fillStyle = '#ffd0d0'; g.beginPath(); g.arc(32, 32, 5, 0, 7); g.fill(); }), fm = new T.MeshStandardMaterial({ map: tf, color: 0xe2283c, alphaTest: .4, side: T.DoubleSide, roughness: .6 }), fg = new T.PlaneGeometry(.035, .035);
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + r(), h = .27 + r() * .08, e = [Math.sin(a) * .08, h, Math.cos(a) * .08]; P.add(tube([[0, .05, 0], [e[0] * .5, h * .6, e[2] * .5], e], .003, .0025, stemM)); const cl = new T.Group(); cl.position.set(...e); P.add(cl);
        for (let j = 0; j < 14; j++) { const f = new T.Mesh(fg, fm); const u = r() * 6.28, v = r() * 1.2; f.position.set(Math.sin(v) * Math.cos(u) * .035, Math.cos(v) * .03, Math.sin(v) * Math.sin(u) * .035); f.lookAt(f.position.clone().multiplyScalar(3)); cl.add(f); } extra.fl.push(cl); } }
    else if (k === 'sunflower') { const st = tube([[0, 0, 0], [.01, .35, .01], [-.01, .7, 0], [.02, 1, .03]], .013, .009, stemM); P.add(st); const cv = st.userData.curve;
      for (let i = 0; i < 9; i++) { const p0 = cv.getPointAt(.08 + i * .1); leaf(leafGeo(.16, .2, .15, .25), P, [p0.x, p0.y, p0.z], i * 2.6, .95 + r() * .3, .9 - i * .05); }
      const top = cv.getPointAt(1), hd = new T.Group(); hd.position.copy(top); hd.rotation.x = .45; P.add(hd);
      const tD = cvT(128, 128, (g, w) => { g.fillStyle = '#3a220e'; g.fillRect(0, 0, w, w); for (let i = 0; i < 400; i++) { const a = i * 2.39996, rr2 = Math.sqrt(i) * 3; g.fillStyle = i % 2 ? '#5a3618' : '#2a180a'; g.beginPath(); g.arc(64 + Math.cos(a) * rr2, 64 + Math.sin(a) * rr2, 2.2, 0, 7); g.fill(); } });
      const disc = new T.Mesh(new T.CylinderGeometry(.075, .07, .03, 28), [new T.MeshStandardMaterial({ color: 0x4d7a2a }), new T.MeshStandardMaterial({ map: tD, roughness: .9 }), new T.MeshStandardMaterial({ color: 0x4d7a2a })]); disc.rotation.x = Math.PI / 2; hd.add(disc);
      const tP = cvT(64, 192, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#e0a010'); gr.addColorStop(1, '#ffd23a'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, h); g.bezierCurveTo(w, h * .7, w * .9, h * .15, w / 2, 0); g.bezierCurveTo(w * .1, h * .15, 0, h * .7, w / 2, h); g.fill(); g.strokeStyle = 'rgba(160,90,0,.35)'; g.lineWidth = 2; for (let x = 18; x < w - 12; x += 9) { g.beginPath(); g.moveTo(w / 2, h); g.lineTo(x, 20); g.stroke(); } });
      const pm = new T.MeshStandardMaterial({ map: tP, alphaTest: .4, side: T.DoubleSide, roughness: .6 }), pg = leafGeo(.04, .1, .15, -.1); for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 18; i++) { const pt = new T.Mesh(pg, pm); const a = (i + ring * .5) / 18 * Math.PI * 2; pt.position.set(Math.cos(a) * .06, Math.sin(a) * .06, .016 - ring * .006); pt.rotation.z = a - Math.PI / 2; pt.rotation.x = -.15 - ring * .15; hd.add(pt); }
      const bud = new T.Mesh(new T.SphereGeometry(.04, 14, 10), new T.MeshStandardMaterial({ color: 0x4f7f2b, roughness: .7 })); bud.position.copy(top); bud.scale.set(1, .8, 1); P.add(bud); extra.fl.push(hd); extra.bud = bud; }
    P.position.y = .205 + .215; return { P, leaves, mat, base, extra, k };
  }
  const YEL = new T.Color(0xc8b24a), BRN = new T.Color(0x7d5a30), DED = new T.Color(0x5e4a33), cT = new T.Color();
  function paint(i) { const pt = pots[i], q = S.p[i]; if (pt.plant && (!q || pt.plant.k !== q.k || pt.plant.seed !== q.t0)) { pt.g.remove(pt.plant.P); pt.plant.P.traverse(m => { if (m.geometry && ![...LGc.values()].includes(m.geometry)) m.geometry.dispose(); }); pt.plant = null; }
    if (!q) return; if (!pt.plant) { pt.plant = build(q.k, q.t0 + i); pt.plant.seed = q.t0; pt.g.add(pt.plant.P); }
    const s = st(q), p = pt.plant, gr = grow(q), sc = (.35 + .95 * gr) * (s.dead ? .92 : 1) * ({ sunflower: .85, olive: 1.1, rubber: 1.1, stuckyi: 1.05 }[p.k] || 1.15); p.P.scale.setScalar(sc);
    /* 색: 건강 1 초록 → .6 노랑 섞임 → 0 갈색 */
    if (s.dead) cT.copy(DED); else if (s.h > .6) cT.copy(p.base).lerp(YEL, (1 - s.h) / .4 * .35); else cT.copy(p.base).lerp(YEL, .35 + (.6 - s.h) / .6 * .3).lerp(BRN, (.6 - s.h) / .6 * .8);
    p.mat.color.copy(cT); p.mat.roughness = (p.k === 'rubber' ? .35 : .55) + (1 - s.h) * .35; if (p.extra.tint) p.extra.tint.color.copy(cT);
    const droop = s.dead ? 1.15 : (1 - s.h) * .9; for (const L of p.leaves) L.t.rotation.x = L.a0 + droop * (Math.PI / 2 - L.a0 * .5) * .75;
    const bloom = s.s >= 4 && s.h > .5 && !s.dead; for (const f of p.extra.fl) f.visible = bloom; for (const f of p.extra.fr) f.visible = bloom; if (p.extra.bud) p.extra.bud.visible = !bloom && s.s >= 3 && !s.dead; }
  const paintAll = () => { for (let i = 0; i < SLOTS; i++) paint(i); if (window.__kickRender) window.__kickRender(); }; paintAll();

  /* ───── 화면: 베란다 단추·식물 카드 ───── */
  const css = document.createElement('style'); css.textContent = `
#vrBtn{position:absolute;left:calc(50% - 64px);transform:translateX(-100%);top:calc(12px + env(safe-area-inset-top,0px));z-index:6;border:1px solid var(--line,#ddd);background:var(--panel,#fff);backdrop-filter:blur(14px);border-radius:12px;padding:8px 13px;font:600 13px var(--body,system-ui);color:var(--ink,#222);cursor:pointer;box-shadow:0 8px 30px rgba(20,28,36,.12)}
#vrBtn i{font-style:normal;color:#c0392b;font-weight:800;margin-left:4px}
@media (max-width:760px){#vrBtn{left:auto;right:max(16px,env(safe-area-inset-right,0px));transform:none;top:calc(104px + env(safe-area-inset-top,0px));padding:7px 11px}}
#vrPanel{position:fixed;right:14px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:40;width:min(360px,calc(100vw - 28px));max-height:min(78vh,640px);overflow:auto;background:rgba(250,249,245,.97);color:#22262d;border-radius:18px;box-shadow:0 14px 50px rgba(0,0,0,.3);font:14px/1.5 "Noto Sans KR",system-ui,sans-serif;padding:14px 14px 12px}
#vrPanel h3{margin:0 0 2px;font-size:17px}#vrPanel .sub{color:#6b7078;font-size:12px;margin:0 0 10px}
.vrS{display:flex;gap:10px;align-items:center;padding:9px;border-radius:12px;background:#fff;margin:0 0 7px;border:2px solid transparent}.vrS.on{border-color:#3d8a4f}.vrS .em{font-size:26px;width:34px;text-align:center}.vrS .tx{flex:1;min-width:0}.vrS .tx b{display:block}.vrS small{color:#6b7078}
.vrS button,.vrGrid button,.vrRow button{border:0;border-radius:10px;padding:8px 11px;font:700 13px inherit;font-family:inherit;cursor:pointer;background:#2f7fd0;color:#fff;white-space:nowrap}.vrS button.g,.vrRow button.g{background:#e8e4dc;color:#3b352f}.vrS button.dz{background:#8a6b4a}
.vrBar{height:6px;border-radius:3px;background:#e3e0da;margin-top:4px;overflow:hidden}.vrBar i{display:block;height:100%;border-radius:3px}
.vrGrid{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:8px 0}.vrGrid button{background:#fff;color:#22262d;border:1px solid #ddd8cf;text-align:left;font-weight:500;padding:8px}.vrGrid button b{display:block;font-size:14px}.vrGrid button small{color:#7a7f86;font-size:11px;line-height:1.3;display:block}
.vrRow{display:flex;gap:8px;margin-top:8px}.vrRow button{flex:1}#vrToast{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:41;background:rgba(30,60,38,.9);color:#fff;border-radius:14px;padding:10px 16px;font:700 15px "Noto Sans KR",system-ui,sans-serif;pointer-events:none;transition:opacity .4s}`;
  document.head.append(css);
  const stage = document.getElementById('stage') || document.body, stop = e => e.stopPropagation(), guard = el => { for (const t of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'touchstart', 'wheel', 'click']) el.addEventListener(t, stop); return el; };
  const btn = document.createElement('button'); btn.id = 'vrBtn'; btn.type = 'button'; stage.appendChild(btn);
  const thirsty = () => S.p.filter(q => q && !st(q).dead && q.w < day()).length, paintBtn = () => { const n = guest ? 0 : thirsty(); btn.innerHTML = '🌱 베란다' + (n ? `<i>💧${n}</i>` : ''); btn.title = n ? '물이 필요한 식물 ' + n + '개' : '베란다 꾸미기'; };
  paintBtn();
  let panel = null, sel = -1, toastT = 0;
  const toast = t => { let el = document.getElementById('vrToast'); if (!el) { el = document.createElement('div'); el.id = 'vrToast'; document.body.append(el); } el.textContent = t; el.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => el.style.opacity = 0, 2200); };
  const status = q => { const s = st(q); if (s.dead) return ['죽었어요 🥀 — 7일 동안 물을 못 받았어요', '#7a5a32']; if (s.d === 0) return ['오늘 물을 먹었어요 · 싱싱해요', '#3d8a4f']; if (s.d === 1) return ['목이 말라요 — 오늘 물을 주세요', '#2f7fd0']; if (s.d === 2) return ['조금 말랐어요 (물 못 받은 지 2일)', '#b5932c']; if (s.d <= 4) return ['시들고 있어요 (' + s.d + '일째) — 빨리 물을 주세요', '#c77a22']; return ['많이 말랐어요 (' + s.d + '일째) — ' + (DIE - s.d) + '일 뒤면 죽어요!', '#b2452f']; };
  function open(i) { if (i != null) sel = i; if (!panel) { panel = guard(document.createElement('div')); panel.id = 'vrPanel'; document.body.append(panel); } render(); }
  function close() { if (panel) panel.remove(); panel = null; sel = -1; }
  function render() { if (!panel) return; const today = day();
    let h = `<h3>🌱 ${guest ? '이웃의 베란다' : '우리 집 베란다'}</h3>${table ? '' : '<p class="sub" style="color:#b2452f">화분 테이블을 치워서 화분이 안 보여요. [전체 보기 → 인테리어]에서 \'화분 테이블\'을 다시 놓으면 돌아와요.</p>'}<p class="sub">${guest ? '집주인이 키우는 식물이에요.' : '하루에 한 번 물을 주면 자라요. 물을 안 주면 조금씩 마르고, 7일 동안 안 주면 죽어요.'}</p>`;
    S.p.forEach((q, i) => { const P = q && PLANTS.find(p => p.k === q.k);
      if (!q) { h += `<div class="vrS${sel === i ? ' on' : ''}" data-i="${i}"><div class="em">🪹</div><div class="tx"><b>${i + 1}번 화분 · 비어 있어요</b><small>${guest ? '' : '식물을 골라 심어 보세요'}</small></div>${guest ? '' : `<button data-plant="${i}">심기</button>`}</div>`; return; }
      const s = st(q), [t, c] = status(q), g = Math.min(FULL(q.k), q.g), FL = FULL(q.k);
      h += `<div class="vrS${sel === i ? ' on' : ''}" data-i="${i}"><div class="em">${s.dead ? '🥀' : P.e}</div><div class="tx"><b>${P.n} · ${s.dead ? '죽음' : STN[s.s]}</b><small style="color:${c}">${t}</small>
        <div class="vrBar" title="자람 ${g}/${FL}일"><i style="width:${g / FL * 100}%;background:#6aa84f"></i></div><div class="vrBar" title="물기"><i style="width:${s.h * 100}%;background:${c}"></i></div><small>물 준 날 ${q.g}일 / 다 자라려면 ${FL}일${q.g >= FL ? ' · 다 자랐어요' : ' · ' + (FL - q.g) + '일 더'} · 심은 지 ${today - q.t0 + 1}일째</small></div>
        ${guest ? '' : s.dead ? `<button class="dz" data-clear="${i}">치우기</button>` : q.w === today ? `<button class="g" disabled>💧 오늘 줌</button>` : `<button data-water="${i}">💧 물 주기</button>`}</div>`; });
    if (!guest && S.pick != null) { h += `<p style="margin:10px 0 0"><b>${S.pick + 1}번 화분에 무엇을 심을까요?</b></p><div class="vrGrid">` + PLANTS.map(p => `<button data-k="${p.k}"><b>${p.e} ${p.n}</b><small>${p.d} · 다 자라는 데 ${p.f}일</small></button>`).join('') + '</div>'; }
    h += `<div class="vrRow"><button class="g" data-go>베란다 앞으로 가기</button><button class="g" data-x>닫기</button></div>`;
    panel.innerHTML = h;
    panel.querySelectorAll('[data-plant]').forEach(b => b.onclick = () => { S.pick = +b.dataset.plant; render(); panel.scrollTop = 1e5; });
    panel.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const i = S.pick; delete S.pick; S.p[i] = { k: b.dataset.k, t0: day(), w: day(), g: 0 }; save(); paint(i); sel = i; render(); paintBtn(); toast(jo(PLANTS.find(p => p.k === b.dataset.k).n, '을', '를') + ' 심었어요! 내일부터 매일 물을 주세요'); });
    panel.querySelectorAll('[data-water]').forEach(b => b.onclick = () => water(+b.dataset.water));
    panel.querySelectorAll('[data-clear]').forEach(b => b.onclick = () => { if (!confirm('죽은 식물을 치울까요? 빈 화분에 새로 심을 수 있어요.')) return; S.p[+b.dataset.clear] = null; save(); paint(+b.dataset.clear); render(); paintBtn(); });
    panel.querySelectorAll('.vrS').forEach(r => r.addEventListener('mouseenter', () => { sel = +r.dataset.i; }));
    panel.querySelector('[data-go]').onclick = () => goFront(); panel.querySelector('[data-x]').onclick = close; }
  function water(i) { const q = S.p[i]; if (!q || st(q).dead || q.w === day()) return; const was = st(q).d; q.w = day(); q.g++; save(); paint(i); render(); paintBtn(); splash(i);
    const P = PLANTS.find(p => p.k === q.k), s = stageOf(q.g, q.k); toast(was >= 2 ? `💧 ${jo(P.n, '이', '가')} 다시 살아나요!` : s !== stageOf(q.g - 1, q.k) ? `🎉 ${jo(P.n, '이', '가')} '${STN[s]}' 단계가 됐어요!` : `💧 ${P.n}에 물을 줬어요`); }
  /* 물 주기 효과: 물방울 몇 개가 떨어짐 */
  const drops = []; const dropM = new T.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: .8 }), dropG = new T.SphereGeometry(.012, 6, 5);
  function splash(i) { for (let k = 0; k < 14; k++) { const m = new T.Mesh(dropG, dropM); const wp = pots[i].g.getWorldPosition(new T.Vector3()); m.position.set(wp.x + (Math.random() - .5) * .16, wp.y + .9 + Math.random() * .3, wp.z + (Math.random() - .5) * .16); m.userData.v = 0; m.userData.y0 = wp.y + .42; G.add(m); drops.push(m); } if (!splash.on) { splash.on = 1; requestAnimationFrame(fall); } }
  let lt = 0; function fall(t) { const dt = lt ? Math.min(.05, (t - lt) / 1000) : .016; lt = t; for (let k = drops.length - 1; k >= 0; k--) { const m = drops[k]; m.userData.v += 9.8 * dt; m.position.y -= m.userData.v * dt; if (m.position.y < m.userData.y0) { G.remove(m); drops.splice(k, 1); } } if (window.__kickRender) window.__kickRender(); if (drops.length) requestAnimationFrame(fall); else { splash.on = 0; lt = 0; } }
  function goFront() { if (!o.goTo || !table) { if (!table) toast('화분 테이블이 없어요. 인테리어 목록에서 놓아 주세요'); return; } const c = table.getWorldPosition(new T.Vector3()), n = new T.Vector3(0, 0, 1).applyQuaternion(table.getWorldQuaternion(new T.Quaternion())), RC = o.roomC || [CX, Z - 2];
    const a = [c.x + n.x * 1.5, c.z + n.z * 1.5], b = [c.x - n.x * 1.5, c.z - n.z * 1.5], p = Math.hypot(a[0] - RC[0], a[1] - RC[1]) < Math.hypot(b[0] - RC[0], b[1] - RC[1]) ? a : b; o.goTo(p[0], p[1], Math.atan2(-(c.x - p[0]), -(c.z - p[1]))); }
  btn.onclick = () => panel ? close() : open();

  /* 3D에서 화분 누르기(끌지 않고 짧게 누른 경우만) */
  const ray = new T.Raycaster(), nd = new T.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; });
  canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || performance.now() - down[2] > 500) return; const r = canvas.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(nd, camera); ray.far = 6;
    const h = ray.intersectObjects(pots.map(p => p.hit), false)[0]; if (h) { const i = h.object.userData.slot; if (!guest && S.p[i] && !st(S.p[i]).dead && S.p[i].w !== day() && panel && sel === i) water(i); else open(i); } });
  /* 날짜가 바뀌면(자정 넘김) 다시 그림 */
  let lastDay = day(); setInterval(() => { if (day() !== lastDay) { lastDay = day(); for (const q of S.p) if (q && !q.dead && day() - q.w >= DIE) q.dead = 1; save(); paintAll(); paintBtn(); render(); } }, 60000);
  /* 다른 기기에서 받은 내용(homesync)이 나중에 들어오면 다시 읽기 */
  addEventListener('storage', e => { if (e.key === KEY) { S = load(); paintAll(); paintBtn(); render(); } });
  window.__veranda = { get S() { return S; }, open, water, paintAll, pots, day, st, setDay: (i, d) => { const q = S.p[i]; if (q) { q.w -= d; q.t0 -= d; save(); paintAll(); paintBtn(); render(); } } };
}
