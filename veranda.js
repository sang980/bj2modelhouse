/* 12-19 사용자 '48번 베란다 꾸미기': 거실 창가(56T는 테라스) 화분 3개에 식물 10종 중 골라 심기
   하루에 한 번 물 주기 → 물 준 날만큼 자람(새싹 → 어린 식물 → 자라는 중 → 다 자람 → 꽃·열매)
   12-20 사용자: 물을 안 준 날마다 '물 준 날'이 하루씩 줄고(식물도 작아짐), 0이 되면 시들시들 — 그 기간은 다 자라는 기간의 1/3(상추 2일 ~ 스투키 20일) 지나면 죽음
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
const FULL = k => (PLANTS.find(p => p.k === k) || { f: 14 }).f, WILT = k => Math.max(2, Math.round(FULL(k) / 3));
const stageOf = (g, k) => { const f = g / FULL(k); return f < .1 ? 0 : f < .35 ? 1 : f < .7 ? 2 : f < 1 ? 3 : 4; }, STN = ['새싹', '어린 식물', '자라는 중', '다 자람', '꽃·열매'];

export function initVeranda(o) {
  const { THREE: T, scene, camera, canvas, WX, WZ, type } = o, guest = !!o.guest, KEY = 'mh:veranda:' + (o.home || 'demo-' + type), sp = SPOT[type]; if (!sp) return;
  const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && Array.isArray(d.p)) { if (d.p.length > SLOTS) { const k = d.p.filter(Boolean).slice(0, SLOTS); d.p = k; } while (d.p.length < SLOTS) d.p.push(null); return d; } } catch (e) { } return { v: 1, p: Array(SLOTS).fill(null) }; };
  let S = load(); const save = () => { if (guest) return; S.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  /* 식물 상태: 마른 날수 d(마지막 물 준 날부터), 건강 h(1 → 0), 죽음 */
  /* d 물 안 준 날, L 빠진 날(어제 줬으면 0), ge 지금 '물 준 날'(빠진 날만큼 줄어듦), z 0이 된 뒤 지난 날, W 시들어 버티는 날 */
  const st = q => { if (!q) return null; const d = Math.max(0, day() - q.w), L = Math.max(0, d - 1), ge = Math.max(0, Math.min(FULL(q.k), q.g) - L), z = Math.max(0, L - Math.min(FULL(q.k), q.g)), W = WILT(q.k), dead = !!q.dead || (ge === 0 && z >= W), h = dead ? 0 : d <= 1 ? 1 : ge > 0 ? .85 : Math.max(.05, .6 * (1 - z / W)); return { d, L, ge, z, W, dead, h, s: stageOf(ge, q.k) }; };
  const grow = q => Math.min(1, st(q).ge / FULL(q.k));
  /* 죽은 것은 굳혀 둠(나중에 물 줘도 살아나지 않음) */
  let ch = false; for (const q of S.p) if (q && !q.dead && st(q).dead) { q.dead = 1; ch = true; } if (ch) save();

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
  /* 12-20 사용자: 화분·흙 PBR — 색(map)·높이→노멀(normalMap)·거칠기(roughnessMap)를 그림으로 만들어 씀. 휴대폰은 그림 크기 절반 */
  const LITE = matchMedia('(pointer: coarse)').matches, TS = LITE ? 512 : 1024;
  const cnv2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const asTex = (c, srgb, rx = 1, ry = 1) => { const t = new T.CanvasTexture(c); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
  /* 높이 그림(밝을수록 높음) → 노멀 그림 */
  const toNormal = (hc, k = 2) => { const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, o = cnv2(w, h), og = o.getContext('2d'), out = og.createImageData(w, h), d = out.data, H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), n = (y * w + x) * 4; d[n] = (-dx / l * .5 + .5) * 255; d[n + 1] = (dy / l * .5 + .5) * 255; d[n + 2] = (1 / l * .5 + .5) * 255; d[n + 3] = 255; }
    og.putImageData(out, 0, 0); return o; };
  const blob = (g, x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  /* 12-20 사용자: 화분은 심플하고 고상한 흙(토분) — 얼룩·소금기 없이 고른 매트 표면, 고운 흙 입자(색·노멀)만, 아래로 아주 살짝 짙게 */
  const terra = (W, Hh, dark) => { const c = cnv2(W, Hh), g = c.getContext('2d'), hc = cnv2(W, Hh), hg = hc.getContext('2d'), rc = cnv2(W, Hh), rg = rc.getContext('2d'), R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(dark ? 77 : 31);
    const base = dark ? [150, 104, 62] : [192, 138, 84]; /* 황토색 단색 */ g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, W, Hh); hg.fillStyle = '#808080'; hg.fillRect(0, 0, W, Hh); rg.fillStyle = 'rgb(232,232,232)'; rg.fillRect(0, 0, W, Hh);
    for (let n = 0; n < W * Hh / 14; n++) { const x = R() * W, y = R() * Hh, v = R(); g.fillStyle = v > .5 ? `rgba(220,172,120,${R() * .12})` : `rgba(130,88,48,${R() * .1})`; g.fillRect(x, y, 1, 1); hg.fillStyle = `rgba(${v > .5 ? '255,255,255' : '0,0,0'},${.08 + R() * .16})`; hg.fillRect(x, y, 1 + (R() > .8), 1); }
    return { map: asTex(c, true, 2, 1), normalMap: asTex(toNormal(hc, 1.6), false, 2, 1), roughnessMap: asTex(rc, false, 2, 1) }; };
  /* 흙: 덩어리·나무껍질 조각·펄라이트(흰 알갱이)·작은 돌 */
  const soilTex = (() => { const W = TS / 2, c = cnv2(W, W), g = c.getContext('2d'), hc = cnv2(W, W), hg = hc.getContext('2d'), R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(911);
    g.fillStyle = 'rgb(62,42,28)'; g.fillRect(0, 0, W, W); hg.fillStyle = '#707070'; hg.fillRect(0, 0, W, W);
    for (let n = 0; n < W * W / 90; n++) { const x = R() * W, y = R() * W, r = .8 + R() * 2.6, v = R(); g.fillStyle = `rgb(${40 + v * 45 | 0},${27 + v * 30 | 0},${18 + v * 20 | 0})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); hg.fillStyle = `rgba(255,255,255,${.2 + v * .5})`; hg.beginPath(); hg.arc(x, y, r, 0, 7); hg.fill(); }
    for (let n = 0; n < 40; n++) { const x = R() * W, y = R() * W, a = R() * 3.14, l = 6 + R() * 12, w2 = 2 + R() * 3; for (const G2 of [g, hg]) { G2.save(); G2.translate(x, y); G2.rotate(a); G2.fillStyle = G2 === g ? `rgb(${95 + R() * 40 | 0},${58 + R() * 20 | 0},${34 + R() * 12 | 0})` : 'rgba(255,255,255,.8)'; G2.fillRect(-l / 2, -w2 / 2, l, w2); G2.restore(); } }
    for (let n = 0; n < 70; n++) { const x = R() * W, y = R() * W, r = 1.2 + R() * 2.2; g.fillStyle = `rgb(${225 + R() * 25 | 0},${222 + R() * 25 | 0},${210 + R() * 25 | 0})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); hg.fillStyle = '#fff'; hg.beginPath(); hg.arc(x, y, r, 0, 7); hg.fill(); }
    return { map: asTex(c, true), normalMap: asTex(toNormal(hc, 4), false) }; })();
  const PT = terra(TS, TS / 2, false), PI = terra(TS / 2, TS / 4, true);
  const PM = LITE ? T.MeshStandardMaterial : T.MeshPhysicalMaterial;
  const mPot = new T.MeshStandardMaterial({ ...PT, roughness: 1, normalScale: new T.Vector2(.5, .5) }), mPotIn = new T.MeshStandardMaterial({ ...PI, roughness: 1, side: T.BackSide, color: 0xb0a8a0 }), mTray = new T.MeshStandardMaterial({ ...terra(TS / 2, TS / 8, false), roughness: 1, color: 0xeee6dc });
  const mSoil0 = { ...soilTex, roughness: .95, normalScale: new T.Vector2(1.2, 1.2) }, mStone = new T.MeshStandardMaterial({ color: 0x8d8a84, roughness: .8 });
  /* 화분: 굽(바닥 받침 테)·몸통·말린 테두리를 가진 선반 모양을 돌려 만듦 */
  const potProf = [[0, .006], [.096, .006], [.1, .002], [.106, 0], [.112, .004], [.114, .014], [.139, .194], [.142, .2], [.156, .202], [.162, .209], [.165, .23], [.163, .244], [.157, .25], [.149, .249], [.146, .242]].map(([r, y]) => new T.Vector2(r, y));
  const potG = new T.LatheGeometry(potProf, LITE ? 40 : 72), potIn = new T.CylinderGeometry(.146, .111, .236, LITE ? 40 : 72, 1, true);
  const trayG = new T.LatheGeometry([[0, 0], [.122, 0], [.128, .003], [.143, .021], [.148, .027], [.145, .03], [.139, .028], [.128, .009], [0, .009]].map(([r, y]) => new T.Vector2(r, y)), LITE ? 40 : 72);
  /* 12-20 루프 21(화분 식물): 흙 표면 — 매끈한 둔덕(고리 5개) → 고리 14개에 울퉁불퉁한 흙덩이 높낮이(가운데 살짝 볼록·벽 쪽은 화분 벽 따라 살짝 올라붙음), 그늘 쪽 법선 다시 계산 */
  const soilG = new T.LatheGeometry(Array.from({ length: LITE ? 8 : 15 }, (_, q, A) => { const t = q / ((LITE ? 8 : 15) - 1), rr = .146 * t; return new T.Vector2(rr, .014 * (1 - t * t) + (t > .9 ? (t - .9) * .05 : 0)); }).reverse(), LITE ? 40 : 72);
  { const P2 = soilG.attributes.position, U = soilG.attributes.uv; for (let k = 0; k < P2.count; k++) { const x = P2.getX(k), z = P2.getZ(k), rr = Math.hypot(x, z); U.setXY(k, x / .3 + .5, z / .3 + .5); if (rr > .005 && rr < .14) P2.setY(k, P2.getY(k) + (Math.sin(x * 210 + 1.3) * Math.sin(z * 190 + .7) * .0024 + Math.sin(x * 470 + z * 380) * .0011) * Math.min(1, (.14 - rr) / .02)); } soilG.computeVertexNormals(); }
  const pebG = new T.IcosahedronGeometry(.0065, 1); { const P2 = pebG.attributes.position; for (let k = 0; k < P2.count; k++) { const f = .75 + ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1 * .4; P2.setXYZ(k, P2.getX(k) * f, P2.getY(k) * f * .6, P2.getZ(k) * f); } pebG.computeVertexNormals(); }
  potIn.translate(0, .126, 0);
  /* 돌림 모양 UV를 실제 길이 비율로(점 개수대로 나누면 긴 몸통이 그림의 얇은 띠만 써서 세로 줄무늬가 생기던 것) */
  const lenUV = (geo, prof) => { const L = [0]; for (let k = 1; k < prof.length; k++) L.push(L[k - 1] + prof[k].distanceTo(prof[k - 1])); const tot = L[L.length - 1], U = geo.attributes.uv, n = prof.length; for (let q = 0; q < U.count; q++) { const j = q % n; U.setY(q, L[j] / tot); } U.needsUpdate = true; };
  lenUV(potG, potProf);
  const pots = []; for (let i = 0; i < SLOTS; i++) { const g = new T.Group(); g.userData.slot = i; G.add(g);
    const tr = new T.Mesh(trayG, mTray); tr.position.y = .186; tr.receiveShadow = tr.castShadow = true; g.add(tr); /* 12-20 루프 35(화분 식물): 물 준 날 받침에 고인 물 — 화분 굽 둘레에 얇은 물 고리(맑게 반사), 다음 날 반쯤, 그다음 날 마름 */ { const wm = new PM(Object.assign({ color: 0x6e6252, roughness: .04, metalness: 0, transparent: true, opacity: 0, depthWrite: false }, LITE ? {} : { clearcoat: 1, clearcoatRoughness: .03 })), w = new T.Mesh(new T.RingGeometry(.112, .137, LITE ? 32 : 64), wm); w.rotation.x = -Math.PI / 2; w.position.y = .2005; w.renderOrder = 2; w.visible = false; g.add(w); g.userData.wat = w; } const pb = new T.Group(); pb.position.y = .195; g.add(pb);
    const p = new T.Mesh(potG, mPot); p.castShadow = p.receiveShadow = true; pb.add(p); const pi = new T.Mesh(potIn, mPotIn); pb.add(pi); const sm = new PM({ ...mSoil0 }), so = new T.Mesh(soilG, sm); so.position.y = .205; so.receiveShadow = true; pb.add(so);
    { const pr = (s0 => () => (s0 = (s0 * 16807) % 2147483647) / 2147483647)(i * 131 + 5), pe = new T.InstancedMesh(pebG, mStone, 16), M4 = new T.Matrix4(), Q4 = new T.Quaternion(), E4 = new T.Euler(); for (let k = 0; k < 16; k++) { const a = pr() * 6.283, rr2 = .03 + pr() * .1, sc2 = .6 + pr() * .9; E4.set(pr() * 3, pr() * 3, pr() * 3); M4.compose(new T.Vector3(Math.cos(a) * rr2, .205 + .014 - rr2 * .07, Math.sin(a) * rr2), Q4.setFromEuler(E4), new T.Vector3(sc2, sc2, sc2)); pe.setMatrixAt(k, M4); } pe.castShadow = pe.receiveShadow = true; pb.add(pe); }
    const hit = new T.Mesh(new T.CylinderGeometry(.2, .2, 1, 8), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .6; hit.userData.slot = i; g.add(hit); pots.push({ g, hit, plant: null, sm }); }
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
  const LQ = LITE ? 1 : 2, LT = {}, leafTex = (k) => LT[k] || (LT[k] = cvT(256 * LQ, 512 * LQ, (g, W, H) => { g.scale(LQ, LQ); W /= LQ; H /= LQ; const r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(k.length * 977 + 7); g.clearRect(0, 0, W, H);
    const cx = W / 2, path = () => { g.beginPath(); if (k === 'blade') { g.moveTo(cx, H); g.bezierCurveTo(cx + W * .32, H * .8, cx + W * .3, H * .2, cx, 4); g.bezierCurveTo(cx - W * .3, H * .2, cx - W * .32, H * .8, cx, H); }
        else if (k === 'heart' || k === 'mon') { g.moveTo(cx, H * .97); g.bezierCurveTo(cx + W * .62, H * .78, cx + W * .56, H * .08, cx, H * .02); g.bezierCurveTo(cx - W * .56, H * .08, cx - W * .62, H * .78, cx, H * .97); }
        else if (k === 'narrow') { g.moveTo(cx, H); g.bezierCurveTo(cx + W * .2, H * .7, cx + W * .16, H * .2, cx, 2); g.bezierCurveTo(cx - W * .16, H * .2, cx - W * .2, H * .7, cx, H); }
        else if (k === 'round') { /* 12-20 루프 23: 제라늄 잎 — 얕은 갈래 7개 + 잔 톱니, 잎자루 쪽 오목 */ g.moveTo(cx, H * .8); for (let a = 1; a < 120; a++) { const u = a / 120, t = Math.PI * .5 + u * Math.PI * 2, rr = W * .44 * (1 + .075 * Math.cos(u * Math.PI * 14) + .014 * Math.sin(u * Math.PI * 84)) * (1 - .28 * Math.exp(-Math.pow(Math.min(u, 1 - u) * 9, 2))); g.lineTo(cx + Math.cos(t) * rr, H * .5 + Math.sin(t) * rr * 1.02); } }
        else if (k === 'frill') { g.moveTo(cx, H); const n = 26; for (let a = 0; a <= n; a++) { const t = a / n, y = H * (1 - t), wv = Math.sin(t * Math.PI) * .5 + .05, e = (a % 2 ? 1 : .9); g.lineTo(cx + W * wv * e, y); } for (let a = n; a >= 0; a--) { const t = a / n, y = H * (1 - t), wv = Math.sin(t * Math.PI) * .5 + .05, e = (a % 2 ? .9 : 1); g.lineTo(cx - W * wv * e, y); } }
        else if (k === 'serr') { g.moveTo(cx, H); const n = 18; for (let a = 0; a <= n; a++) { const t = a / n, wv = Math.sin(Math.pow(t, .8) * Math.PI) * .44 * (a % 2 ? 1 : .9); g.lineTo(cx + W * wv, H * (1 - t)); } for (let a = n; a >= 0; a--) { const t = a / n, wv = Math.sin(Math.pow(t, .8) * Math.PI) * .44 * (a % 2 ? .9 : 1); g.lineTo(cx - W * wv, H * (1 - t)); } }
        else { g.moveTo(cx, H); g.bezierCurveTo(cx + W * .48, H * .78, cx + W * .44, H * .12, cx, 3); g.bezierCurveTo(cx - W * .44, H * .12, cx - W * .48, H * .78, cx, H); } g.closePath(); };
    path(); const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, '#d4d4d4'); gr.addColorStop(.5, '#f2f2f2'); gr.addColorStop(1, '#dcdcdc'); g.fillStyle = gr; g.fill();
    g.save(); path(); g.clip();
    /* 결: 가운데 잎맥·곁맥·가장자리 짙게 */
    if (k === 'blade') { for (let y = 10; y < H; y += 14 + r() * 10) { g.strokeStyle = `rgba(40,40,40,${.25 + r() * .2})`; g.lineWidth = 4 + r() * 5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x / 18 + y) * 5); g.stroke(); } g.strokeStyle = 'rgba(255,255,210,.7)'; g.lineWidth = 10; path(); g.stroke(); }
    else { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = k === 'narrow' ? 4 : 6; g.beginPath(); g.moveTo(cx, H); g.lineTo(cx, H * .04); g.stroke();
      const nv = k === 'mon' ? 7 : k === 'frill' ? 9 : k === 'narrow' || k === 'round' ? 0 : 8; for (let i = 1; i <= nv; i++) { const y = H * (1 - i / (nv + 1.5)); for (const s of [-1, 1]) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx, y); g.quadraticCurveTo(cx + s * W * .2, y - H * .03, cx + s * W * .44, y - H * .1); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + s * 4, y + 4); g.quadraticCurveTo(cx + s * W * .2, y - H * .03 + 4, cx + s * W * .44, y - H * .1 + 4); g.stroke(); } }
      if (k === 'round') { /* 손바닥 모양 잎맥 9줄(잎자루 붙은 곳에서 퍼짐) + 번진 말굽 무늬(아래쪽 끊김) */ const vy = H * .62; for (let i = 0; i < 9; i++) { const t = Math.PI * .5 + Math.PI * .08 + (i + .5) / 9 * Math.PI * 2 * .92, ex = cx + Math.cos(t) * W * .42, ey = H * .5 + Math.sin(t) * W * .43; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, vy); g.quadraticCurveTo((cx + ex) / 2 + Math.sin(t) * 8, (vy + ey) / 2 - Math.cos(t) * 8, ex, ey); g.stroke(); }
        g.save(); g.filter = 'blur(5px)'; g.strokeStyle = 'rgba(70,40,30,.42)'; g.lineWidth = 20; g.beginPath(); g.ellipse(cx, H * .52, W * .27, W * .28, 0, Math.PI * .5 + .7, Math.PI * 2.5 - .7); g.stroke(); g.restore(); }
      if (k === 'frill') for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${r() * .25})`; g.beginPath(); g.arc(r() * W, r() * H, 6 + r() * 14, 0, 7); g.fill(); } }
    /* 12-20 사용자: 잎 퀄리티 — 잎맥 사이 가는 그물맥(3차 맥)·잎 살 얼룩·가운데 맥 굵기 변화 */
    if (k !== 'blade') { for (let i = 0; i < 260; i++) { const x = cx + (r() - .5) * W * .9, y = r() * H, a = r() * 6.28, l = 4 + r() * 10; g.strokeStyle = `rgba(255,255,255,${.06 + r() * .1})`; g.lineWidth = .5 + r() * .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.lineTo(x + Math.cos(a + 1.2) * l * 1.6, y + Math.sin(a + 1.2) * l * 1.6); g.stroke(); }
      for (let i = 0; i < 90; i++) { const x = cx + (r() - .5) * W * .8, y = r() * H, rd = 6 + r() * 18; const gr2 = g.createRadialGradient(x, y, 0, x, y, rd), lt = r() > .5 ? '255,255,255' : '40,40,40'; gr2.addColorStop(0, `rgba(${lt},${.04 + r() * .05})`); gr2.addColorStop(1, `rgba(${lt},0)`); g.fillStyle = gr2; g.fillRect(x - rd, y - rd, rd * 2, rd * 2); }
      const mg = g.createLinearGradient(0, H, 0, 0); mg.addColorStop(0, 'rgba(255,255,235,.55)'); mg.addColorStop(1, 'rgba(255,255,235,0)'); g.strokeStyle = mg; g.lineWidth = k === 'narrow' ? 3 : 9; g.beginPath(); g.moveTo(cx, H); g.lineTo(cx, H * .1); g.stroke(); }
    const eg = g.createRadialGradient(cx, H * .5, W * .2, cx, H * .5, W * .75); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = eg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${r() * .05})`; g.fillRect(r() * W, r() * H, 2, 2); }
    g.restore();
    /* 몬스테라: 가장자리 갈라짐 + 구멍 */
    if (k === 'mon') { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i++) { const y = H * (.2 + i * .12); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * W * .6, y - 10); g.lineTo(cx + s * W * .17, y + 6); g.lineTo(cx + s * W * .6, y + 14); g.fill(); if (i > 0 && i < 5) { g.beginPath(); g.ellipse(cx + s * W * .12, y + 22, 7, 15, s * .5, 0, 7); g.fill(); } } } g.globalCompositeOperation = 'source-over'; }
  }));
  const LN = {}, leafNrm = k => LN[k] || (LN[k] = (() => { const t = asTex(toNormal(leafTex(k).image, 1.6), false); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1); return t; })());
  /* 휘어진 잎 판: 폭 w, 길이 l, 가로로 오목(cup), 끝으로 갈수록 아래로 휨(arch) */
  const LGc = new Map(), leafGeo = (w, l, cup = .25, arch = .2) => { const key = [w, l, cup, arch].join(); if (LGc.has(key)) return LGc.get(key); const g = new T.PlaneGeometry(w, l, LITE ? 4 : 8, LITE ? 10 : 18); g.translate(0, l / 2, 0); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), u = x / (w / 2), v = y / l; p.setZ(i, Math.pow(u, 2) * w * cup + Math.abs(u) * w * .07 * Math.sin(v * Math.PI) - v * v * l * arch + Math.sin(v * 19 + w * 97) * w * .025 * u * u * Math.sin(v * Math.PI)); } g.computeVertexNormals(); LGc.set(key, g); return g; };
  const tube = (pts, r0, r1, mat) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = 14, g = new T.TubeGeometry(c, n, r0, 6, false); const p = g.attributes.position; for (let i = 0; i <= n; i++) { const t = i / n, s = (r1 + (r0 - r1) * (1 - t)) / r0, cp = c.getPointAt(t); for (let j = 0; j <= 6; j++) { const k = i * 7 + j; p.setXYZ(k, cp.x + (p.getX(k) - cp.x) * s, cp.y + (p.getY(k) - cp.y) * s, cp.z + (p.getZ(k) - cp.z) * s); } } g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.castShadow = true; m.userData.curve = c; return m; };
  const rr = (s => () => (s = (s * 16807) % 2147483647) / 2147483647);
  function build(k, seed) {
    const r = rr(seed * 7919 + 13), P = new T.Group(), leaves = [], extra = { fl: [], fr: [] };
    const tk = { monstera: 'mon', sansevieria: 'blade', rubber: 'oval', olive: 'narrow', tomato: 'serr', lettuce: 'frill', basil: 'oval', geranium: 'round', sunflower: 'serr' }[k];
    const r0 = { rubber: .32, monstera: .42, sansevieria: .4, olive: .7, tomato: .62, lettuce: .45, basil: .4, geranium: .7, sunflower: .6 }[k] || .55, cc = { rubber: .3, monstera: .18, sansevieria: .15, basil: .12, lettuce: .1 }[k] || 0, sh = { tomato: .6, geranium: .6, olive: .5, sunflower: .45 }[k] || 0;
    const mat = new PM(Object.assign({ map: tk ? leafTex(tk) : null, normalMap: tk ? leafNrm(tk) : null, normalScale: new T.Vector2(.7, .7), alphaTest: .45, side: T.DoubleSide, roughness: r0, metalness: 0 }, LITE ? {} : { clearcoat: cc, clearcoatRoughness: .4, sheen: sh, sheenRoughness: .6, sheenColor: new T.Color(k === 'olive' ? 0x8f9a88 : 0x6f8a5e) }));
    const mats = [mat, mat.clone(), mat.clone()]; mats[0].userData.v = new T.Color(1, 1, 1); mats[1].userData.v = new T.Color(.86, .92, .84); mats[2].userData.v = new T.Color(1.08, 1.06, .94);
    /* 12-20 루프 31(화분 식물): 잎 뒷면 — 앞뒤 같은 색 → 뒷면은 연하고 살짝 회녹빛(올리브는 은빛이 강하게), 뒷면 잎맥 덜 진하게 */
    { const BK = ({ olive: .85, rubber: .35, monstera: .4, sansevieria: .15 }[k] ?? .5).toFixed(2); for (const m of mats) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.2, 1.08) + vec3(.045, .055, .05), ' + BK + ');'); }; m.customProgramCacheKey = () => 'leafBK' + BK; } }
    const stemM = new PM(Object.assign({ color: 0x55723a, roughness: .6 }, LITE ? {} : { sheen: .5, sheenRoughness: .6, sheenColor: new T.Color(0xc8dcb4) }));
    /* 잎: 잎자루 끝 축(pv: 방향) → 기울기 축(t: 마르면 처짐) → 잎 판 */
    const leaf = (geo, parent, pos, yaw, tilt, sc = 1, roll = 0) => { const pv = new T.Group(); pv.position.set(...pos); pv.rotation.y = yaw; parent.add(pv); const t = new T.Group(); t.rotation.x = tilt; pv.add(t); const m = new T.Mesh(geo, mats[(r() * 3) | 0]); m.scale.setScalar(sc); m.rotation.y = roll; m.castShadow = true; m.receiveShadow = true; t.add(m); leaves.push({ t, a0: tilt }); return pv; };
    const base = new T.Color({ monstera: 0x2c6a2b, sansevieria: 0x3f6e3a, stuckyi: 0x38603b, rubber: 0x1d4824, olive: 0x8aa284, tomato: 0x4c8b36, lettuce: 0x9ccb5e, basil: 0x4aa034, geranium: 0x52833a, sunflower: 0x4d8c2f }[k]);
    const fwd = (a, tilt, len) => [Math.sin(a) * Math.sin(tilt) * len, Math.cos(tilt) * len, Math.cos(a) * Math.sin(tilt) * len];
    if (k === 'monstera') { /* 12-20 루프 19(화분 식물): 몬스테라 — 곧은 잎자루 8개 → 활처럼 휘는 잎자루 10개(밖일수록 길고 낮게 처짐), 잎 붙는 곳의 마디(굵어진 관절), 크기 다른 잎, 가운데 돌돌 말려 올라오는 새 잎, 밑동 갈색 공기뿌리 2개 */
      /* 12-20 루프 45(화분 식물): 몬스테라 잎집 — 잎자루 밑동이 맨 관 → 밑에서 잎자루를 반쯤 감싸는 얇은 날개 잎집(연한 녹색, 살짝 누런 윤기) */
      const shG = new T.CylinderGeometry(.0105, .0125, .075, 10, 1, true, -Math.PI * .65, Math.PI * 1.3); shG.translate(0, .036, 0); const shM = new PM(Object.assign({ color: 0x9cbf72, roughness: .5, side: T.DoubleSide }, LITE ? {} : { sheen: .4, sheenColor: new T.Color(0xc8b98a) }));
      for (let i = 0; i < 10; i++) { const o = i / 9, a = i * 2.39 + r() * .3, tl = .18 + o * .5 + r() * .1, L = .2 + o * .18 + r() * .08, e = fwd(a, tl, L), m = fwd(a, tl * .55, L * .55); m[1] += .04 + o * .03;
        P.add(tube([[0, 0, 0], [m[0], m[1], m[2]], [e[0], e[1], e[2]]], .0075, .0048, stemM)); { const sh = new T.Mesh(shG, shM), d = new T.Vector3(...m).normalize(); sh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); sh.rotateY(a + Math.PI); sh.scale.setScalar(.8 + o * .5); P.add(sh); } const kn = new T.Mesh(new T.SphereGeometry(.0072, 8, 6), stemM); kn.scale.set(1, 1.8, 1); kn.position.set(...e); P.add(kn);
        leaf(leafGeo(.24, .3, .1 + r() * .06, .14 + o * .12), P, e, a, .55 + o * .45 + r() * .12, .6 + o * .5 + r() * .2, (r() - .5) * .5); }
      { const ng = new T.ConeGeometry(.012, .16, 10, 1, true); ng.translate(0, .08, 0); const nm = new T.Mesh(ng, new PM({ color: 0x8ec46a, roughness: .45, side: T.DoubleSide })); nm.position.set(.01, .05, -.01); nm.rotation.set(.12, 0, -.08); P.add(nm); P.add(tube([[0, 0, 0], [.005, .03, -.005], [.01, .055, -.01]], .006, .005, stemM)); }
      const rootM = new T.MeshStandardMaterial({ color: 0x6b4a2e, roughness: .85 }); for (const s of [-1, 1]) P.add(tube([[s * .015, .07, .01], [s * .05, .05, .03], [s * .07, -.01, .04]], .0045, .0035, rootM)); }
    else if (k === 'sansevieria') { /* 12-20 루프 17(화분 식물): 산세베리아 — 잎 9장 → 12장(가운데 키 크고 바깥은 낮게 벌어짐, 살짝 비틀림), 잎 가장자리에 노란 테(뒤에 조금 넓은 노란 잎판), 밑동은 연한 녹백색 */
      const ym = new PM(Object.assign({ map: mats[0].map, alphaTest: .45, side: T.DoubleSide, color: 0xe2cf6a, roughness: .45 }, LITE ? {} : { clearcoat: .15, clearcoatRoughness: .4 }));
      for (let i = 0; i < 12; i++) { const a = i * 2.4 + r() * .3, out = i / 11, pv = leaf(leafGeo(.075, .6, .5, .02), P, [Math.sin(a) * .035 * out, 0, Math.cos(a) * .035 * out], a, .03 + out * .28 + r() * .08, 1.15 - out * .5 + r() * .15, (r() - .5) * 1.1);
        const m0 = pv.children[0].children[0], mg = new T.Mesh(m0.geometry, ym); mg.scale.set(m0.scale.x * 1.12, m0.scale.y * 1.01, m0.scale.z); mg.rotation.copy(m0.rotation); mg.position.z = -.0015; mg.position.x = -.075 * .06 * m0.scale.x; pv.children[0].add(mg); }
      /* 12-20 루프 47(화분 식물): 산세베리아 새끼 촉 — 어미 포기 옆 흙에서 올라온 작은 촉 2개(잎 3~4장씩, 곧게 서고 짧음, 같은 노란 테) */
      for (const [px, pz, n] of [[.075, .03, 4], [-.06, -.055, 3]]) for (let j = 0; j < n; j++) { const a = j * 2.2 + r() * .4, pv = leaf(leafGeo(.075, .6, .5, .02), P, [px + Math.sin(a) * .006, 0, pz + Math.cos(a) * .006], a, .06 + j * .07, .28 + (n - j) * .05 + r() * .04, (r() - .5) * .8); const m0 = pv.children[0].children[0], mg = new T.Mesh(m0.geometry, ym); mg.scale.set(m0.scale.x * 1.12, m0.scale.y * 1.01, m0.scale.z); mg.rotation.copy(m0.rotation); mg.position.z = -.0015; mg.position.x = -.075 * .06 * m0.scale.x; pv.children[0].add(mg); } }
    else if (k === 'stuckyi') { /* 12-20 루프 15(화분 식물): 스투키 — 곧은 원뿔 7개 → 끝이 뾰족하게 마른(연갈색 끝) 둥근 잎 9개, 위로 갈수록 가늘고 살짝 휘며, 가로 물결 띠무늬(짙은 초록·회녹)·세로 홈 줄(노멀), 밀랍 같은 윤기(클리어코트), 밑동에 짧은 새순 3개 */
      const SW = LITE ? 64 : 128, SH = LITE ? 256 : 512, sc = cnv2(SW, SH), g = sc.getContext('2d'); g.fillStyle = '#e4e6e0'; g.fillRect(0, 0, SW, SH);
      for (let y = 0; y < SH; y += SH / 40) { g.fillStyle = `rgba(40,58,40,${.28 + r() * .22})`; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= SW; x += 4) g.lineTo(x, y + Math.sin(x / SW * 6.283 * 2 + y) * 2.5); for (let x = SW; x >= 0; x -= 4) g.lineTo(x, y + SH / 90 + Math.sin(x / SW * 6.283 * 2 + y + 1) * 2.5); g.fill(); }
      for (let x = 0; x < SW; x += SW / 10) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, 0, SW / 40, SH); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + SW / 40, 0, SW / 60, SH); }
      { const tg = g.createLinearGradient(0, 0, 0, SH * .06); tg.addColorStop(0, '#b89a6a'); tg.addColorStop(1, 'rgba(184,154,106,0)'); g.fillStyle = tg; g.fillRect(0, 0, SW, SH * .06); }
      const sm = new PM(Object.assign({ color: 0xffffff, roughness: .42, map: asTex(sc, true), normalMap: LITE ? null : asTex(toNormal(sc, 1.5)), normalScale: new T.Vector2(.6, .6) }, LITE ? {} : { clearcoat: .3, clearcoatRoughness: .35 }));
      const sg = (h, r0) => { const pr = []; for (let q = 0; q <= 16; q++) { const t = q / 16; pr.push(new T.Vector2(r0 * Math.pow(1 - t, .7) * (1 - .1 * t) + .0006, h * t)); } const gg = new T.LatheGeometry(pr, LITE ? 8 : 14), pa = gg.attributes.position, uv = gg.attributes.uv; for (let q = 0; q < pa.count; q++) { const y = pa.getY(q) / h; pa.setX(q, pa.getX(q) + y * y * h * .06); uv.setY(q, 1 - y); } gg.computeVertexNormals(); return gg; };
      const mk2 = (h, r0, x, z, ry, rx) => { const pv = new T.Group(); pv.rotation.y = ry; pv.position.set(x, 0, z); P.add(pv); const t = new T.Group(); t.rotation.x = rx; pv.add(t); const m = new T.Mesh(sg(h, r0), sm); m.castShadow = true; t.add(m); leaves.push({ t, a0: t.rotation.x }); };
      for (let i = 0; i < 9; i++) mk2(.34 + r() * .3, .014 + r() * .005, (r() - .5) * .07, (r() - .5) * .07, i * .9 + r(), .03 + r() * .16);
      for (let i = 0; i < 3; i++) mk2(.06 + r() * .05, .01, (r() - .5) * .1, (r() - .5) * .1, r() * 6.3, .1 + r() * .2);
      mat.map = null; extra.tint = sm; }
    else if (k === 'olive') { /* 12-20 루프 11(화분 식물): 올리브 — 곧은 관 줄기 → 비틀리며 굽은 줄기(갈라진 껍질 결 맵·노멀), 가지 5개마다 잔가지 4개, 잔가지마다 마주난 좁은 잎 8쌍 + 끝잎(은빛 뒷면 느낌은 잎 텍스처), 짧은 꼭지에 달린 올리브 열매(초록→보라 검정, 클리어코트 윤기) */
      const bc = cnv2(128, 256), bg2 = bc.getContext('2d'); bg2.fillStyle = '#7d6a55'; bg2.fillRect(0, 0, 128, 256); for (let q = 0; q < 60; q++) { const x = r() * 128; bg2.strokeStyle = `rgba(${r() < .5 ? '40,30,22' : '170,155,135'},${.25 + r() * .3})`; bg2.lineWidth = 1 + r() * 3; bg2.beginPath(); bg2.moveTo(x, 0); for (let y = 0; y <= 256; y += 16) bg2.lineTo(x + Math.sin(y * .05 + q) * 6, y); bg2.stroke(); }
      const bark = new T.MeshStandardMaterial({ map: asTex(bc, true, 2, 3), normalMap: LITE ? null : asTex(toNormal(bc, 3), false, 2, 3), normalScale: new T.Vector2(.9, .9), roughness: .92 });
      const tr = tube([[0, 0, 0], [.025, .1, .01], [-.012, .2, -.015], [.02, .3, .012], [-.008, .4, -.01], [.01, .5, .005], [0, .56, 0]], .022, .007, bark); P.add(tr); const cv = tr.userData.curve;
      /* 12-20 루프 51(화분 식물): 올리브 밑동 — 곧게 꽂힌 줄기 → 흙 위로 살짝 퍼진 밑동(나팔꼴) + 흙 위로 드러난 굵은 뿌리 4개(밑동에서 사방으로 뻗으며 흙 속으로 들어감) */
      { const fl = new T.Mesh(new T.CylinderGeometry(.021, .036, .045, 14, 1, true), bark); fl.position.y = .012; P.add(fl); for (let q = 0; q < 4; q++) { const a = q * 1.57 + .4 + r() * .4, L = .06 + r() * .03; P.add(tube([[Math.sin(a) * .02, .018, Math.cos(a) * .02], [Math.sin(a) * L * .55, .006, Math.cos(a) * L * .55], [Math.sin(a + .15) * L, -.006, Math.cos(a + .15) * L]], .0075, .003, bark)); } }
      const fm = [0x5a6b2a, 0x4a3a3e, 0x2a1e2a].map(c => new PM(Object.assign({ color: c, roughness: .28 }, LITE ? {} : { clearcoat: .7, clearcoatRoughness: .2 }))), fg = new T.SphereGeometry(.0095, 12, 8);
      for (let b = 0; b < 5; b++) { const a = b * 1.3 + r() * .5, p0 = cv.getPointAt(.45 + b * .11), e = [p0.x + Math.sin(a) * .14, p0.y + .06 + r() * .07, p0.z + Math.cos(a) * .14]; const bt = tube([[p0.x, p0.y, p0.z], [(p0.x + e[0]) / 2, p0.y + .05, (p0.z + e[2]) / 2], e], .007, .0035, bark); P.add(bt); const bcv = bt.userData.curve;
        for (let w = 0; w < 4; w++) { const q0 = bcv.getPointAt(.35 + w * .21), aa = a + (w - 1) * .9 + (r() - .5) * .4, len = .07 + r() * .04, q1 = [q0.x + Math.sin(aa) * len, q0.y + .015 + r() * .04, q0.z + Math.cos(aa) * len], tw = tube([[q0.x, q0.y, q0.z], q1], .0028, .0016, bark); P.add(tw); const tcv = tw.userData.curve;
          for (let j = 0; j < 8; j++) { const pt = tcv.getPointAt(.08 + j * .12); for (const sd of [-1, 1]) leaf(leafGeo(.026, .085, .3, .1), P, [pt.x, pt.y, pt.z], aa + sd * (.9 + r() * .4), .9 + r() * .5, 1 + r() * .3 - j * .02, sd * .4); } leaf(leafGeo(.022, .07, .3, .05), P, [tcv.getPointAt(1).x, tcv.getPointAt(1).y, tcv.getPointAt(1).z], aa, .5, 1);
          if (r() < .55) { const pt = tcv.getPointAt(.5), f = new T.Group(); f.position.set(pt.x, pt.y - .018, pt.z); const st = new T.Mesh(new T.CylinderGeometry(.0012, .0012, .014, 4), stemM); st.position.y = .009; f.add(st); const fr = new T.Mesh(fg, fm[(r() * 3) | 0]); fr.scale.set(1, 1.3, 1); f.add(fr); P.add(f); extra.fr.push(f); } } } }
    else if (k === 'rubber') { /* 12-20 루프 13(화분 식물): 고무나무 — 줄기에 바로 붙은 잎 11장 → 마디 자국 있는 줄기, 잎마다 잎자루(살짝 붉은빛)로 달려 나선으로 돌며 아래 잎은 처지고 위 잎은 섬, 잎 14장, 끝에 붉은 새순 껍질(턱잎) */
      /* 12-20 루프 39(화분 식물): 고무나무 줄기 — 한 색 초록 → 아래는 회갈색 나무껍질, 위로 갈수록 초록 새 줄기(길이 방향 그러데이션), 작은 연한 껍질눈 점, 살짝 거친 노멀 */
      const bark = (() => { const W = 128, H = 32, c = cnv2(W, H), g = c.getContext('2d'), rr = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(5151); const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#6e6555'); gr.addColorStop(.45, '#6a6a48'); gr.addColorStop(.75, '#5b7038'); gr.addColorStop(1, '#4f7a34'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        for (let q = 0; q < 140; q++) { const x = rr() * W * .8; g.fillStyle = `rgba(200,190,160,${.3 + rr() * .3})`; g.fillRect(x, rr() * H, 1.5, 1); } for (let q = 0; q < 40; q++) { const x = rr() * W * .5; g.fillStyle = 'rgba(50,42,32,.25)'; g.fillRect(x, rr() * H, 3 + rr() * 6, 1); }
        return new T.MeshStandardMaterial({ map: asTex(c, true), normalMap: LITE ? null : asTex(toNormal(c, 1.5), false), normalScale: new T.Vector2(.5, .5), roughness: .72 }); })(), tr = tube([[0, 0, 0], [.015, .2, .008], [-.008, .42, -.012], [.006, .62, 0]], .013, .007, bark); P.add(tr); const cv = tr.userData.curve;
      const nodeM = new T.MeshStandardMaterial({ color: 0x8a7a52, roughness: .8 }), petM = new T.MeshStandardMaterial({ color: 0x6e4a3a, roughness: .55 }), petG = new T.CylinderGeometry(.0022, .003, 1, 5); petG.translate(0, .5, 0);
      for (let i = 0; i < 14; i++) { const t = .14 + i / 13 * .84, p0 = cv.getPointAt(Math.min(1, t)), yaw = i * 2.4 + r() * .3, tilt = 1.55 - t * .9 + r() * .2, pl = .035 + (1 - t) * .02;
        const nd = new T.Mesh(new T.TorusGeometry(.0105 - t * .004, .0016, 4, 10), nodeM); nd.rotation.x = Math.PI / 2; nd.position.copy(p0); P.add(nd);
        const pt = new T.Mesh(petG, petM); pt.position.copy(p0); pt.rotation.set(0, yaw, 0, 'YXZ'); pt.rotateX(tilt * .75); pt.scale.y = pl; P.add(pt);
        const dir = new T.Vector3(0, 1, 0).applyQuaternion(pt.quaternion).multiplyScalar(pl); leaf(leafGeo(.115, .185, .07, .12 + (1 - t) * .1), P, [p0.x + dir.x, p0.y + dir.y, p0.z + dir.z], yaw, tilt, 1.05 + (1 - t) * .3 - (i === 13 ? .4 : 0)); }
      { const tp = cv.getPointAt(1), sg = new T.ConeGeometry(.007, .06, 8); sg.translate(0, .03, 0); const sm = new T.Mesh(sg, new T.MeshStandardMaterial({ color: 0xb2453a, roughness: .35 })); sm.position.copy(tp); sm.rotation.z = .12; P.add(sm); } }
    else if (k === 'tomato') { const sk = new T.Mesh(new T.CylinderGeometry(.005, .006, .7, 6), new T.MeshStandardMaterial({ color: 0xa88a5c, roughness: .8 })); sk.position.set(.05, .35, -.03); P.add(sk);
      const v = tube([[0, 0, 0], [.03, .2, -.01], [.02, .42, -.03], [.05, .62, -.02]], .007, .004, stemM); P.add(v); const cv = v.userData.curve;
      /* 12-20 루프 41(화분 식물): 토마토 지지대 — 민 막대 → 대나무(마디 고리 4개, 위 끝 잘린 면), 줄기를 지지대에 묶은 마끈 고리 3개(8자로 감김) */
      { const nM = new T.MeshStandardMaterial({ color: 0x8a6f45, roughness: .75 }), twM = new T.MeshStandardMaterial({ color: 0xcdb88a, roughness: .95 }); for (const y of [.12, .3, .48, .64]) { const nd = new T.Mesh(new T.TorusGeometry(.0058, .0013, 4, 10), nM); nd.rotation.x = Math.PI / 2; nd.position.set(.05, y, -.03); P.add(nd); }
        const cap = new T.Mesh(new T.CircleGeometry(.0048, 8), nM); cap.rotation.x = -Math.PI / 2; cap.position.set(.05, .7005, -.03); P.add(cap);
        for (const u of [.3, .55, .8]) { const p = cv.getPointAt(u), sx = .05, sz = -.03, mx = (p.x + sx) / 2, mz = (p.z + sz) / 2, dx = sx - p.x, dz = sz - p.z, dl = Math.hypot(dx, dz) || .01, tw = new T.Mesh(new T.TorusGeometry(.5, .09, 4, 14), twM); tw.rotation.order = 'YXZ'; tw.rotation.y = Math.atan2(dx, dz) + Math.PI / 2; tw.rotation.x = Math.PI / 2; tw.scale.set(dl / 2 + .008, .012, .016); tw.scale.z = .016; tw.position.set(mx, p.y, mz); P.add(tw); } }
      /* 12-20 루프 25(화분 식물): 토마토 잎 — 가지마다 작은 잎 3장 뭉치 → 진짜 토마토 겹잎: 처지며 뻗는 잎대 + 마주난 작은잎 3쌍(끝으로 갈수록 큼) + 끝잎 1장 + 사이사이 아주 작은 잎, 위쪽 잎은 짧고 어림 */
      for (let i = 0; i < 9; i++) { const u = .1 + i / 9 * .85, p0 = cv.getPointAt(u), a = i * 2.5 + r(), Ls = .17 - u * .07 + r() * .02; const br = new T.Group(); br.position.copy(p0); br.rotation.y = a; P.add(br);
        const pt = k2 => [0, .03 * Math.sin(k2 * Math.PI * .8) - .05 * k2 * k2, Ls * k2]; br.add(tube([pt(0), pt(.35), pt(.7), pt(1)], .0028, .0016, stemM));
        for (let j = 0; j < 3; j++) { const k2 = .3 + j * .23, q = pt(k2), sc = .55 + j * .2 + r() * .1; for (const sd of [-1, 1]) leaf(leafGeo(.05, .11, .2, .25), br, q, sd * (1.15 + r() * .2), 1.35 + r() * .2, sc * (.7 + (1 - u) * .4), sd * .3);
          if (j < 2) { const q2 = pt(k2 + .11); for (const sd of [-1, 1]) leaf(leafGeo(.05, .11, .2, .25), br, q2, sd * 1.3, 1.4, .25); } }
        leaf(leafGeo(.05, .11, .2, .25), br, pt(1), (r() - .5) * .2, 1.6 + r() * .2, (1.05 + r() * .1) * (.7 + (1 - u) * .4)); }
      /* 12-20 루프 3(화분 식물): 방울토마토 — 줄기에 바로 붙은 공 12개 → 송이(처진 꽃대 + 열매마다 짧은 꼭지), 살짝 납작하고 어깨 진 열매, 다섯 갈래로 말린 별 꽃받침, 송이 안에서 초록→주황→빨강 익는 차례, 열매 윤기(클리어코트) + 아주 옅은 껍질 노멀 */
      const tg = new T.SphereGeometry(.019, 20, 14); { const pa = tg.attributes.position; for (let q = 0; q < pa.count; q++) { const y = pa.getY(q) / .019; pa.setY(q, pa.getY(q) * .9); const sc = 1 + .05 * Math.max(0, y) * (1 - y); pa.setX(q, pa.getX(q) * sc); pa.setZ(q, pa.getZ(q) * sc); } tg.computeVertexNormals(); }
      const cal = (() => { const sh = new T.Shape(); for (let q = 0; q <= 10; q++) { const a = q / 10 * Math.PI * 2, rr = q % 2 ? .0035 : .015; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (q) sh.lineTo(x, z); else sh.moveTo(x, z); } const g = new T.ShapeGeometry(sh), pa = g.attributes.position; for (let q = 0; q < pa.count; q++) { const x = pa.getX(q), z = pa.getY(q), d = Math.hypot(x, z); pa.setXYZ(q, x, d * d * 60, z); } g.computeVertexNormals(); return g; })();
      const RIPE = [0x6f9a3a, 0xc8b02e, 0xe7862a, 0xd8471f, 0xcc2a1a, 0xc42318], skin = LITE ? null : asTex(toNormal((() => { const c = cnv2(128, 128), g = c.getContext('2d'), w = 128; g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); for (let q = 0; q < 500; q++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},.05)`; g.fillRect(r() * w, r() * w, 2, 2); } return c; })(), 1));
      const FM = RIPE.map(c => new PM(Object.assign({ color: c, roughness: .22, normalMap: skin, normalScale: new T.Vector2(.15, .15) }, LITE ? {} : { clearcoat: .8, clearcoatRoughness: .12 })));
      const calM = new T.MeshStandardMaterial({ color: 0x4f7a32, roughness: .6, side: T.DoubleSide }), pedG = new T.CylinderGeometry(.0018, .0022, 1, 5); pedG.translate(0, -.5, 0);
      for (let c = 0; c < 3; c++) { const p0 = cv.getPointAt(.35 + c * .2), tr = new T.Group(); tr.position.set(p0.x + .012, p0.y, p0.z + .012); tr.rotation.y = c * 2.1 + .4; P.add(tr);
        const ax = new T.Mesh(pedG, stemM); ax.scale.set(1, .09, 1); ax.rotation.z = 1.05; tr.add(ax); const n = 5 + (c % 2);
        for (let i = 0; i < n; i++) { const t = (i + 1) / n, bx = Math.sin(1.05) * .09 * t, by = -Math.cos(1.05) * .09 * t, side = i % 2 ? 1 : -1, pl = .018 + r() * .008;
          const pd = new T.Mesh(pedG, stemM); pd.position.set(bx, by, 0); pd.scale.set(1, pl, 1); pd.rotation.x = side * .5; tr.add(pd);
          const f = new T.Group(); f.position.set(bx, by - Math.cos(.5) * pl - .019, side * Math.sin(.5) * pl); f.scale.setScalar(.85 + r() * .25); const fr = new T.Mesh(tg, FM[Math.min(5, Math.max(0, Math.round(i * 5 / (n - 1)) - c + 1))]); f.add(fr);
          const ca = new T.Mesh(cal, calM); ca.position.y = .016; ca.rotation.y = r() * 6.28; f.add(ca); tr.add(f); extra.fr.push(f); } }
      /* 12-20 루프 33(화분 식물): 토마토 꽃 — 위쪽 줄기에 노란 꽃송이 2개(꽃 4~5개씩): 뒤로 젖혀진 가는 꽃잎 5장 + 가운데 원뿔 꽃밥, 처진 꽃자루, 초록 꽃받침 */
      { const pM = new PM({ color: 0xf2d43a, roughness: .55, side: T.DoubleSide }), aM = new T.MeshStandardMaterial({ color: 0xd9a81e, roughness: .5 }), pG = new T.PlaneGeometry(.0055, .016); pG.translate(0, .008, 0); const aG = new T.ConeGeometry(.0028, .009, 6);
        for (const u of [.8, .93]) { const p0 = cv.getPointAt(u), cl = new T.Group(); cl.position.copy(p0); cl.rotation.y = u * 9; P.add(cl); cl.add(tube([[0, 0, 0], [0, .01, .025], [0, -.005, .045]], .0016, .0012, stemM));
          for (let q = 0; q < 4 + (u > .9 ? 1 : 0); q++) { const f = new T.Group(); f.position.set((q - 2) * .009, -.012 - r() * .008, .045 + r() * .01); f.rotation.x = Math.PI; for (let pp = 0; pp < 5; pp++) { const pt = new T.Mesh(pG, pM); pt.rotation.set(0, pp / 5 * Math.PI * 2, 0, 'YXZ'); pt.rotateX(-1.25); f.add(pt); } const an = new T.Mesh(aG, aM); an.position.y = -.004; an.rotation.x = Math.PI; f.add(an); cl.add(f); }
          extra.fl.push(cl); } } }
    else if (k === 'lettuce') { /* 12-20 루프 9(화분 식물): 상추 — 납작한 판 16장 → 주름 상추 포기: 잎 가장자리가 잘게 물결치며 주름지고(가장자리로 갈수록 세게), 안쪽은 오목, 바깥 잎은 넓게 눕고 속잎은 작게 서서 모임, 22장 */
      const LG = new Map(), lg = (w, l, f) => { const key = w + ',' + l + ',' + f; if (LG.has(key)) return LG.get(key); const g = new T.PlaneGeometry(w, l, LITE ? 8 : 16, LITE ? 10 : 22); g.translate(0, l / 2, 0); const pa = g.attributes.position;
        for (let q = 0; q < pa.count; q++) { const x = pa.getX(q), y = pa.getY(q), u = x / (w / 2), v = y / l, e = Math.pow(Math.abs(u), 2.4) * Math.min(1, v * 3), rf = Math.sin(v * (26 + f * 6) + u * 3) * .5 + Math.sin(v * 47 + f) * .25;
          pa.setXYZ(q, x * (1 + .08 * rf * e), y, u * u * w * .3 - v * v * l * .22 + rf * e * w * .16); } g.computeVertexNormals(); LG.set(key, g); return g; };
      /* 12-20 루프 43(화분 식물): 상추 잎 밑 — 잎판만 → 잎마다 밑에서 잎 가운데로 뻗는 통통한 연녹백색 가운데 잎맥(아래 굵고 끝으로 가늘게, 살짝 윤기) */
      const ribM = new T.MeshStandardMaterial({ color: 0xe4ecc8, roughness: .45 }), ribG = new T.CylinderGeometry(.0016, .0042, .1, 6); ribG.translate(0, .05, .0012);
      for (let i = 0; i < 22; i++) { const t = i / 21, sz = 1.25 - t * .55, pv = leaf(lg(.13, .16, i % 3), P, [0, .004 + t * .012, 0], i * 2.4 + r() * .2, .35 + (1 - t) * 1.0, sz, (r() - .5) * .35); const lm = pv.children[0].children[0], rb = new T.Mesh(ribG, ribM); rb.rotation.x = -.09; lm.add(rb); } }
    else if (k === 'basil') { /* 12-20 루프 7(화분 식물): 바질 — 줄기 6개, 마디마다 마주난 잎 2장이 90°씩 돌아가며(십자 마주나기) 아래는 크고 위로 작아짐, 잎자루, 끝에 작은 새순 4장, 다 자라면 줄기 끝에 흰 꽃이삭(층층 꽃 돌림) */
      const fwM = new T.MeshStandardMaterial({ color: 0xf2efe6, roughness: .6 }), fwG = new T.SphereGeometry(.0035, 6, 4), fcM = new T.MeshStandardMaterial({ color: 0x6a8a3a, roughness: .7 });
      for (let s = 0; s < 6; s++) { const a = s * 1.05 + r() * .4, h = .15 + r() * .09, lean = .025 + r() * .02, st = tube([[0, 0, 0], [Math.sin(a) * lean * .6, h * .5, Math.cos(a) * lean * .6], [Math.sin(a) * lean, h, Math.cos(a) * lean]], .0042, .0026, stemM); P.add(st); const cv = st.userData.curve;
        for (let j = 0; j < 5; j++) { const t = .2 + j * .17, p0 = cv.getPointAt(t), sz = 1.25 - j * .17; for (const d of [0, Math.PI]) { const yaw = a + j * Math.PI / 2 + d, off = .006; leaf(leafGeo(.046, .066, .5, .14), P, [p0.x + Math.sin(yaw) * off, p0.y, p0.z + Math.cos(yaw) * off], yaw, .95 - j * .1 + r() * .1, sz, (r() - .5) * .25); /* 12-20 루프 53(화분 식물): 바질 곁순 — 아래 세 마디 잎겨드랑이마다 작은 새 잎 한 쌍(곧게 서고 연한 초록) */ if (j < 3) for (const d2 of [-.5, .5]) leaf(leafGeo(.046, .066, .5, .14), P, [p0.x + Math.sin(yaw) * off * 1.6, p0.y + .006, p0.z + Math.cos(yaw) * off * 1.6], yaw + d2, .35 + r() * .15, sz * .32, (r() - .5) * .3); } }
        const tp = cv.getPointAt(1); if (s % 2) { const sp = new T.Group(); sp.position.set(tp.x, tp.y, tp.z); P.add(sp); const ax = new T.Mesh(new T.CylinderGeometry(.0018, .0025, .06, 5), stemM); ax.position.y = .03; sp.add(ax);
          for (let w = 0; w < 5; w++) { const y = .012 + w * .011; for (let q = 0; q < 6; q++) { const aa = q / 6 * Math.PI * 2 + w, f = new T.Mesh(fwG, w > 2 ? fcM : fwM); f.position.set(Math.cos(aa) * .006, y, Math.sin(aa) * .006); f.scale.set(1, 1.4, 1); sp.add(f); } } extra.fl.push(sp); }
        else for (let q = 0; q < 4; q++) leaf(leafGeo(.026, .036, .5, .05), P, [tp.x, tp.y, tp.z], a + q * Math.PI / 2, .35, 1, 0); } }
    else if (k === 'geranium') { /* 12-20 루프 29(화분 식물): 제라늄 줄기 — 흙에서 바로 난 잎 11장 → 아래가 갈색으로 굵어진 마디 줄기 3대(마디마다 불룩한 관절 + 작은 턱잎), 마디에서 활처럼 휜 긴 잎자루로 잎 15장, 잎은 위를 보고 펼침 */
      /* 12-20 루프 55(화분 식물): 제라늄 아랫잎 — 줄기 2대의 맨 아래 잎이 누렇게 바래며 더 처짐(오래된 잎), 나머지는 그대로 */
      const gOld = new PM(Object.assign({ map: mats[0].map, normalMap: mats[0].normalMap, normalScale: new T.Vector2(.7, .7), alphaTest: .45, side: T.DoubleSide, color: 0xd2c070, roughness: .8 }, LITE ? {} : { sheen: .3, sheenRoughness: .6, sheenColor: new T.Color(0xd8cfa0) }));
      const wood = new T.MeshStandardMaterial({ color: 0x7c6a48, roughness: .8 }), stip = new T.MeshStandardMaterial({ color: 0x9a7a50, roughness: .7, side: T.DoubleSide }); let li = 0;
      for (let sI = 0; sI < 3; sI++) { const a0 = sI * 2.1 + r() * .4, h = .1 + r() * .05, lean = .25 + r() * .15, top = [Math.sin(a0) * lean * h, h, Math.cos(a0) * lean * h]; const st = tube([[0, 0, 0], [top[0] * .3, h * .4, top[2] * .3], [top[0] * .7, h * .75, top[2] * .7], top], .0075, .0055, sI ? stemM : wood); P.add(st); const cv2 = st.userData.curve;
        for (let n = 0; n < 5; n++) { const u = .25 + n * .18, p0 = cv2.getPointAt(Math.min(1, u)); const kn = new T.Mesh(new T.SphereGeometry(.0085, 8, 6), u < .5 ? wood : stemM); kn.scale.set(1, .8, 1); kn.position.copy(p0); P.add(kn);
          { const sg = new T.ConeGeometry(.004, .009, 4); const sm = new T.Mesh(sg, stip); sm.position.set(p0.x + .005, p0.y + .004, p0.z); sm.rotation.z = -.6; P.add(sm); }
          const a = a0 + n * 2.4 + r() * .3, pl = .07 + r() * .04, tl = .9 + r() * .3, e = [p0.x + Math.sin(a) * Math.sin(tl) * pl, p0.y + Math.cos(tl) * pl + .02, p0.z + Math.cos(a) * Math.sin(tl) * pl];
          P.add(tube([[p0.x, p0.y, p0.z], [(p0.x + e[0]) / 2, Math.max(p0.y, e[1]) + .015, (p0.z + e[2]) / 2], e], .0026, .0018, stemM)); { const old = n === 0 && sI !== 1, pv = leaf(leafGeo(.1, .1, .25, .05), P, e, a, (old ? 1.75 : 1.4) + r() * .2, .85 + r() * .35, (r() - .5) * .4); if (old) pv.children[0].children[0].material = gOld; } li++; } }
      /* 12-20 루프 1(화분 식물): 제라늄 꽃 — 납작한 64px 별 조각 → 128px 꽃잎(가운데 진한 색→가장자리 밝게, 꽃잎 결 줄, 위 두 장에 짙은 무늬) + 노멀 + 오목한 꽃잎 판(가운데 들어감), 송이마다 꽃 22개 + 아래로 처진 꽃봉오리 */
      const tf = cvT(128, 128, (g, w) => { g.clearRect(0, 0, w, w); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - Math.PI / 2, px = 64 + Math.cos(a) * 28, py = 64 + Math.sin(a) * 28, gr = g.createRadialGradient(64, 64, 4, 64, 64, 56); gr.addColorStop(0, 'rgb(150,150,150)'); gr.addColorStop(.45, 'rgb(225,225,225)'); gr.addColorStop(1, 'rgb(255,255,255)'); g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, 27, 21, a, 0, 7); g.fill();
          g.strokeStyle = 'rgba(120,120,120,.35)'; g.lineWidth = 1.2; for (let v = -3; v <= 3; v++) { g.beginPath(); g.moveTo(64, 64); g.quadraticCurveTo(64 + Math.cos(a + v * .1) * 30, 64 + Math.sin(a + v * .1) * 30, 64 + Math.cos(a + v * .16) * 52, 64 + Math.sin(a + v * .16) * 52); g.stroke(); }
          if (i === 0 || i === 4) { g.fillStyle = 'rgba(90,90,90,.45)'; g.beginPath(); g.ellipse(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18, 6, 3, a, 0, 7); g.fill(); } }
        g.fillStyle = '#f4e6a8'; for (let k = 0; k < 6; k++) { const a = k * 1.05; g.beginPath(); g.arc(64 + Math.cos(a) * 5, 64 + Math.sin(a) * 5, 1.8, 0, 7); g.fill(); } g.fillStyle = '#8a7a4a'; g.beginPath(); g.arc(64, 64, 3, 0, 7); g.fill(); });
      const fm = new PM(Object.assign({ map: tf, color: 0xe2283c, alphaTest: .4, side: T.DoubleSide, roughness: .55, normalMap: LITE ? null : asTex(toNormal(tf.image, 2)), normalScale: new T.Vector2(.5, .5) }, LITE ? {} : { sheen: .7, sheenRoughness: .4, sheenColor: new T.Color(0xff8a96) }));
      const fg = new T.PlaneGeometry(.04, .04, 4, 4); { const pa = fg.attributes.position; for (let q = 0; q < pa.count; q++) { const x = pa.getX(q), y = pa.getY(q), d2 = (x * x + y * y) / (.02 * .02); pa.setZ(q, .006 * Math.min(1, d2) - .006 * .5); } fg.computeVertexNormals(); }
      const bm = new T.MeshStandardMaterial({ color: 0xb8323a, roughness: .5 }), bg = new T.SphereGeometry(.006, 8, 6); bg.scale(1, 1.5, 1);
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + r(), h = .27 + r() * .08, e = [Math.sin(a) * .08, h, Math.cos(a) * .08]; P.add(tube([[0, .05, 0], [e[0] * .5, h * .6, e[2] * .5], e], .003, .0025, stemM)); const cl = new T.Group(); cl.position.set(...e); P.add(cl);
        for (let j = 0; j < 22; j++) { const f = new T.Mesh(fg, fm); const u = r() * 6.28, v = r() * 1.25; f.position.set(Math.sin(v) * Math.cos(u) * .038, Math.cos(v) * .032, Math.sin(v) * Math.sin(u) * .038); f.lookAt(f.position.clone().multiplyScalar(3)); f.rotateZ(r() * 6.28); f.scale.setScalar(.8 + r() * .35); cl.add(f); }
        for (let j = 0; j < 5; j++) { const u = r() * 6.28, b = new T.Mesh(bg, bm); b.position.set(Math.cos(u) * .03, -.012 - r() * .01, Math.sin(u) * .03); b.rotation.set(Math.cos(u) * .9, 0, -Math.sin(u) * .9); cl.add(b); } extra.fl.push(cl); } }
    else if (k === 'sunflower') { /* 12-20 루프 37(화분 식물): 해바라기 줄기 — 매끈한 초록 관 → 세로 골 8줄(그림·노멀) + 잔털이 희끗하게(흰 점 결·은빛 sheen), 아래쪽은 살짝 갈색빛 */
      const sfM = (() => { const W = 64, H = 128, c = cnv2(W, H), g = c.getContext('2d'), hc = cnv2(W, H), hg = hc.getContext('2d'), rr = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(737);
        const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#6b6a36'); gr.addColorStop(.25, '#5e8636'); gr.addColorStop(1, '#5c8a35'); g.fillStyle = gr; g.fillRect(0, 0, W, H); hg.fillStyle = '#808080'; hg.fillRect(0, 0, W, H);
        for (let i = 0; i < 8; i++) { const y = (i + .5) * H / 8; for (const [cx, w, col, hv] of [[g, 5, 'rgba(150,185,95,.45)', null], [hg, 7, null, '#d0d0d0']]) { if (col) { cx.fillStyle = col; cx.fillRect(0, y - w / 2, W, w); } else { const hgr = cx.createLinearGradient(0, y - w, 0, y + w); hgr.addColorStop(0, '#808080'); hgr.addColorStop(.5, hv); hgr.addColorStop(1, '#808080'); cx.fillStyle = hgr; cx.fillRect(0, y - w, W, w * 2); } } g.fillStyle = 'rgba(40,70,25,.35)'; g.fillRect(0, y + H / 16 - 1, W, 2); }
        for (let q = 0; q < 900; q++) { g.fillStyle = `rgba(235,240,220,${.25 + rr() * .35})`; g.fillRect(rr() * W, rr() * H, 1, 1 + rr()); }
        return new PM(Object.assign({ map: asTex(c, true, 4, 1), normalMap: LITE ? null : asTex(toNormal(hc, 3), false, 4, 1), normalScale: new T.Vector2(.8, .8), roughness: .75 }, LITE ? {} : { sheen: .9, sheenRoughness: .45, sheenColor: new T.Color(0xdfe8cf) })); })();
      const st = tube([[0, 0, 0], [.01, .35, .01], [-.01, .7, 0], [.02, 1, .03]], .013, .009, sfM); P.add(st); const cv = st.userData.curve;
      /* 12-20 루프 49(화분 식물): 해바라기 곁꽃봉오리 — 위쪽 잎겨드랑이에서 짧은 꽃대로 나온 초록 봉오리 1개(뾰족한 총포 조각 10장이 겹쳐 감쌈, 끝에 노란 꽃잎 살짝) */
      { const p0 = cv.getPointAt(.74), d = [.06, .05, -.035], bd = new T.Group(); P.add(tube([[p0.x, p0.y, p0.z], [p0.x + d[0] * .5, p0.y + d[1] * .7, p0.z + d[2] * .5], [p0.x + d[0], p0.y + d[1], p0.z + d[2]]], .0045, .0035, sfM)); bd.position.set(p0.x + d[0], p0.y + d[1], p0.z + d[2]); bd.rotation.set(-.3, 0, -.6); P.add(bd);
        const bm = new PM(Object.assign({ color: 0x5f8f36, roughness: .55 }, LITE ? {} : { sheen: .6, sheenColor: new T.Color(0xd8e6c0) })), cg = new T.ConeGeometry(.007, .03, 4); cg.translate(0, .015, 0); const core = new T.Mesh(new T.SphereGeometry(.015, 10, 8), bm); core.scale.set(1, .8, 1); core.position.y = .008; bd.add(core);
        for (let q = 0; q < 10; q++) { const c = new T.Mesh(cg, bm), a = q / 10 * 6.283 + (q % 2) * .3; c.position.set(Math.cos(a) * .011, .002 + (q % 2) * .004, Math.sin(a) * .011); c.rotation.set(Math.sin(a) * (.35 + (q % 2) * .2), 0, -Math.cos(a) * (.35 + (q % 2) * .2)); c.scale.z = .35; bd.add(c); }
        const tip = new T.Mesh(new T.SphereGeometry(.006, 8, 6), new T.MeshStandardMaterial({ color: 0xe8b52a, roughness: .6 })); tip.position.y = .022; bd.add(tip); }
      /* 12-20 루프 27(화분 식물): 해바라기 잎 — 줄기에 바로 붙은 잎 9장 → 잎자루(아래는 길고 위는 짧음)로 어긋나게 달려 잎자루 끝에서 처짐, 아래 잎은 크고 넓게, 위로 갈수록 작고 서며, 맨 아래 잎 2장은 누렇게 지는 중 + 잎자루 붙는 곳 마디 */
      const yel = new PM(Object.assign({ map: mats[0].map, alphaTest: .45, side: T.DoubleSide, color: 0xa89a45, roughness: .7 }, LITE ? {} : { sheen: .3, sheenRoughness: .6, sheenColor: new T.Color(0xd8d0a0) }));
      for (let i = 0; i < 11; i++) { const u = .07 + i * .078, p0 = cv.getPointAt(u), a = i * 2.4 + r() * .2, pl = .09 - u * .06, tl = .7 + u * .25, e = [p0.x + Math.sin(a) * Math.sin(tl) * pl, p0.y + Math.cos(tl) * pl, p0.z + Math.cos(a) * Math.sin(tl) * pl];
        P.add(tube([[p0.x, p0.y, p0.z], [(p0.x + e[0]) / 2, (p0.y + e[1]) / 2 + .012, (p0.z + e[2]) / 2], e], .0032, .0022, stemM)); const kn = new T.Mesh(new T.SphereGeometry(.0075, 8, 6), stemM); kn.position.copy(p0); P.add(kn);
        const pv = leaf(leafGeo(.16, .2, .12, .3), P, e, a, 1.25 - u * .45 + r() * .15, (1.1 - u * .55) * (.9 + r() * .15), (r() - .5) * .4); if (i < 2) pv.children[0].children[0].material = yel; }
      const top = cv.getPointAt(1), hd = new T.Group(); hd.position.copy(top); hd.rotation.set(-.3, Math.PI, 0); P.add(hd); /* 12-20 루프 5: 꽃 얼굴이 방(보는 사람) 쪽을 보게 */
      /* 12-20 루프 5(화분 식물): 해바라기 머리 — 납작한 원통 → 볼록한 꽃판(256px 해바라기 씨 나선: 가운데 초록빛→갈색→바깥 노란 작은 꽃 테 + 씨 오돌토돌 노멀), 뒤쪽 뾰족한 초록 꽃받침 2겹, 꽃잎 결·끝 갈라짐·솜털 광택, 꽃잎 3겹 */
      const DS = LITE ? 128 : 256, dc = cnv2(DS, DS), dg = dc.getContext('2d'), hc = cnv2(DS, DS), hg = hc.getContext('2d'), c0 = DS / 2; dg.fillStyle = '#2a1708'; dg.fillRect(0, 0, DS, DS); hg.fillStyle = '#000'; hg.fillRect(0, 0, DS, DS);
      for (let q = 0; q < (LITE ? 700 : 1500); q++) { const a = q * 2.39996, f = Math.sqrt(q / (LITE ? 700 : 1500)), rr2 = f * DS * .49, x = c0 + Math.cos(a) * rr2, y = c0 + Math.sin(a) * rr2, sz = DS * (.006 + f * .007);
        dg.fillStyle = f < .25 ? (q % 2 ? '#4a4a1c' : '#36361a') : f > .88 ? (q % 2 ? '#d89a18' : '#b87a10') : (q % 3 ? '#4a2a10' : q % 2 ? '#2a1608' : '#5e3816'); dg.beginPath(); dg.arc(x, y, sz, 0, 7); dg.fill();
        const gr = hg.createRadialGradient(x, y, 0, x, y, sz * 1.1); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); hg.fillStyle = gr; hg.beginPath(); hg.arc(x, y, sz * 1.1, 0, 7); hg.fill(); }
      const tD = asTex(dc, true), dGeo = new T.SphereGeometry(.13, 40, 10, 0, Math.PI * 2, 0, .58); dGeo.rotateX(Math.PI / 2); { const pa = dGeo.attributes.position, uv = dGeo.attributes.uv; for (let q = 0; q < pa.count; q++) { const x = pa.getX(q), y = pa.getY(q); pa.setZ(q, (pa.getZ(q) - .13 * Math.cos(.58)) * .45); uv.setXY(q, .5 + x / (.13 * Math.sin(.58)) / 2 * .98, .5 + y / (.13 * Math.sin(.58)) / 2 * .98); } dGeo.computeVertexNormals(); }
      const disc = new T.Mesh(dGeo, new PM(Object.assign({ map: tD, roughness: .85, normalMap: LITE ? null : asTex(toNormal(hc, 3)), normalScale: new T.Vector2(.9, .9) }, LITE ? {} : { sheen: .3, sheenColor: new T.Color(0x8a6a30) }))); disc.position.z = .008; hd.add(disc);
      { const back = new T.Mesh(new T.SphereGeometry(.072, 24, 8, 0, Math.PI * 2, 0, 1.1), new T.MeshStandardMaterial({ color: 0x4d7a2a, roughness: .8 })); back.rotation.x = -Math.PI / 2; back.scale.set(1, 1, .45); back.position.z = .004; hd.add(back);
        const bm = new PM(Object.assign({ color: 0x4f7f2b, roughness: .65, side: T.DoubleSide }, LITE ? {} : { sheen: .5, sheenColor: new T.Color(0xb8d49a) })), bg = leafGeo(.026, .05, .2, -.15); for (let ring = 0; ring < 2; ring++) for (let q = 0; q < 16; q++) { const a = (q + ring * .5) / 16 * Math.PI * 2, b = new T.Mesh(bg, bm); b.position.set(Math.cos(a) * .055, Math.sin(a) * .055, -.012 - ring * .006); b.rotation.z = a - Math.PI / 2; b.rotation.x = .5 + ring * .35; hd.add(b); } }
      const tP = cvT(LITE ? 64 : 128, LITE ? 192 : 384, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#d8920c'); gr.addColorStop(.35, '#f6b81c'); gr.addColorStop(1, '#ffd640'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, h); g.bezierCurveTo(w * 1.02, h * .72, w * .96, h * .1, w * .62, h * .02); g.lineTo(w / 2, h * .05); g.lineTo(w * .38, h * .02); g.bezierCurveTo(w * .04, h * .1, -w * .02, h * .72, w / 2, h); g.fill();
        g.globalCompositeOperation = 'source-atop'; for (let x = -6; x <= 6; x++) { g.strokeStyle = `rgba(150,80,0,${.18 + Math.random() * .14})`; g.lineWidth = w / 90; g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + x * w * .05, h * .5, w / 2 + x * w * .065, h * .04); g.stroke(); } g.strokeStyle = 'rgba(255,240,170,.35)'; g.lineWidth = w / 50; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, h * .1); g.stroke(); });
      const pm = new PM(Object.assign({ map: tP, alphaTest: .4, side: T.DoubleSide, roughness: .55 }, LITE ? {} : { sheen: .55, sheenRoughness: .45, sheenColor: new T.Color(0xffe07a) })), pg = leafGeo(.042, .11, .2, -.12);
      for (let ring = 0; ring < 3; ring++) for (let q = 0; q < 18; q++) { const pt = new T.Mesh(pg, pm); const a = (q + ring / 3) / 18 * Math.PI * 2 + (r() - .5) * .08; pt.position.set(Math.cos(a) * .066, Math.sin(a) * .066, .01 - ring * .005); pt.rotation.z = a - Math.PI / 2 + (r() - .5) * .12; pt.rotation.x = -.1 - ring * .14 - r() * .08; pt.scale.setScalar(.92 + r() * .16 - ring * .04); hd.add(pt); }
      const bud = new T.Mesh(new T.SphereGeometry(.04, 14, 10), new T.MeshStandardMaterial({ color: 0x4f7f2b, roughness: .7 })); bud.position.copy(top); bud.scale.set(1, .8, 1); P.add(bud); extra.fl.push(hd); extra.bud = bud; }
    P.position.y = .195 + .214; return { P, leaves, mat, mats, base, extra, k };
  }
  const YEL = new T.Color(0xc8b24a), BRN = new T.Color(0x7d5a30), DED = new T.Color(0x5e4a33), cT = new T.Color();
  const WET = new T.Color(0x9a8f88), DRY = new T.Color(0xffffff);
  function paint(i) { const pt = pots[i], q = S.p[i]; { const d = q ? Math.max(0, day() - q.w) : 9, wt = q && !q.dead ? (d === 0 ? 1 : d === 1 ? .55 : d === 2 ? .2 : 0) : 0; pt.sm.color.copy(DRY).lerp(WET, wt); { const w = pt.g.userData.wat; if (w) { w.visible = wt > .3; w.material.opacity = wt * .75; w.scale.setScalar(.985 + wt * .015); } } pt.sm.roughness = .95 - wt * .45; if (pt.sm.clearcoat !== undefined) { pt.sm.clearcoat = wt * .35; pt.sm.clearcoatRoughness = .5; } } if (pt.plant && (!q || pt.plant.k !== q.k || pt.plant.seed !== q.t0)) { pt.g.remove(pt.plant.P); pt.plant.P.traverse(m => { if (m.geometry && ![...LGc.values()].includes(m.geometry)) m.geometry.dispose(); }); pt.plant = null; }
    if (!q) return; if (!pt.plant) { pt.plant = build(q.k, q.t0 + i); pt.plant.seed = q.t0; pt.g.add(pt.plant.P); }
    const s = st(q), p = pt.plant, gr = grow(q), sc = (.35 + .95 * gr) * (s.dead ? .92 : 1) * ({ sunflower: .85, olive: 1.1, rubber: 1.1, stuckyi: 1.05 }[p.k] || 1.15); p.P.scale.setScalar(sc);
    /* 색: 건강 1 초록 → .6 노랑 섞임 → 0 갈색 */
    if (s.dead) cT.copy(DED); else if (s.h > .6) cT.copy(p.base).lerp(YEL, (1 - s.h) / .4 * .35); else cT.copy(p.base).lerp(YEL, .35 + (.6 - s.h) / .6 * .3).lerp(BRN, (.6 - s.h) / .6 * .8);
    if (p.r0 === undefined) { p.r0 = p.mat.roughness; p.cc0 = p.mat.clearcoat || 0; } for (const m of p.mats) { m.color.copy(cT).multiply(m.userData.v); m.roughness = Math.min(1, p.r0 + (1 - s.h) * .35); if (m.clearcoat !== undefined) m.clearcoat = p.cc0 * s.h; } if (p.extra.tint) p.extra.tint.color.copy(cT);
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
  const status = q => { const s = st(q); if (s.dead) return ['죽었어요 🥀 — 물을 너무 오래 못 받았어요', '#7a5a32']; if (s.d === 0) return ['오늘 물을 먹었어요 · 싱싱해요', '#3d8a4f']; if (s.d === 1) return ['목이 말라요 — 오늘 물을 주세요', '#2f7fd0'];
    if (s.ge > 0) return ['물을 ' + s.L + '일 못 받아서 물 준 날이 줄고 있어요 (' + s.ge + '일 남음)', '#b5932c']; const left = s.W - s.z; return ['시들시들해요 — ' + left + '일 안에 물을 안 주면 죽어요!', left <= Math.max(1, s.W / 3) ? '#b2452f' : '#c77a22']; };
  function open(i) { if (i != null) sel = i; if (!panel) { panel = guard(document.createElement('div')); panel.id = 'vrPanel'; document.body.append(panel); } render(); }
  function close() { if (panel) panel.remove(); panel = null; sel = -1; }
  function render() { if (!panel) return; const today = day();
    let h = `<h3>🌱 ${guest ? '이웃의 베란다' : '우리 집 베란다'}</h3>${table ? '' : '<p class="sub" style="color:#b2452f">화분 테이블을 치워서 화분이 안 보여요. [전체 보기 → 인테리어]에서 \'화분 테이블\'을 다시 놓으면 돌아와요.</p>'}<p class="sub">${guest ? '집주인이 키우는 식물이에요.' : '하루에 한 번 물을 주면 물 준 날이 늘며 자라요. 물을 안 주면 물 준 날이 하루씩 줄고, 0이 되면 시들시들하다 죽어요(오래 자라는 식물일수록 오래 버텨요).'}</p>`;
    S.p.forEach((q, i) => { const P = q && PLANTS.find(p => p.k === q.k);
      if (!q) { h += `<div class="vrS${sel === i ? ' on' : ''}" data-i="${i}"><div class="em">🪹</div><div class="tx"><b>${i + 1}번 화분 · 비어 있어요</b><small>${guest ? '' : '식물을 골라 심어 보세요'}</small></div>${guest ? '' : `<button data-plant="${i}">심기</button>`}</div>`; return; }
      const s = st(q), [t, c] = status(q), g = s.ge, FL = FULL(q.k);
      h += `<div class="vrS${sel === i ? ' on' : ''}" data-i="${i}"><div class="em">${s.dead ? '🥀' : P.e}</div><div class="tx"><b>${P.n} · ${s.dead ? '죽음' : STN[s.s]}</b><small style="color:${c}">${t}</small>
        <div class="vrBar" title="자람 ${g}/${FL}일"><i style="width:${g / FL * 100}%;background:#6aa84f"></i></div><div class="vrBar" title="물기"><i style="width:${s.h * 100}%;background:${c}"></i></div><small>물 준 날 ${s.ge}일 / 다 자라려면 ${FL}일${s.ge >= FL ? ' · 다 자랐어요' : ' · ' + (FL - s.ge) + '일 더'} · 심은 지 ${today - q.t0 + 1}일째</small></div>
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
  function water(i) { const q = S.p[i]; if (!q || st(q).dead || q.w === day()) return; const s0 = st(q), was = s0.ge === 0 && s0.L > 0 ? 9 : 0, g0 = s0.ge; q.g = Math.min(FULL(q.k), g0 + 1); q.w = day(); save(); paint(i); render(); paintBtn(); splash(i);
    const P = PLANTS.find(p => p.k === q.k), s = stageOf(q.g, q.k); toast(was >= 9 ? `💧 ${jo(P.n, '이', '가')} 다시 살아나요!` : s !== stageOf(g0, q.k) ? `🎉 ${jo(P.n, '이', '가')} '${STN[s]}' 단계가 됐어요!` : `💧 ${P.n}에 물을 줬어요`); }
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
  let lastDay = day(); setInterval(() => { if (day() !== lastDay) { lastDay = day(); for (const q of S.p) if (q && !q.dead && st(q).dead) q.dead = 1; save(); paintAll(); paintBtn(); render(); } }, 60000);
  /* 다른 기기에서 받은 내용(homesync)이 나중에 들어오면 다시 읽기 */
  addEventListener('storage', e => { if (e.key === KEY) { S = load(); paintAll(); paintBtn(); render(); } });
  window.__veranda = { get S() { return S; }, open, water, paintAll, pots, day, st, setDay: (i, d) => { const q = S.p[i]; if (q) { q.w -= d; q.t0 -= d; save(); paintAll(); paintBtn(); render(); } } };
}
