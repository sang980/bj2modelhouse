/* 공용부 — 55A·55B·55C·56T 공용
   현관문을 열고 나가면: 우리 층 엘리베이터 홀 → 호출 버튼 → 엘리베이터(층 버튼판·열림/닫힘) → 1층 로비 → 공동현관 '자동문 열림' 버튼 → 밖으로 걸어 나가면 단지 걷기(danji.html?walk=)
   실내 화면 위에 따로 그림(실내 그리기는 잠시 멈춤). 우리 집 문을 누르면 다시 집 안으로. */
const L4 = (lo, hi) => ({ 1: [lo, hi], 2: [lo, hi], 3: [lo, hi], 4: [lo, hi] }), L2 = (lo, hi) => ({ 1: [lo, hi], 2: [lo, hi] });
const UNITS = { /* 동·호배치도(danji.html과 같은 표): 라인별 [최저층, 최고층], 테라스층 T{k}: 라인 */
  101: { L: L4(1, 11) }, 102: { L: L4(1, 11) }, 103: { L: L2(1, 12) },
  104: { L: L4(1, 10), T: { 1: [1, 2, 3, 4] } }, 105: { L: L4(1, 10), T: { 1: [1, 2, 3, 4] } },
  106: { L: L2(1, 10) }, 107: { L: L2(1, 10) }, 108: { L: L2(1, 8), T: { 1: [1, 2] } },
  109: { L: { 1: [1, 10], 2: [1, 10], 3: [1, 10], 4: [2, 10] }, T: { 1: [1, 2] } },
  110: { L: { 1: [1, 9], 2: [1, 9], 3: [1, 13], 4: [2, 13] }, T: { 1: [1, 2] } },
  111: { L: { 1: [1, 10], 2: [1, 10], 3: [1, 13], 4: [2, 13] }, T: { 1: [2] } },
  112: { L: { 1: [1, 10], 2: [1, 10], 3: [1, 13], 4: [2, 13] }, T: { 1: [2], 2: [2] } },
  113: { L: { 1: [1, 12], 2: [2, 12], 3: [2, 14], 4: [1, 14] }, T: { 1: [1] } },
  114: { L: { 1: [2, 17], 2: [1, 17] } }, 115: { L: L4(1, 18) },
  116: { L: { 1: [4, 17], 2: [4, 17], 3: [3, 16], 4: [3, 16] } },
  117: { L: { 1: [2, 15], 2: [1, 15] } }, 118: { L: L2(1, 11) }, 119: { L: L4(1, 11) },
  120: { L: L2(1, 15), T: { 1: [1, 2] } }, 121: { L: L4(1, 15), T: { 1: [1, 2, 3, 4], 2: [1, 2, 3, 4] } },
  122: { L: L4(1, 10), T: { 1: [1, 2, 3, 4], 2: [1, 2, 3, 4] } },
};
const DEF = { '55a': '101-501', '55b': '109-503', '55c': '112-501', '56t': '104-T101' }; /* 동·호 없이 타입만 연 화면: 그 타입이 있는 대표 세대 */
const pad = n => String(n).padStart(2, '0');

export function initLobby(o) {
  if (window.__lobby) return window.__lobby;
  const T = o.THREE, isTouch = !!o.isTouch, TYPE = (o.type || '55a').toUpperCase();
  const HOME = o.home || DEF[o.type] || '101-501';
  const m = /^(\d{3})-(T?)(\d{3,4})$/i.exec(HOME) || [0, '101', '', '501'];
  const DONG = +m[1], U = UNITS[DONG] || { L: L4(1, 10) }, isT = !!m[2], num = +m[3], LINE = num % 100, LV = Math.floor(num / 100);
  const TN = U.T ? Object.keys(U.T).length : 0;
  const HOMEF = isT ? -(TN - LV + 1) : LV; /* 테라스 T1(가장 낮은 층) = B{TN} */
  const PAIR = LINE % 2 ? LINE + 1 : LINE - 1; /* 같은 코어(엘리베이터)를 쓰는 옆 라인 */
  const lr = l => U.L[l] || null;
  const TOP = Math.max(...[LINE, PAIR].map(l => (lr(l) || [0, 0])[1]), isT ? 1 : HOMEF, 1);
  const FLOORS = []; for (let k = TN; k >= 1; k--) FLOORS.push(-k); for (let f = 1; f <= TOP; f++) FLOORS.push(f);
  const flName = f => f < 0 ? 'B' + (-f) : String(f);
  const hoName = (f, l) => (f < 0 ? 'B' + (-f) : String(f)) + pad(l);
  const hasUnit = (f, l) => { if (f < 0) { const k = TN + f + 1, a = U.T && U.T[k]; return !!(a && a.includes(l)); } const r = lr(l); return !!(r && f >= r[0] && f <= r[1]); };
  const OWN_LEFT = LINE % 2 === 1; /* 홀수 라인(좌측 현관 세대) 문은 홀 왼쪽 */

  let api = null, R = null;
  function open() { if (R) return; R = build(); }
  function close() { if (!R) return; R.dispose(); R = null; }
  api = { open, close, get on() { return !!R; } };
  window.__lobby = api;
  window.__goOut = () => { if (!R) open(); };

  function build() {
    window.__lobbyOn = true;
    /* ───── 화면(실내 화면 위에 덮음) ───── */
    const wrap = document.createElement('div'); wrap.id = 'lbWrap';
    wrap.innerHTML = `<style>
#lbWrap{position:fixed;inset:0;z-index:3000;background:#000;font-family:system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;user-select:none;-webkit-user-select:none;touch-action:none}
#lbWrap canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#lbTop{position:absolute;left:50%;top:max(12px,env(safe-area-inset-top,0px));transform:translateX(-50%);background:rgba(20,22,26,.72);color:#fff;border-radius:14px;padding:9px 16px 10px;text-align:center;max-width:min(92vw,560px);backdrop-filter:blur(6px);pointer-events:none}
#lbTop b{display:block;font-size:15px;font-weight:700;letter-spacing:-.2px}
#lbTop span{display:block;font-size:13px;opacity:.88;margin-top:3px;line-height:1.4}
#lbHome{position:absolute;right:max(12px,env(safe-area-inset-right,0px));top:max(12px,env(safe-area-inset-top,0px));border:0;border-radius:12px;background:#fff;color:#1d1f23;font:600 13px/1 inherit;padding:10px 13px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
#lbHelp{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);color:#fff;font-size:12px;background:rgba(20,22,26,.55);padding:6px 12px;border-radius:10px;pointer-events:none;white-space:nowrap}
#lbTip{position:absolute;display:none;transform:translate(-50%,-140%);background:rgba(20,22,26,.85);color:#fff;font-size:13px;font-weight:600;padding:6px 10px;border-radius:9px;pointer-events:none;white-space:nowrap}
#lbJoy{position:absolute;left:max(24px,calc(env(safe-area-inset-left,0px) + 16px));bottom:calc(46px + env(safe-area-inset-bottom,0px));width:120px;height:120px;border-radius:50%;background:rgba(250,250,250,.22);border:1.5px solid rgba(255,255,255,.5);display:none}
#lbJoy i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.9);box-shadow:0 4px 14px rgba(0,0,0,.2)}
#lbFade{position:absolute;inset:0;background:#000;opacity:1;transition:opacity .45s;pointer-events:none}
#lbAim{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:rgba(255,255,255,.75);box-shadow:0 0 0 1px rgba(0,0,0,.25);pointer-events:none}
</style><canvas></canvas><div id="lbAim"></div><div id="lbTop"><b></b><span></span></div><button id="lbHome" type="button">집으로 돌아가기</button><div id="lbHelp"></div><div id="lbTip"></div><div id="lbJoy"><i></i></div><div id="lbFade"></div>`;
    document.body.appendChild(wrap);
    const canvas = wrap.querySelector('canvas'), $ = s => wrap.querySelector(s);
    const tTitle = $('#lbTop b'), tGuide = $('#lbTop span'), tip = $('#lbTip'), fade = $('#lbFade'), joy = $('#lbJoy'), knob = joy.firstElementChild;
    $('#lbHelp').textContent = isTouch ? '왼쪽 원으로 이동 · 화면을 끌어 둘러보기 · 버튼을 톡 눌러 누르기' : 'W·A·S·D / 방향키로 이동 · 끌어서 둘러보기 · 버튼은 클릭 또는 E';
    if (isTouch) joy.style.display = 'block';

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isTouch ? 1.75 : 2));
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    const scene = new T.Scene(); scene.background = new T.Color(0x0d0f12);
    const camera = new T.PerspectiveCamera(isTouch && innerWidth < innerHeight ? 78 : 66, innerWidth / innerHeight, .05, 400); camera.rotation.order = 'YXZ';
    const disposables = [];
    const keep = x => { disposables.push(x); return x; };
    import('three/addons/environments/RoomEnvironment.js').then(({ RoomEnvironment }) => { if (!R) return; const pm = new T.PMREMGenerator(renderer); const env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); keep(env); scene.environment = env; scene.environmentIntensity = .55; }).catch(() => {});

    /* ───── 재질(캔버스 텍스처) ───── */
    const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const tex = (c, rx = 1, ry = 1, srgb = true) => { const t = keep(new T.CanvasTexture(c)); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stone = (base, vein, joint, tw, th, W = 1024, H = 1024) => { const c = cnv(W, H), q = c.getContext('2d'); q.fillStyle = base; q.fillRect(0, 0, W, H);
      for (let i = 0; i < 9000; i++) { const a = rnd() * .05; q.fillStyle = rnd() < .5 ? `rgba(255,255,255,${a})` : `rgba(90,80,70,${a})`; q.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 3); }
      q.strokeStyle = vein; q.lineWidth = 1.2; for (let v = 0; v < 7; v++) { q.globalAlpha = .12 + rnd() * .14; q.beginPath(); let x = rnd() * W, y = rnd() * H; q.moveTo(x, y); for (let s = 0; s < 14; s++) { x += (rnd() - .3) * 90; y += (rnd() - .5) * 70; q.lineTo(x, y); } q.stroke(); } q.globalAlpha = 1;
      q.fillStyle = joint; for (let x = 0; x <= W; x += W / tw) q.fillRect(x - 1.5, 0, 3, H); for (let y = 0; y <= H; y += H / th) q.fillRect(0, y - 1.5, W, 3); return c; };
    const M = {
      floor: new T.MeshStandardMaterial({ color: 0xd0cbc2, map: tex(stone('#d9d4cb', '#9d958a', 'rgba(120,112,102,.55)', 2, 2), 1 / 1.2, 1 / 1.2), roughness: .2, metalness: 0 }),
      lobbyFloor: new T.MeshStandardMaterial({ color: 0xc4beb4, map: tex(stone('#cfc9bf', '#8f877b', 'rgba(100,94,86,.6)', 1, 2), 1 / 1.2, 1 / .6), roughness: .16, metalness: 0 }),
      paint: new T.MeshStandardMaterial({ color: 0xeeebe5, roughness: .92 }),
      wallStone: new T.MeshStandardMaterial({ map: tex(stone('#c9c2b6', '#a49b8e', 'rgba(90,84,76,.5)', 2, 4), 1 / 1.2, 1 / 1.2), roughness: .45 }),
      ceil: new T.MeshStandardMaterial({ color: 0xf6f5f2, roughness: .95, emissive: 0x6b6a66 }),
      base: new T.MeshStandardMaterial({ color: 0x3b3833, roughness: .5 }),
      ss: (() => { const c = cnv(256, 512), q = c.getContext('2d'); q.fillStyle = '#d3d6da'; q.fillRect(0, 0, 256, 512); for (let x = 0; x < 256; x++) { q.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '60,64,70'},${.02 + rnd() * .06})`; q.fillRect(x, 0, 1, 512); } return new T.MeshStandardMaterial({ map: tex(c, 2, 1), color: 0xffffff, metalness: .55, roughness: .3, envMapIntensity: 1.6 }); })(),
      ssDark: new T.MeshStandardMaterial({ color: 0x8a8e94, metalness: .6, roughness: .32, envMapIntensity: 1.4 }),
      doorDk: new T.MeshStandardMaterial({ color: 0x2e3035, metalness: .45, roughness: .42 }),
      frame: new T.MeshStandardMaterial({ color: 0x3a3d42, metalness: .6, roughness: .38 }),
      chrome: new T.MeshStandardMaterial({ color: 0xdfe2e6, metalness: 1, roughness: .12, envMapIntensity: 1.6 }),
      black: new T.MeshStandardMaterial({ color: 0x141518, metalness: .2, roughness: .3 }),
      mirror: new T.MeshStandardMaterial({ color: 0xc9d0d6, metalness: 1, roughness: .04 }),
      glass: new T.MeshPhysicalMaterial({ color: 0xdcecef, metalness: 0, roughness: .03, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide }),
      grey: new T.MeshStandardMaterial({ color: 0x8d9096, metalness: .35, roughness: .5 }),
      light: new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e2, emissiveIntensity: 1.6 }),
      sky: new T.MeshBasicMaterial({ color: 0xdfeaf2 }),
      red: new T.MeshStandardMaterial({ color: 0xb3261e, roughness: .45 }),
      green: new T.MeshStandardMaterial({ color: 0x1f8a4c, emissive: 0x19a35a, emissiveIntensity: .9 }),
      wood: new T.MeshStandardMaterial({ color: 0x8a6a4a, roughness: .6 }),
      paver: new T.MeshStandardMaterial({ map: tex(stone('#a9a49c', '#8a847b', 'rgba(70,66,60,.6)', 4, 8, 512, 512), 1 / 1.2, 1 / 1.2), roughness: .85 }),
      grass: new T.MeshStandardMaterial({ color: 0x5f7d45, roughness: .95 }),
      hedge: new T.MeshStandardMaterial({ color: 0x3f6232, roughness: .9 }),
    };
    Object.values(M).forEach(keep);
    const labelTex = (lines, w, h, { bg = '#ffffff', fg = '#1d1f23', font = 'bold', size = .6, border = null } = {}) => { const c = cnv(w, h), q = c.getContext('2d'); q.fillStyle = bg; q.fillRect(0, 0, w, h); if (border) { q.strokeStyle = border; q.lineWidth = Math.max(2, h * .04); q.strokeRect(q.lineWidth / 2, q.lineWidth / 2, w - q.lineWidth, h - q.lineWidth); }
      q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; const L = Array.isArray(lines) ? lines : [lines], fs = h * size / L.length; L.forEach((s, i) => { q.font = `${font} ${fs}px system-ui, 'Malgun Gothic', sans-serif`; q.fillText(s, w / 2, h * (i + .5) / L.length); }); const t = tex(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; };

    /* ───── 도형 도우미 ───── */
    const BXc = new Map(); const BX = (w, h, d) => { const k = w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3); if (!BXc.has(k)) BXc.set(k, keep(new T.BoxGeometry(w, h, d))); return BXc.get(k); };
    const box = (w, h, d, mat, x, y, z, par) => { const o = new T.Mesh(BX(w, h, d), mat); o.position.set(x, y, z); par.add(o); return o; };
    const span = (x0, x1, y0, y1, z0, z1, mat, par) => box(x1 - x0, y1 - y0, z1 - z0, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, par);
    const plane = (w, h, mat, x, y, z, ry, par) => { const o = new T.Mesh(keep(new T.PlaneGeometry(w, h)), mat); o.position.set(x, y, z); o.rotation.y = ry; par.add(o); return o; };
    const uvFix = (mesh, sx, sy) => { const uv = mesh.geometry.attributes.uv; const g = mesh.geometry.clone(); keep(g); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; mesh.updateMatrixWorld(); const s = new T.Vector3(); mesh.getWorldScale(s);
      for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const x = p.getX(i) + mesh.position.x, y = p.getY(i) + mesh.position.y, z = p.getZ(i) + mesh.position.z; if (ay > .5) u.setXY(i, x * sx, z * sy); else if (ax > .5) u.setXY(i, z * sx, y * sy); else u.setXY(i, x * sx, y * sy); } mesh.geometry = g; void uv; return mesh; }; /* 벽·바닥 무늬가 늘어나지 않게 실제 치수(m)로 UV */
    const wbox = (x0, x1, y0, y1, z0, z1, mat, par) => uvFix(span(x0, x1, y0, y1, z0, z1, mat, par), 1, 1);

    /* 상호작용: userData.act(누르면 실행), userData.tip(말풍선) */
    const acts = [];
    const actOn = (obj, tipTxt, fn) => { obj.traverse(c => { c.userData.act = fn; c.userData.tip = tipTxt; }); acts.push(obj); return obj; };

    const HW = 3.2, HALL_D = 2.6, LOBBY_D = 7, CAR_W = .8, CAR_D = 1.5, EL = .5, WT = .15;
    const shared = new T.Group(), hallG = new T.Group(), lobbyG = new T.Group(), carG = new T.Group(); scene.add(shared, hallG, lobbyG, carG);

    /* ───── 조명: 개수를 바꾸지 않고(셰이더 다시 컴파일 방지) 세기만 바꿈 ───── */
    const hemi = new T.HemisphereLight(0xffffff, 0xcfc6b8, .9); scene.add(hemi);
    const PL = (x, y, z, i, par = scene) => { const l = new T.PointLight(0xfff0dc, i, 9, 2); l.position.set(x, y, z); par.add(l); return l; };
    const lHall = [PL(-1.6, 2.25, -1.3, 4.2), PL(1.6, 2.25, -1.3, 4.2)], lLob = [PL(0, 2.65, -1.6, 5), PL(0, 2.65, -4.2, 5), PL(0, 2.65, -6.2, 4)], lCar = PL(0, 2.15, .75, 3.6);
    const sun = new T.DirectionalLight(0xfff3e0, 2.2); sun.position.set(-8, 14, -20); scene.add(sun);
    const downlight = (x, y, z, par) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); const r = new T.Mesh(keep(new T.CylinderGeometry(.085, .085, .012, 32)), M.chrome); g.add(r); const d = new T.Mesh(keep(new T.CylinderGeometry(.068, .068, .014, 32)), M.light); g.add(d); return g; };

    /* ───── 공용: 엘리베이터 벽(z −0.15~0, 홀·로비 둘 다 이 벽을 씀) ───── */
    wbox(-HW, -EL - .08, 0, 2.8, -WT, 0, M.wallStone, shared); wbox(EL + .08, HW, 0, 2.8, -WT, 0, M.wallStone, shared); wbox(-EL - .08, EL + .08, 2.18, 2.8, -WT, 0, M.wallStone, shared);
    /* 엘리베이터 문틀(스테인리스, 홀 쪽) */
    span(-EL - .08, -EL, 0, 2.18, -WT - .02, -WT + .03, M.ss, shared); span(EL, EL + .08, 0, 2.18, -WT - .02, -WT + .03, M.ss, shared); span(-EL - .08, EL + .08, 2.1, 2.18, -WT - .02, -WT + .03, M.ss, shared);
    span(-EL - .08, EL + .08, 0, .012, -WT - .06, .02, M.ssDark, shared); /* 문턱 레일 */
    /* 문짝 2(가운데 열림) — 열리면 벽 속(두께 안)으로 */
    const leafL = span(-EL, 0, 0, 2.1, -.1, -.065, M.ss, shared), leafR = span(0, EL, 0, 2.1, -.1, -.065, M.ss, shared);
    const leafL2 = span(-EL, 0, 0, 2.1, .02, .05, M.ss, shared), leafR2 = span(0, EL, 0, 2.1, .02, .05, M.ss, shared); /* 카 문(안쪽) */
    let doorV = 0; const setDoor = v => { doorV = v; const s = v * EL; leafL.position.x = -EL / 2 - s; leafR.position.x = EL / 2 + s; leafL2.position.x = -EL / 2 - s; leafR2.position.x = EL / 2 + s; };
    /* 문 위 층 표시(홀 쪽) */
    const indC = cnv(256, 96), indQ = indC.getContext('2d'), indT = tex(indC); indT.wrapS = indT.wrapT = T.ClampToEdgeWrapping;
    const indM = keep(new T.MeshBasicMaterial({ map: indT, toneMapped: false }));
    span(-.23, .23, 2.19, 2.375, -WT - .03, -WT, M.black, shared); plane(.42, .155, indM, 0, 2.2825, -WT - .033, Math.PI, shared); /* 12-07 사용자: 층수 표시가 홀 천장(2.4m)에 묻혀 안 보임 → 문틀 위~천장 아래로 내리고 키움 */
    /* 호출 버튼(문 오른쪽) */
    const callG = new T.Group(); callG.position.set(EL + .32, 1.12, -WT - .005); shared.add(callG);
    { const p = new T.Mesh(BX(.1, .2, .012), M.ss); p.position.z = .004; callG.add(p); }
    const btnGeo = keep(new T.CylinderGeometry(.019, .019, .012, 32)); btnGeo.rotateX(Math.PI / 2);
    const mkBtnMat = (lbl, rot = Math.PI / 2) => { const c = cnv(64, 64), q = c.getContext('2d'); q.fillStyle = '#d9dcdf'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#2a2d31'; q.font = `bold ${lbl.length > 2 ? 18 : lbl.length > 1 ? 26 : 34}px system-ui, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(lbl, 32, 34); const t = tex(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.center.set(.5, .5); t.rotation = rot; return keep(new T.MeshStandardMaterial({ map: t, metalness: .3, roughness: .35, emissive: 0xff8a1c, emissiveIntensity: 0, emissiveMap: null })); };
    const mkBtn = (lbl, x, y, par, face = -1) => { const mt = mkBtnMat(lbl, Math.PI / 2), b = new T.Mesh(btnGeo, [M.chrome, mt, mt]); b.position.set(x, y, face < 0 ? -.008 : 0); if (face < 0) b.rotation.y = Math.PI; par.add(b); const ring = new T.Mesh(keep(new T.TorusGeometry(.021, .003, 8, 32)), M.chrome); ring.position.set(x, y, face < 0 ? -.012 : -.002); par.add(ring); b.userData.lit = v => { mt.emissiveIntensity = v ? .9 : 0; mt.color.set(v ? 0xffd3a0 : 0xffffff); }; return b; };
    /* 버튼 면 방향: 원기둥을 x축으로 돌리면 윗면(+y)이 +z → 홀 쪽(−z)을 보게 180° */
    const callUp = mkBtn('▲', 0, .045, callG), callDn = mkBtn('▼', 0, -.045, callG);
    const callAct = () => callElevator();
    actOn(callUp, '엘리베이터 부르기', callAct); actOn(callDn, '엘리베이터 부르기', callAct);

    /* ───── 엘리베이터 카(z 0~1.5) ───── */
    wbox(-CAR_W - .05, -CAR_W, 0, 2.3, 0, CAR_D, M.ss, carG); wbox(CAR_W, CAR_W + .05, 0, 2.3, 0, CAR_D, M.ss, carG); wbox(-CAR_W, CAR_W, 0, 2.3, CAR_D, CAR_D + .05, M.ss, carG);
    span(-CAR_W, -EL, 0, 2.3, .05, .1, M.ss, carG); span(EL, CAR_W, 0, 2.3, .05, .1, M.ss, carG); span(-EL, EL, 2.1, 2.3, .05, .1, M.ss, carG);
    span(-CAR_W, CAR_W, -.01, 0, 0, CAR_D, keep(new T.MeshStandardMaterial({ color: 0x4a4744, roughness: .55 })), carG); /* 바닥(짙은 석재 무늬 대신 짙은 회색) */
    span(-CAR_W, CAR_W, 2.3, 2.32, 0, CAR_D, M.ceil, carG);
    span(-.5, .5, 2.28, 2.3, .35, 1.2, M.light, carG); /* 천장 조명판 */
    const mir0 = plane(1.3, 1.05, M.mirror, 0, 1.45, CAR_D - .006, Math.PI, carG); /* 뒷벽 거울(실제로 비치는 거울로 바꿈) */
    import('three/addons/objects/Reflector.js').then(({ Reflector }) => { if (!R) return; const rf = new Reflector(keep(new T.PlaneGeometry(1.3, 1.05)), { textureWidth: isTouch ? 512 : 1024, textureHeight: isTouch ? 420 : 840, color: 0xb8c0c4 }); rf.position.copy(mir0.position); rf.rotation.copy(mir0.rotation); carG.add(rf); mir0.visible = false; keep(rf.getRenderTarget()); }).catch(() => {});
    for (const x of [-CAR_W + .03, CAR_W - .03]) { const r = new T.Mesh(keep(new T.CylinderGeometry(.018, .018, CAR_D - .3, 16)), M.chrome); r.rotation.x = Math.PI / 2; r.position.set(x, .9, CAR_D / 2 + .05); carG.add(r); }
    { const r = new T.Mesh(keep(new T.CylinderGeometry(.018, .018, CAR_W * 2 - .3, 16)), M.chrome); r.rotation.z = Math.PI / 2; r.position.set(0, .9, CAR_D - .05); carG.add(r); }
    /* 카 안 층 표시(문 위) */
    const ind2M = keep(new T.MeshBasicMaterial({ map: indT, toneMapped: false })); span(-.18, .18, 2.13, 2.27, .1, .115, M.black, carG); plane(.3, .11, ind2M, 0, 2.2, .117, 0, carG);
    /* 버튼판(오른쪽 벽 안쪽 면, 문 가까이) */
    const panG = new T.Group(); panG.position.set(CAR_W - .004, 0, .42); panG.rotation.y = -Math.PI / 2; carG.add(panG);
    const rows = Math.ceil(FLOORS.length / 2), PY0 = 1.0, DY = Math.min(.07, .6 / Math.max(1, rows)), PH = rows * DY + .2;
    { const p = new T.Mesh(BX(.2, PH + .12, .008), M.ssDark); p.position.set(0, PY0 + PH / 2 - .06, -.004); panG.add(p); }
    const floorBtns = new Map();
    FLOORS.forEach((f, i) => { const r = Math.floor(i / 2), c = i % 2, b = mkBtn(flName(f), c ? .045 : -.045, PY0 + .16 + r * DY, panG, 1); floorBtns.set(f, b); actOn(b, flName(f) + '층', () => pressFloor(f)); });
    const bOpen = mkBtn('◀▶', -.045, PY0 + .06, panG, 1), bClose = mkBtn('▶◀', .045, PY0 + .06, panG, 1);
    actOn(bOpen, '문 열기', () => { if (!moving) openDoors(); }); actOn(bClose, '문 닫기', () => { if (!moving && doorTarget > 0) closeSoon(.2); });
    { const t = labelTex([DONG + '동 엘리베이터', '정원 15명 · 1000kg'], 256, 96, { bg: '#2a2d31', fg: '#e8e8e8', font: '600', size: .5 }); const pl = plane(.17, .064, keep(new T.MeshBasicMaterial({ map: t })), 0, PY0 + PH + .03, .002, 0, panG); void pl; }

    /* ───── 층 엘리베이터 홀(z −2.6~−0.15) ───── */
    wbox(-HW, HW, -.01, 0, -HALL_D, -WT, M.floor, hallG);
    wbox(-HW, HW, 2.4, 2.42, -HALL_D, -WT, M.ceil, hallG);
    wbox(-HW - .15, -HW, 0, 2.4, -HALL_D - .15, 0, M.paint, hallG); wbox(HW, HW + .15, 0, 2.4, -HALL_D - .15, 0, M.paint, hallG);
    for (const x of [-1.6, 1.6]) downlight(x, 2.395, -1.3, hallG); downlight(0, 2.395, -.8, hallG);
    for (const [x0, x1, z0, z1] of [[-HW, HW, -HALL_D, -HALL_D + .012], [-HW, -HW + .012, -HALL_D, -WT], [HW - .012, HW, -HALL_D, -WT]]) span(x0, x1, 0, .08, z0, z1, M.base, hallG); /* 걸레받이 */
    /* 맞은편 벽(세대 현관 2) */
    const DX = 1.65, DW = .98;
    wbox(-HW, -DX - DW / 2 - .05, 0, 2.4, -HALL_D - .15, -HALL_D, M.paint, hallG); wbox(-DX + DW / 2 + .05, DX - DW / 2 - .05, 0, 2.4, -HALL_D - .15, -HALL_D, M.paint, hallG); wbox(DX + DW / 2 + .05, HW, 0, 2.4, -HALL_D - .15, -HALL_D, M.paint, hallG);
    for (const x of [-DX, DX]) wbox(x - DW / 2 - .05, x + DW / 2 + .05, 2.15, 2.4, -HALL_D - .15, -HALL_D, M.paint, hallG);
    const units = [];
    for (const side of [-1, 1]) { const x = side * DX, own = (side < 0) === OWN_LEFT, g = new T.Group(); g.position.set(x, 0, -HALL_D); hallG.add(g);
      span(-DW / 2 - .05, -DW / 2, 0, 2.15, -.02, .045, M.frame, g); span(DW / 2, DW / 2 + .05, 0, 2.15, -.02, .045, M.frame, g); span(-DW / 2 - .05, DW / 2 + .05, 2.1, 2.15, -.02, .045, M.frame, g);
      const hinge = new T.Group(); hinge.position.set(side < 0 ? -DW / 2 : DW / 2, 0, .03); g.add(hinge); /* 경첩은 벽 쪽 끝 — 문은 홀 쪽으로 열림 */
      const leaf = new T.Group(); hinge.add(leaf); const lx = side < 0 ? DW / 2 : -DW / 2;
      span(lx - DW / 2 + .005, lx + DW / 2 - .005, .005, 2.095, -.03, .03, M.doorDk, leaf);
      const hx = lx - side * (DW / 2 - .12); /* 손잡이·도어락은 경첩 반대쪽 */
      span(hx - .035, hx + .035, .92, 1.36, .03, .055, M.black, leaf); /* 도어락 본체 */
      { const c = cnv(64, 128), q = c.getContext('2d'); q.fillStyle = '#121316'; q.fillRect(0, 0, 64, 128); q.fillStyle = '#5fc8ff'; q.font = 'bold 16px system-ui'; q.textAlign = 'center'; [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['*', '0', '#']].forEach((r, i) => r.forEach((s, j) => q.fillText(s, 14 + j * 18, 26 + i * 24))); plane(.06, .12, keep(new T.MeshBasicMaterial({ map: tex(c), toneMapped: false })), hx, 1.2, .0555, 0, leaf); }
      span(hx - .012, hx + .012, .98, 1.12, .055, .085, M.chrome, leaf); /* 당김 손잡이 */
      const plate = labelTex(hoName(HOMEF, side < 0 ? (OWN_LEFT ? LINE : PAIR) : (OWN_LEFT ? PAIR : LINE)), 256, 96, { bg: '#f3f1ec', fg: '#2a2b2e', size: .62, border: '#9a958c' });
      const plM = keep(new T.MeshStandardMaterial({ map: plate, roughness: .5 })); const pl = plane(.2, .075, plM, side * -.12 + (side < 0 ? .12 : -.12), 2.27, .02, 0, g); pl.position.x = 0;
      const u = { side, own, g, hinge, leaf, plM, x, ang: 0, target: 0, line: side < 0 ? (OWN_LEFT ? LINE : PAIR) : (OWN_LEFT ? PAIR : LINE), blank: null };
      u.blank = span(-DW / 2 - .05, DW / 2 + .05, 0, 2.15, -.01, .01, M.paint, g); u.blank.visible = false; /* 세대가 없는 층(필로티 등)은 벽 */
      actOn(leaf, () => u.own && curFloor() === HOMEF ? '우리 집으로 들어가기' : hoName(curFloor(), u.line) + '호 (다른 세대)', () => { if (u.own && curFloor() === HOMEF) goHome(); else say(hoName(curFloor(), u.line) + '호는 다른 세대입니다.'); });
      units.push(u); }
    /* 층 표시 큰 글자(엘리베이터 왼쪽 벽) */
    const flSignM = keep(new T.MeshStandardMaterial({ roughness: .6, transparent: true }));
    plane(.34, .27, flSignM, -EL - .62, 1.55, -WT - .006, Math.PI, hallG);
    /* 비상계단 문(왼쪽 벽) + 초록 비상구 등 */
    { const g = new T.Group(); g.position.set(-HW + .005, 0, -1.35); g.rotation.y = Math.PI / 2; hallG.add(g); span(-.5, .5, 0, 2.1, 0, .05, M.grey, g); span(.3, .34, .95, 1.1, .05, .08, M.chrome, g);
      plane(.22, .08, keep(new T.MeshBasicMaterial({ map: labelTex('비상계단', 256, 96, { bg: '#e9e7e2', fg: '#b3261e', size: .6 }) })), 0, 1.6, .052, 0, g);
      const ex = span(-.18, .18, 2.17, 2.32, .02, .07, M.green, g); void ex; plane(.34, .13, keep(new T.MeshBasicMaterial({ map: labelTex('EXIT 비상구', 256, 96, { bg: '#1f9a55', fg: '#ffffff', size: .55 }), toneMapped: false })), 0, 2.245, .072, 0, g);
      actOn(g, '비상계단', () => say('비상계단입니다. 엘리베이터를 이용해 주세요.')); }
    /* 소화전함(오른쪽 벽) + 창 */
    { const g = new T.Group(); g.position.set(HW - .005, 0, -2.05); g.rotation.y = -Math.PI / 2; hallG.add(g); span(-.3, .3, .55, 1.55, 0, .1, M.red, g); plane(.4, .14, keep(new T.MeshBasicMaterial({ map: labelTex('소화전', 256, 96, { bg: '#b3261e', fg: '#ffffff', size: .6 }) })), 0, 1.33, .102, 0, g); }
    { const g = new T.Group(); g.position.set(HW - .005, 0, -.95); g.rotation.y = -Math.PI / 2; hallG.add(g); plane(.85, .9, M.sky, 0, 1.55, -.01, 0, g); for (const [w, h, x, y] of [[.9, .04, 0, 1.12], [.9, .04, 0, 1.98], [.04, .9, -.43, 1.55], [.04, .9, .43, 1.55], [.03, .86, 0, 1.55]]) box(w, h, .05, M.frame, x, y, .01, g); }

    /* ───── 1층 로비(z −7~−0.15) ───── */
    wbox(-HW, HW, -.01, 0, -LOBBY_D - 3.5, -WT, M.lobbyFloor, lobbyG);
    wbox(-HW, HW, 2.8, 2.82, -LOBBY_D, -WT, M.ceil, lobbyG);
    wbox(-HW - .15, -HW, 0, 2.8, -LOBBY_D - .15, 0, M.wallStone, lobbyG); wbox(HW, HW + .15, 0, 2.8, -LOBBY_D - .15, 0, M.wallStone, lobbyG);
    for (const z of [-1.6, -3.4, -5.2]) for (const x of [-1.3, 1.3]) downlight(x, 2.795, z, lobbyG);
    span(-HW, HW, 2.74, 2.8, -LOBBY_D + .4, -LOBBY_D + .55, M.light, lobbyG); /* 출입구 쪽 간접등 줄 */
    /* 출입구 벽: 양옆 석재 + 고정 유리 + 자동문 */
    wbox(-HW, -2.2, 0, 2.8, -LOBBY_D - .15, -LOBBY_D, M.wallStone, lobbyG); wbox(2.2, HW, 0, 2.8, -LOBBY_D - .15, -LOBBY_D, M.wallStone, lobbyG); wbox(-2.2, 2.2, 2.45, 2.8, -LOBBY_D - .15, -LOBBY_D, M.wallStone, lobbyG);
    for (const x of [-2.2, -1.02, 1.02, 2.2]) span(x - .03, x + .03, 0, 2.45, -LOBBY_D - .12, -LOBBY_D - .04, M.frame, lobbyG);
    span(-2.2, 2.2, 2.38, 2.45, -LOBBY_D - .12, -LOBBY_D - .04, M.frame, lobbyG); span(-2.2, 2.2, 0, .015, -LOBBY_D - .14, -LOBBY_D + .02, M.ssDark, lobbyG);
    for (const s of [-1, 1]) plane(1.15, 2.36, M.glass, s * 1.61, 1.19, -LOBBY_D - .08, 0, lobbyG);
    span(-.35, .35, 2.28, 2.38, -LOBBY_D - .02, -LOBBY_D + .04, M.black, lobbyG); /* 자동문 감지기 */
    const autoL = new T.Group(), autoR = new T.Group(); lobbyG.add(autoL, autoR);
    for (const [g, s] of [[autoL, -1], [autoR, 1]]) { const p = new T.Mesh(keep(new T.PlaneGeometry(.98, 2.34)), M.glass); p.position.set(s * .5, 1.18, 0); g.add(p); for (const [w, h, x, y] of [[1.0, .05, s * .5, 2.33], [1.0, .05, s * .5, .03], [.04, 2.34, s * .99, 1.18], [.03, 2.34, s * .015, 1.18]]) box(w, h, .035, M.frame, x, y, 0, g); box(.025, .6, .04, M.chrome, s * .12, 1.1, .03, g); }
    autoL.position.z = autoR.position.z = -LOBBY_D + .03;
    let autoV = 0, autoTarget = 0, autoHold = 0; const setAuto = v => { autoV = v; autoL.position.x = -v * 1.0; autoR.position.x = v * 1.0; };
    actOn(autoL, '자동문', () => say('문 오른쪽 벽의 열림 버튼을 누르세요.')); actOn(autoR, '자동문', () => say('문 오른쪽 벽의 열림 버튼을 누르세요.'));
    /* 열림 버튼(출입구 오른쪽 벽) */
    { const g = new T.Group(); g.position.set(2.5, 1.12, -LOBBY_D + .004); lobbyG.add(g); box(.12, .2, .01, M.ss, 0, 0, 0, g);
      const bm = keep(new T.MeshStandardMaterial({ color: 0x23a35a, emissive: 0x1f9a55, emissiveIntensity: .5, roughness: .35 })); const b = new T.Mesh(keep(new T.CylinderGeometry(.034, .034, .018, 32)), bm); b.rotation.x = Math.PI / 2; b.position.set(0, -.02, .01); g.add(b);
      plane(.1, .035, keep(new T.MeshBasicMaterial({ map: labelTex('자동문 열림', 256, 90, { bg: '#c9ccd0', fg: '#1d1f23', size: .62 }) })), 0, .065, .006, 0, g);
      actOn(g, '자동문 열림 버튼', () => { autoTarget = 1; autoHold = 7; bm.emissiveIntensity = 1.4; setTimeout(() => { bm.emissiveIntensity = .5; }, 500); beep(880, .12); }); }
    /* 우편함(왼쪽 벽) */
    { const g = new T.Group(); g.position.set(-HW + .005, 0, -3.6); g.rotation.y = Math.PI / 2; lobbyG.add(g); span(-1.3, 1.3, .7, 1.95, 0, .32, M.ssDark, g);
      const c = cnv(1024, 512), q = c.getContext('2d'); q.fillStyle = '#5b5f66'; q.fillRect(0, 0, 1024, 512); const cols = 8, rws = 4; for (let i = 0; i < cols; i++) for (let j = 0; j < rws; j++) { const x = 8 + i * 126, y = 8 + j * 125; q.fillStyle = '#9ea3aa'; q.fillRect(x, y, 118, 117); q.fillStyle = '#3e4248'; q.fillRect(x + 20, y + 24, 78, 8); q.fillStyle = '#f4f3ef'; q.fillRect(x + 30, y + 70, 58, 26); q.fillStyle = '#222'; q.font = 'bold 18px system-ui'; q.textAlign = 'center'; q.fillText(String((Math.floor((rws - 1 - j) * Math.max(1, TOP) / rws) + 1) * 100 + (i % 4) + 1), x + 59, y + 90); }
      plane(2.56, 1.2, keep(new T.MeshStandardMaterial({ map: tex(c), metalness: .5, roughness: .4 })), 0, 1.325, .322, 0, g);
      plane(.9, .12, keep(new T.MeshBasicMaterial({ map: labelTex('우편함', 256, 64, { bg: '#2f3237', fg: '#ffffff', size: .7 }) })), 0, 2.08, .01, 0, g); }
    /* 동 표시 + 게시판(오른쪽 벽) */
    { const g = new T.Group(); g.position.set(HW - .005, 0, -3.4); g.rotation.y = -Math.PI / 2; lobbyG.add(g); span(-.7, .7, 1.0, 1.9, 0, .03, M.wood, g);
      const bdMesh = plane(1.3, .8, keep(new T.MeshStandardMaterial({ map: (() => { /* 12-19 사용자: 관리자 페이지(입주민 게시판)에서 올린 공지가 한 장씩 붙음 — 최근 8개, 없으면 기본 안내 4장 */
        const W = 1664, H = 1024, c = cnv(W, H), q = c.getContext('2d'), t = tex(c), COL = ['#ffffff', '#fff6c8', '#e7f1ff', '#fde8e8', '#e6f5e1', '#efe6fb'], ACC = ['#5b6472', '#c99a1c', '#3d6fa8', '#c0564f', '#4f8a43', '#7a5aa8'];
        /* 12-20 사용자: 공지는 A4 세로 전단지(1:1.414)로 최대 8장(4×2) */
        const wrap = (s, w, max) => { const out = []; for (const para of String(s || '').split('\n')) { let line = ''; for (const ch of para) { if (q.measureText(line + ch).width > w) { out.push(line); line = ch.trim() ? ch : ''; } else line += ch; } out.push(line); } if (out.length > max) { const L = out.slice(0, max); let k = L[max - 1]; while (k && q.measureText(k + '…').width > w) k = k.slice(0, -1); L[max - 1] = k + '…'; return L; } return out; };
        const draw = L => { q.fillStyle = '#efe9dc'; q.fillRect(0, 0, W, H); for (let k = 0; k < 1500; k++) { q.fillStyle = `rgba(${150 + Math.random() * 60 | 0},${120 + Math.random() * 40 | 0},${80 + Math.random() * 30 | 0},.07)`; q.fillRect(Math.random() * W, Math.random() * H, 3, 3); }
          q.fillStyle = '#2a2b2e'; q.font = 'bold 70px system-ui'; q.textAlign = 'center'; q.fillText('입주민 게시판', W / 2, 84);
          const notes = L && L.length ? L.slice(0, 8) : [{ t: '관리사무소 안내', c: 0 }, { t: '분리수거 요일', c: 1 }, { t: '엘리베이터 점검', c: 2 }, { t: '주차 안내', c: 3 }];
          const sh = 404, sw = Math.round(sh / 1.414), gx = 64, gy = 36, top = 122, n = notes.length, cols = Math.min(4, n), rows = Math.ceil(n / 4);
          notes.forEach((m, k) => { const r = Math.floor(k / 4), inRow = r < rows - 1 ? 4 : n - 4 * r, cc = k % 4, rowW = inRow * sw + (inRow - 1) * gx, x0 = (W - rowW) / 2, cx = x0 + cc * (sw + gx) + sw / 2, cy = top + (rows === 1 ? (H - top - sh) / 2 - 20 : 0) + r * (sh + gy) + sh / 2, a = (((k * 7919) % 11) - 5) * .005, w = sw, h = sh, ac = ACC[m.c] || ACC[0];
            q.save(); q.translate(cx, cy); q.rotate(a); q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(-w / 2 + 6, -h / 2 + 9, w, h); q.fillStyle = COL[m.c] || '#fff'; q.fillRect(-w / 2, -h / 2, w, h);
            q.fillStyle = ac; q.fillRect(-w / 2, -h / 2, w, 14); q.fillStyle = 'rgba(255,255,255,.55)'; q.fillRect(-w / 2 + 18, -h / 2 - 10, 70, 24); q.fillRect(w / 2 - 88, -h / 2 - 10, 70, 24);
            q.textAlign = 'center'; q.fillStyle = '#23252a'; let fs = 32; q.font = `bold ${fs}px system-ui`; const tw = w - 30; let TL = wrap(m.t, tw, 2); while (fs > 22 && TL.some(x => q.measureText(x).width > tw)) { fs -= 2; q.font = `bold ${fs}px system-ui`; TL = wrap(m.t, tw, 2); }
            TL.forEach((ln, i) => q.fillText(ln, 0, -h / 2 + 58 + i * (fs + 6))); const ty = -h / 2 + 58 + (TL.length - 1) * (fs + 6) + 20; q.fillStyle = ac; q.fillRect(-w / 2 + 22, ty, w - 44, 3);
            if (m.b) { q.font = '21px system-ui'; q.textAlign = 'left'; q.fillStyle = '#3b3e44'; const lh = 28, mx = Math.max(1, Math.floor((h / 2 - 44 - (ty + 22)) / lh)); wrap(m.b, w - 40, mx).forEach((ln, r2) => q.fillText(ln, -w / 2 + 20, ty + 34 + r2 * lh)); }
            else { q.fillStyle = '#a3a3a3'; for (let r2 = 0; r2 < 6; r2++) q.fillRect(-w / 2 + 24, ty + 26 + r2 * 26, w - 48 - (r2 % 3) * 40, 7); }
            if (m.p || m.at) { q.textAlign = 'right'; q.fillStyle = '#80838a'; q.font = '19px system-ui'; q.fillText(new Date(m.p || m.at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) + ' 관리사무소', w / 2 - 16, h / 2 - 16); }
            q.restore(); }); t.needsUpdate = true; };
        draw(null);
        import('./meet-config.js').then(m => m.SERVER && fetch(m.SERVER + '/notes').then(r => r.json())).then(L => { if (Array.isArray(L) && L.length) draw(L); }).catch(() => { });
        return t; })(), roughness: .8 })), 0, 1.45, .032, 0, g);
      /* 12-20 사용자: 엘리베이터 안(왼쪽 벽, 손잡이 위)에도 같은 게시판 — 같은 그림(공지 8장)을 함께 씀 */
      span(-CAR_W, -CAR_W + .02, 1.1, 1.9, .16, 1.44, M.wood, carG); plane(1.17, .72, bdMesh.material, -CAR_W + .022, 1.5, .8, Math.PI / 2, carG);
      plane(.9, .45, keep(new T.MeshStandardMaterial({ map: labelTex(DONG + '동', 512, 256, { bg: '#2f3237', fg: '#f2efe8', size: .62 }), roughness: .5 })), 0, 2.3, .01, 0, g); }
    /* 로비 층 표시 + 화분 */
    plane(.5, .4, keep(new T.MeshStandardMaterial({ map: labelTex('1F', 256, 205, { bg: '#c9c2b6', fg: '#3a3833', size: .7 }), roughness: .6 })), -EL - .75, 1.62, -WT - .006, Math.PI, lobbyG);
    for (const x of [-2.75, 2.75]) { const g = new T.Group(); g.position.set(x, 0, -5.5); lobbyG.add(g); const pot = new T.Mesh(keep(new T.CylinderGeometry(.22, .17, .5, 32)), keep(new T.MeshStandardMaterial({ color: 0x2b2a28, roughness: .4 }))); pot.position.y = .25; g.add(pot); for (let k = 0; k < 9; k++) { const lf = new T.Mesh(keep(new T.SphereGeometry(.16, 12, 8)), M.hedge); lf.position.set(Math.cos(k * 2.4) * .12, .7 + k * .09, Math.sin(k * 2.4) * .12); lf.scale.set(1, 1.5, 1); g.add(lf); } }
    /* 밖(유리 너머): 캐노피·포장·화단·하늘 */
    span(-2.6, 2.6, 2.9, 3.1, -LOBBY_D - 2.6, -LOBBY_D - .15, M.paint, lobbyG); for (const x of [-2.4, 2.4]) span(x - .1, x + .1, 0, 2.9, -LOBBY_D - 2.5, -LOBBY_D - 2.3, M.paint, lobbyG);
    wbox(-14, 14, -.03, -.01, -40, -LOBBY_D - 3.5, M.paver, lobbyG);
    for (const s of [-1, 1]) { span(s * 3.2, s * 9, 0, .35, -LOBBY_D - 3.4, -LOBBY_D - .2, M.grey, lobbyG); span(s * 3.25, s * 8.95, .35, .8, -LOBBY_D - 3.35, -LOBBY_D - .25, M.hedge, lobbyG); }
    for (const [x, z] of [[-6, -14], [6, -15], [-10, -20], [10, -21], [0, -26]]) { const g = new T.Group(); g.position.set(x, 0, z); lobbyG.add(g); const tr = new T.Mesh(keep(new T.CylinderGeometry(.12, .16, 2.4, 10)), M.wood); tr.position.y = 1.2; g.add(tr); const cr = new T.Mesh(keep(new T.SphereGeometry(1.6, 16, 12)), M.hedge); cr.position.y = 3.2; cr.scale.y = 1.15; g.add(cr); }
    const skyDome = new T.Mesh(keep(new T.SphereGeometry(120, 32, 16)), keep(new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: {}, vertexShader: 'varying vec3 vp; void main(){ vp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec3 vp; void main(){ float h = normalize(vp).y; vec3 c = mix(vec3(.86,.9,.92), vec3(.45,.65,.88), smoothstep(0.,.6,h)); gl_FragColor = vec4(c,1.); }' })));
    lobbyG.add(skyDome);

    /* ───── 상태 ───── */
    const player = { x: (OWN_LEFT ? -1 : 1) * (DX - .35), z: -HALL_D + .75, yaw: 0, pitch: -.06, floor: HOMEF }; player.yaw = Math.atan2(player.x, -(-.15 - player.z)); /* 우리 집 문 바로 앞에서 엘리베이터 쪽을 비스듬히 봄 */
    let carFloor = HOMEF === 1 ? (TOP > 3 ? 4 : TOP) : 1, carTarget = null, moving = false, moveT = 0, doorTarget = 0, doorHold = 0, closeAt = 0, travelQ = [], dir = 0, queued = null;
    const inCar = () => player.z > .02;
    const curFloor = () => inCar() ? carFloor : player.floor;
    let lastView = null;
    function setView() { const f = curFloor(); if (f === lastView || (inCar() && doorV < .01 && lastView !== null)) return; lastView = f; const lob = f === 1;
      hallG.visible = !lob; lobbyG.visible = lob; lHall.forEach(l => l.intensity = lob ? 0 : 4.2); lLob.forEach(l => l.intensity = lob ? 5 : 0); sun.intensity = lob ? 2.2 : 0; scene.background.set(lob ? 0xdfe8ee : 0x0d0f12);
      if (!lob) { if (flSignM.map) flSignM.map.dispose(); flSignM.map = labelTex(flName(f) + 'F', 256, 205, { bg: '#eeebe5', fg: '#3a3833', size: .7 }); flSignM.needsUpdate = true;
        for (const u of units) { const has = hasUnit(f, u.line); u.leaf.parent.parent.children.forEach(c => { if (c !== u.blank) c.visible = has; }); u.blank.visible = !has; if (u.plM.map) u.plM.map.dispose(); u.plM.map = labelTex(hoName(f, u.line), 256, 96, { bg: '#f3f1ec', fg: '#2a2b2e', size: .62, border: '#9a958c' }); u.plM.needsUpdate = true; } } }
    function drawInd() { const q = indQ; q.fillStyle = '#07080a'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#ff9a3c'; q.font = 'bold 62px ui-monospace, Consolas, monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(flName(carFloor), 150, 52); if (dir) { q.font = 'bold 46px system-ui'; q.fillText(dir > 0 ? '▲' : '▼', 62, 50); } indT.needsUpdate = true; }
    drawInd();
    let actx = null; function beep(fq = 660, d = .18, delay = 0) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const t0 = actx.currentTime + delay, os = actx.createOscillator(), g = actx.createGain(); os.type = 'sine'; os.frequency.value = fq; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.12, t0 + .01); g.gain.exponentialRampToValueAtTime(.0005, t0 + d + .5); os.connect(g).connect(actx.destination); os.start(t0); os.stop(t0 + d + .6); } catch (e) {} }
    const ding = () => { beep(1046, .25); beep(784, .35, .28); };
    let sayT = 0; function say(s) { tGuide.textContent = s; sayT = 3.2; }
    function openDoors() { doorTarget = 1; doorHold = 5.5; closeAt = 0; }
    function closeSoon(t) { closeAt = t; }
    function callElevator() { beep(700, .08); callUp.userData.lit(true); callDn.userData.lit(true); if (carFloor === player.floor && !moving) { openDoors(); setTimeout(() => { callUp.userData.lit(false); callDn.userData.lit(false); }, 600); return; } carTarget = player.floor; if (doorV > 0 || doorTarget > 0) closeSoon(.1); else startMove(); }
    function pressFloor(f) { beep(760, .07); if (!inCar()) return; if (moving) { if (f !== carTarget) { queued = f; floorBtns.get(f).userData.lit(true); say(flName(f) + '층 예약 — 지금 층에 선 뒤 이어서 갑니다.'); } return; } /* 12-07 사용자: 이동 중에 누른 층은 예약해 두었다가 이어서 감 */ if (f === carFloor) { openDoors(); return; } floorBtns.forEach(b => b.userData.lit(false)); floorBtns.get(f).userData.lit(true); carTarget = f; closeSoon(1.0); }
    function startMove() { if (carTarget == null || carTarget === carFloor) { carTarget = null; return; } if (!inCar() && carTarget !== player.floor) { /* 사람이 안 탄 채로 다른 층으로 보내면 취소 */ floorBtns.forEach(b => b.userData.lit(false)); carTarget = null; return; } moving = true; dir = carTarget > carFloor ? 1 : -1; moveT = 0; drawInd(); }
    const stepF = (f, d) => { let i = FLOORS.indexOf(f) + d; i = Math.max(0, Math.min(FLOORS.length - 1, i)); return FLOORS[i]; };
    let goingOut = false, goingHome = false;
    function goHome() { if (goingHome) return; goingHome = true; fade.style.opacity = 1; setTimeout(() => close(), 480); }
    async function goOutside() { if (goingOut) return; goingOut = true; for (const k in keys) keys[k] = false; let no = 0; /* 12-20 사용자: 나갈 때 캐릭터 고르기 창 없앰 — 회원 캐릭터나 전에 쓰던 캐릭터로 바로(없으면 걷기 화면이 정함) */ try { no = +localStorage.getItem('wkMe') || 0; } catch (e) { } fade.style.background = '#fff'; fade.style.opacity = 1; const h = o.home || HOME; setTimeout(() => { location.href = 'danji.html?walk=' + encodeURIComponent(h) + '&type=' + TYPE + (no ? '&me=' + no : ''); }, 520); }
    $('#lbHome').addEventListener('click', goHome);

    /* 우리 집 문: 열린 채로 시작해서 도어클로저처럼 천천히 닫힘 */
    const own = units.find(u => u.own); if (own) { own.ang = 1.25; own.target = 0; }

    /* ───── 충돌(축 정렬 상자, 반지름 0.2) ───── */
    const boxesHall = [[-HW - 1, HW + 1, -HALL_D - 1, -HALL_D], [-HW - 1, -HW, -HALL_D - 1, 1], [HW, HW + 1, -HALL_D - 1, 1]];
    const boxesLobby = [[-HW - 1, -1.02, -LOBBY_D - .15, -LOBBY_D], [1.02, HW + 1, -LOBBY_D - .15, -LOBBY_D], [-HW - 1, -HW, -LOBBY_D, 1], [HW, HW + 1, -LOBBY_D, 1], [-3.2, -2.45, -5.75, -5.25], [2.45, 3.2, -5.75, -5.25], [-HW, -HW + .35, -4.9, -2.3]];
    const boxesOut = [[-9, -2.4, -LOBBY_D - 3.4, -LOBBY_D - .15], [2.4, 9, -LOBBY_D - 3.4, -LOBBY_D - .15]];
    const boxesWall = [[-HW - 1, -EL, -WT, 0], [EL, HW + 1, -WT, 0]];
    const boxesCar = [[-CAR_W - 1, -CAR_W, 0, CAR_D + 1], [CAR_W, CAR_W + 1, 0, CAR_D + 1], [-CAR_W - 1, CAR_W + 1, CAR_D, CAR_D + 1], [-CAR_W, -EL, 0, .1], [EL, CAR_W, 0, .1]];
    function collide(p, r = .2) {
      const L = [...boxesWall, ...boxesCar]; if (doorV < .85) L.push([-EL, EL, -WT, .1]);
      if (!inCar() || doorV > .5) { if (curFloor() === 1 && p.z < -.05) { L.push(...boxesLobby, ...boxesOut); if (autoV < .8) L.push([-1.02, 1.02, -LOBBY_D - .15, -LOBBY_D]); } else if (curFloor() === 1) L.push(...boxesLobby); else L.push(...boxesHall); }
      for (let it = 0; it < 2; it++) for (const [x0, x1, z0, z1] of L) { const cx = Math.max(x0, Math.min(p.x, x1)), cz = Math.max(z0, Math.min(p.z, z1)); let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
        if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x += dx / d * (r - d); p.z += dz / d * (r - d); } else { const pl = p.x - x0, pr = x1 - p.x, pt = p.z - z0, pb = z1 - p.z, mm = Math.min(pl, pr, pt, pb); if (mm === pl) p.x = x0 - r; else if (mm === pr) p.x = x1 + r; else if (mm === pt) p.z = z0 - r; else p.z = z1 + r; } } }

    /* ───── 입력 ───── */
    const keys = {};
    const onKey = e => { if (!R || window.__pickOn) return; if (e.type === 'keydown') { keys[e.code] = true; if (/^Arrow|Space/.test(e.code)) e.preventDefault(); if (e.code === 'KeyE' && !e.repeat) pressAt(0, 0, 2.6); if (e.code === 'Escape') goHome(); } else keys[e.code] = false; e.stopPropagation(); };
    addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true);
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    function hitAt(nx, ny, far) { ndc.set(nx, ny); ray.setFromCamera(ndc, camera); ray.far = far; const hs = ray.intersectObjects(scene.children, true); for (const h of hs) { let v = true; for (let p = h.object; p; p = p.parent) if (!p.visible) { v = false; break; } if (!v) continue; if (h.object.material === M.glass && !h.object.userData.act) continue; return h.object.userData.act ? h.object : null; } return null; }
    function pressAt(nx, ny, far = 3.2) { const ob = hitAt(nx, ny, far); if (ob) { ob.userData.act(); return true; } return false; }
    let drag = null, joyId = null, joyV = { x: 0, y: 0 };
    const toN = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1]; };
    canvas.addEventListener('pointerdown', e => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (drag && drag.id === e.pointerId) { const k = isTouch ? .006 : .0042; player.yaw -= (e.clientX - drag.x) * k; player.pitch = Math.max(-1.3, Math.min(1.2, player.pitch - (e.clientY - drag.y) * k)); drag.x = e.clientX; drag.y = e.clientY; }
      else if (!isTouch) { const [nx, ny] = toN(e), ob = hitAt(nx, ny, 3.2); if (ob) { const t = typeof ob.userData.tip === 'function' ? ob.userData.tip() : ob.userData.tip; tip.textContent = t; tip.style.display = 'block'; tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; canvas.style.cursor = 'pointer'; } else { tip.style.display = 'none'; canvas.style.cursor = 'grab'; } } });
    const endDrag = e => { if (!drag || drag.id !== e.pointerId) return; const mv = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy), q = performance.now() - drag.t < 450; drag = null; if (mv < 8 && q) { const [nx, ny] = toN(e); pressAt(nx, ny); } };
    canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', e => { drag = null; });
    joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); joyMove(e); e.stopPropagation(); });
    const joyMove = e => { if (e.pointerId !== joyId) return; const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } joyV = { x: dx, y: dy }; knob.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; };
    joy.addEventListener('pointermove', joyMove);
    const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; joyV = { x: 0, y: 0 }; knob.style.transform = ''; };
    joy.addEventListener('pointerup', joyEnd); joy.addEventListener('pointercancel', joyEnd);
    const onResize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = isTouch && innerWidth < innerHeight ? 78 : 66; camera.updateProjectionMatrix(); };
    addEventListener('resize', onResize);

    /* ───── 안내 문구 ───── */
    function guide() {
      const f = curFloor(), fn = flName(f) + '층';
      tTitle.textContent = DONG + '동 ' + (f === 1 && !inCar() ? '1층 로비' : inCar() ? '엘리베이터 안 · ' + flName(carFloor) + '층' : fn + ' 엘리베이터 홀');
      if (sayT > 0) return;
      let s = '';
      if (inCar()) s = moving ? (flName(carTarget) + '층으로 가는 중…') : doorV > .9 ? (carFloor === 1 ? '1층입니다. 내려서 공동현관으로 가세요.' : carFloor === HOMEF ? '문 옆 버튼판에서 1층을 누르세요.' : '버튼판에서 가고 싶은 층을 누르세요.') : '버튼판에서 층을 누르세요.';
      else if (moving || (carTarget != null && carTarget === player.floor)) s = '엘리베이터가 오는 중… (지금 ' + flName(carFloor) + '층)';
      else if (doorV > .5 && carFloor === player.floor) s = '엘리베이터에 타세요.';
      else if (f === 1) s = autoV > .7 ? '자동문이 열렸습니다. 밖으로 걸어 나가세요.' : '공동현관 유리문 오른쪽 벽의 초록 "자동문 열림" 버튼을 누르세요.';
      else if (f === HOMEF) s = '엘리베이터 문 오른쪽 호출 버튼(▲▼)을 누르세요. 우리 집 문을 누르면 집으로 돌아갑니다.';
      else s = '다른 층입니다. 엘리베이터를 불러 이동하세요.';
      tGuide.textContent = s; }

    /* ───── 루프 ───── */
    let raf = 0, last = performance.now(), dead = false;
    const fwd = new T.Vector3();
    function frame() {
      if (dead) return; raf = requestAnimationFrame(frame);
      const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; if (sayT > 0) sayT -= dt;
      /* 이동 */
      if (!goingHome && !window.__pickOn) {
        const kf = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joyV.y, ks = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joyV.x, kr = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0) + (keys.KeyQ ? 1 : 0) - (keys.KeyE && false ? 1 : 0);
        player.yaw += kr * dt * 1.8;
        const sp = (keys.ShiftLeft || keys.ShiftRight ? 2.6 : 1.45) * dt, fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw), rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
        const was = inCar(), p = { x: player.x + (fx * kf + rx * ks) * sp, z: player.z + (fz * kf + rz * ks) * sp }; collide(p); player.x = p.x; player.z = p.z;
        if (was && !inCar()) player.floor = carFloor; /* 카에서 내리면 그 층 */
        if (curFloor() === 1 && player.z < -LOBBY_D - 1.3) goOutside(); }
      /* 엘리베이터 문·이동 */
      if (closeAt > 0) { closeAt -= dt; if (closeAt <= 0) { closeAt = 0; doorTarget = 0; doorHold = 0; } }
      if (doorTarget > 0 && doorHold > 0) { doorHold -= dt; if (doorHold <= 0) doorTarget = 0; }
      const inDoorway = Math.abs(player.x) < EL + .1 && player.z > -.35 && player.z < .1;
      if (doorTarget === 0 && inDoorway && doorV > .05) { doorTarget = 1; doorHold = 2.5; } /* 문 사이에 서 있으면 다시 열림 */
      const dv = doorTarget - doorV; if (Math.abs(dv) > .001) { setDoor(doorV + Math.sign(dv) * Math.min(Math.abs(dv), dt / 1.1)); if (doorV <= .001 && doorTarget === 0 && carTarget != null && !moving) startMove(); }
      if (!moving && carTarget != null && doorTarget === 0 && doorV <= .001 && closeAt === 0) startMove(); /* 12-07 사용자: 문이 이미 닫혀 있을 때 층 버튼을 눌러도 출발 */
      if (moving) { moveT += dt; const per = FLOORS.length > 10 ? .55 : .8; if (moveT >= per) { moveT = 0; carFloor = stepF(carFloor, dir); drawInd(); if (carFloor === carTarget) { moving = false; dir = 0; drawInd(); carTarget = null; floorBtns.forEach(b => b.userData.lit(false)); callUp.userData.lit(false); callDn.userData.lit(false); ding(); setTimeout(() => { if (!R) return; openDoors(); if (queued != null && queued !== carFloor) { carTarget = queued; floorBtns.get(queued).userData.lit(true); closeSoon(3.5); } queued = null; }, 450); } } }
      /* 자동문 */
      if (autoHold > 0) { autoHold -= dt; if (autoHold <= 0) autoTarget = 0; }
      if (autoTarget === 0 && autoV > .02 && Math.abs(player.x) < 1.2 && player.z < -LOBBY_D + .7 && player.z > -LOBBY_D - .7) { autoTarget = 1; autoHold = 2; }
      { const d = autoTarget - autoV; if (Math.abs(d) > .001) setAuto(autoV + Math.sign(d) * Math.min(Math.abs(d), dt / 1.3)); }
      /* 세대 문(도어클로저) */
      for (const u of units) { if (Math.abs(u.ang - u.target) > .001) { u.ang += (u.target - u.ang) * Math.min(1, dt * 1.6); u.hinge.rotation.y = u.side * u.ang; } }
      setView(); guide();
      /* 카메라 */
      const bob = moving && inCar() ? Math.sin(now * .03) * .0015 : 0;
      camera.position.set(player.x, 1.6 + bob, player.z); camera.rotation.set(player.pitch, player.yaw, 0);
      lCar.intensity = inCar() || doorV > .05 ? 3.6 : 0;
      renderer.render(scene, camera);
    }
    window.__lobbyDbg = { player, camera, scene, renderer, M, get carFloor() { return carFloor; }, pressFloor, get st() { return { moving, carTarget, doorV, doorTarget, closeAt, queued }; } };
    setView(); setDoor(0); requestAnimationFrame(() => { fade.style.opacity = 0; }); frame();
    say(DONG + '동 ' + hoName(HOMEF, LINE) + '호 현관을 나왔습니다. 엘리베이터 호출 버튼을 누르세요.'); sayT = 4;
    void fwd;

    return { dispose() { dead = true; cancelAnimationFrame(raf); removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKey, true); removeEventListener('resize', onResize);
      scene.traverse(x => { if (x.isMesh && x.material) { (Array.isArray(x.material) ? x.material : [x.material]).forEach(mm => disposables.push(mm)); } });
      for (const d of new Set(disposables)) { try { d.dispose(); } catch (e) {} } renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {} wrap.remove(); window.__lobbyOn = false; window.dispatchEvent(new Event('lobbyclose')); } };
  }
  return api;
}
