/* 단지 걷기 — danji.html 위에서 사람 눈높이(1.6m)로 걸어 다니기
   우리 집 → 엘리베이터 → 1층 로비 → 공동현관 자동문을 나오면(danji.html?walk=동-호&type=) 그 동 공동현관 앞에서 시작.
   조감도의 동 카드 '공동현관 앞에서 걸어 보기'로도 시작. 건물(동·코어·공동현관 상자)은 뚫고 지나가지 않음. */
export function initWalk(o) {
  if (window.__walk) return window.__walk;
  const { THREE: T, D, canvas, camera, controls } = o;
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const EYE = 1.6, keys = {}, P = { x: 0, z: 0, y: 0, yaw: 0, pitch: 0 };
  /* 12-14 사용자: 밖으로 나가면 내 캐릭터가 나와서 돌아다니는 3인칭 화면(1인칭으로 바꿀 수 있음). 나갈 때마다 캐릭터 21명 가운데 한 명이 무작위로 */
  const NP = 21, C3 = { on: true, d: 3.4, cur: 1.2, yaw: 0, side: .34 }; let me = null, meNo = 0, meBusy = 0, spd = 0, trn = 0, intro = null; try { C3.on = localStorage.getItem('wkView') !== '1'; } catch (e) {}
  /* 12-14 사용자: 스페이스바(휴대폰은 점프 버튼)로 점프해 담을 넘음. air = 공중에 있을 때 발 높이 y·위로 가는 빠르기 v, 올라가는 높이 1.5m라 허리·가슴 높이 담은 넘고 건물·높은 벽은 그대로 막힘 */
  const JV = 6, JG = 12; let air = null, jumpAt = -1e9, joyAt = -1e9, joyDir = null, land = 0; const jump = () => { if (!on) return; jumpAt = performance.now(); if (intro) intro.skip = 1; };
  /* 12-15 사용자: 단지에 세워 둔 자전거를 타고 내림(F 또는 자전거 단추) — 타면 달리기(4.5m/s)의 3배인 13.5m/s까지. 탄 자전거는 내린 자리에 세워 두고, 원래 자리는 비움(새로고침하면 처음대로) */
  const BIKE_V = 13.5; let bk = null, bkJob = null, ride = null, bv = 0, crank = 0, bkNear = null, BL = null; const ZM = new T.Matrix4().makeScale(0, 0, 0);
  const bikeMod = () => { if (!bkJob) bkJob = import('./bike.js' + new URL(import.meta.url).search).then(m => (bk = m)).catch(e => { bkJob = null; console.warn('bike', e); }); return bkJob; };
  let lodAt = 0, lodYaw = 0, on = false, home = null, type = null, dong = null, cols = [], colAt = 0, saved = null;

  const ui = document.createElement('div'); ui.id = 'wkUI'; ui.hidden = true;
  ui.innerHTML = `<style>
#wkUI{position:fixed;inset:0;pointer-events:none;z-index:40;font-family:system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif}
#wkTop{position:absolute;left:50%;top:max(12px,env(safe-area-inset-top,0px));transform:translateX(-50%);background:rgba(20,22,26,.8);color:#fff;border-radius:14px;padding:9px 16px 10px;text-align:center;max-width:min(92vw,560px);will-change:auto}
#wkTop b{display:block;font-size:15px}#wkTop span{display:block;font-size:13px;opacity:.88;margin-top:3px}
#wkBtns{position:absolute;right:max(12px,env(safe-area-inset-right,0px));top:max(12px,env(safe-area-inset-top,0px));display:flex;flex-direction:column;gap:8px;pointer-events:auto}
#wkBtns button{border:0;border-radius:12px;background:#fff;color:#1d1f23;font:600 13px/1 inherit;padding:10px 13px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
#wkHelp{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);color:#fff;font-size:12px;background:rgba(20,22,26,.55);padding:6px 12px;border-radius:10px;white-space:nowrap}
#wkJoy{position:absolute;left:max(24px,calc(env(safe-area-inset-left,0px) + 16px));bottom:calc(46px + env(safe-area-inset-bottom,0px));width:120px;height:120px;border-radius:50%;background:rgba(250,250,250,.22);border:1.5px solid rgba(255,255,255,.5);pointer-events:auto;touch-action:none;display:none}
#wkJoy i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(255,255,255,.9)}
#wkJump{position:absolute;left:calc(max(24px,calc(env(safe-area-inset-left,0px) + 16px)) + 22px);bottom:calc(180px + env(safe-area-inset-bottom,0px));width:76px;height:52px;border-radius:26px;border:1.5px solid rgba(255,255,255,.7);background:rgba(20,22,26,.62);color:#fff;font:600 15px/1 inherit;font-family:inherit;pointer-events:auto;touch-action:none;display:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#wkJump.on{background:rgba(53,87,125,.95)}
#wkBike{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(104px + env(safe-area-inset-bottom,0px));border:0;border-radius:26px;background:rgba(53,87,125,.95);color:#fff;font:600 15px/1 inherit;font-family:inherit;padding:14px 22px;pointer-events:auto;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation}
#wkUI.t #wkBike{left:calc(max(24px,calc(env(safe-area-inset-left,0px) + 16px)) + 108px);transform:none;bottom:calc(180px + env(safe-area-inset-bottom,0px));padding:0 18px;height:52px}
@media (max-width:560px){#wkJump,#wkUI.t #wkBike{bottom:calc(218px + env(safe-area-inset-bottom,0px))}#wkBtns{flex-direction:row;gap:6px}#wkBtns button{padding:9px 11px;font-size:12px}#wkTop{top:calc(max(12px,env(safe-area-inset-top,0px)) + 42px);width:max-content;max-width:92vw;padding:7px 12px 8px}#wkTop b{font-size:14px}#wkTop span{font-size:12px;word-break:keep-all}#wkHelp{max-width:94vw;white-space:normal;width:max-content;text-align:center;word-break:keep-all}#wkJoy{bottom:calc(84px + env(safe-area-inset-bottom,0px))}} /* 12-12 루프: 휴대폰에서 오른쪽 위 두 버튼이 안내 문구를 가리던 것 → 버튼은 한 줄, 안내는 그 아래 */
@media (min-width:561px){body.walking #wkSound{top:160px!important}body.walking #wkEve{top:207px!important}body.walking #wkShot{top:254px!important}} /* 단추가 셋이 되어 아래 단추를 한 칸씩 내림 */
body.walking #bar,body.walking #card,body.walking #top,body.walking #help,body.walking #unitv{display:none!important}
#wkFade{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .25s}#wkNote{position:absolute;left:50%;bottom:calc(52px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(20,22,26,.78);color:#fff;font-size:14px;padding:9px 14px;border-radius:12px;max-width:92vw;width:max-content;text-align:center;word-break:keep-all}@media (max-width:560px){#wkNote{bottom:calc(284px + env(safe-area-inset-bottom,0px));font-size:13px}}
</style><div id="wkFade"></div><div id="wkNote" hidden></div><div id="wkTop"><b></b><span></span></div><div id="wkBtns"><button type="button" id="wkView"></button><button type="button" id="wkHome">우리 집으로 돌아가기</button><button type="button" id="wkExit">조감도로 보기</button></div><div id="wkHelp"></div><div id="wkJoy"><i></i></div><button type="button" id="wkJump">점프</button><button type="button" id="wkBike" hidden></button>`;
  document.body.appendChild(ui);
  const $ = s => ui.querySelector(s), joy = $('#wkJoy'), knob = joy.firstElementChild;
  $('#wkHelp').textContent = isTouch ? '왼쪽 원으로 걷기 · 원 밖까지 당기면 달리기 · 점프 버튼으로 담 넘기 · 자전거 옆에서 자전거 타기 · 화면을 끌어 둘러보기' : 'W·A·S·D / 방향키로 걷기 · Shift 달리기 · Space 점프(담 넘기) · F 자전거 타기·내리기 · 끌어서 둘러보기 · 휠 가까이/멀리 · V 시점 · Esc 조감도'; if (isTouch) ui.classList.add('t');
  const jb = $('#wkJump'); if (isTouch) joy.style.display = jb.style.display = 'block';
  jb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); jb.classList.add('on'); jump(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) jb.addEventListener(n, () => jb.classList.remove('on')); jb.addEventListener('contextmenu', e => e.preventDefault()); jb.addEventListener('click', e => { if (!e.detail) jump(); });

  /* 내 캐릭터: 직전과 다른 번호를 무작위로 골라 그 한 명만 내려받음 */
  async function newMe(pick) {
    if (ride) unride(true); const job = ++meBusy; if (me) { D.scene.remove(me.group, me.shadow.mesh); me.dispose(); me = null; } let last = 0; try { last = +localStorage.getItem('wkMe') || 0; } catch (e) {}
    const no = pick >= 1 && pick <= NP ? pick : (() => { let n; do n = 1 + Math.floor(Math.random() * NP); while (n === last); return n; })(); try { localStorage.setItem('wkMe', no); } catch (e) {}
    const V = new URL(import.meta.url).search; const m = await import('./person.js' + V), p = await m.makePerson(T, 'danji/people/' + String(no).padStart(2, '0') + '.bin?v=1', { renderer: D.renderer, sun: D.scene.children.find(q => q.isDirectionalLight && q.castShadow), ground: floorY, small: isTouch });
    if (job !== meBusy) { p.dispose(); return; } me = p; meNo = no; D.scene.add(p.group); if (p.shadow) D.scene.add(p.shadow.mesh); p.group.visible = p.shadow.mesh.visible = false; C3.yaw = Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw)); }
  const viewBtn = () => { $('#wkView').textContent = C3.on ? '1인칭으로 보기' : '내 캐릭터 보기'; }, setView = v => { C3.on = v; intro = null; C3.cur = v ? .9 : C3.cur; viewBtn(); try { localStorage.setItem('wkView', v ? '3' : '1'); } catch (e) {} }; viewBtn(); $('#wkView').addEventListener('click', () => setView(!C3.on));

  /* 12-14 사용자: 주민끼리 만나고 채팅(meet.js) — 서버 주소(meet-config.js)가 있을 때만 켜짐 */
  let meet = null, meetJob = null; const meetOn = () => { if (meet) return meet.start(); if (meetJob) return; meetJob = import('./meet.js' + new URL(import.meta.url).search).then(m => m.initMeet({ T, D, P, EYE, ui, isTouch, camera, ground: floorY, free: clearDist, who: () => me ? { c: meNo, yaw: C3.yaw, h: me.height, r: ride ? 1 : 0 } : null, bike: () => { if (!bk) bikeMod(); return bk; }, third: () => C3.on, idle: () => { for (const k in keys) keys[k] = false; }, jump: (x, z, yaw) => { P.x = x; P.z = z; P.yaw = yaw; P.pitch = -.12; P.y = gy(x, z) + EYE; footY = null; air = null; pitA = null; intro = null; nearCols(); } })).then(m => { meet = m; if (on) m.start(); }).catch(e => { meetJob = null; console.warn('meet', e); }); };
  const inSite = (x, z) => D.polyDist(D.SITE, x, z) < 0;
  const floorY = (x, z) => { const g = gy(x, z); return window.__floorY ? window.__floorY(x, z, g) : g; }; let footY = null; /* 실제로 그려진 바닥(보도블록 등) */
  const drv = (x, z) => window.__drvY ? window.__drvY(x, z) : -1e9, gy = (x, z) => { if (drv(x, z) > -1e8) return drv(x, z); if (inSite(x, z)) return D.levelAt(x, z); const g = D.groundAt(x, z), t = D.terrTop ? D.terrTop(x, z) : -1e9, r = Math.max(window.__libY ? window.__libY(x, z) : -1e9, window.__roadY ? window.__roadY(x, z) : -1e9), b = Math.max(g, r); return t > b && t < b + 1.8 ? t : t > g - .6 && t <= b ? Math.max(t, r) : b; }; /* 12-13 루프 quality: 단지 밖 걷는 높이를 실제로 그려진 지형 삼각형(5m 격자)에 — 비탈에서 0.3~1.3m 묻히고 평지에선 25cm 떠서 걷던 것(터널 위 산처럼 1.8m 넘게 높은 곳은 그대로) */ /* 12-08: 단지 밖은 차도·보도 띠 노면 위를 걸음(띠가 지형보다 0.4~0.55m 위) */
  /* 12-12 루프(걷기): 단지 남쪽(121)·북쪽(130)·광장(110)·아랫단(112)이 옹벽으로 끊겨 걸어 오갈 수 없었음 → 계단탑·옹벽 계단문으로 걸어 들어가면 반대편 층으로. door: 계단문을 여기서 그려 넣는 자리(벽면 점 c, n = 낮은 쪽) */
  const STAIRS = [{ name: '외부계단 2', c: [-60.57, 39.9], n: [-.867, .498], up: 3.2, lo: 3.0 }, { name: '외부계단 3', c: [72.09, 49.1], n: [-.87, .5], up: 4.7, lo: 3.0 },
    { name: '121·122동 사이 계단', c: [-25, -5.18], n: [.502, .865], up: 3.0, lo: .9, door: true, upSub: '윗단 112~122동', dnSub: '아랫단 101~111동', dnT: '아랫단(101~111동)으로 내려왔습니다', upT: '윗단(112~122동)으로 올라왔습니다' },
    { name: '112동 앞 계단', c: [61.42, -49.16], n: [.242, .97], up: 3.0, lo: .9, door: true, upSub: '윗단 112~122동', dnSub: '아랫단 101~111동', dnT: '아랫단(101~111동)으로 내려왔습니다', upT: '윗단(112~122동)으로 올라왔습니다' }];
  const stAt = (s, top) => { const d = top ? -s.up : s.lo; return [s.c[0] + s.n[0] * d, s.c[1] + s.n[1] * d]; }; window.__walkStairs = STAIRS; /* 지도 표시용 */
  let stArmed = true, stBusy = false, stMsg = 0;
  const note = t => { const el = $('#wkNote'); if (el.textContent !== t) el.textContent = t; el.hidden = !t; };
  /* 담을 넘어 내려선 곳이 사방이 옹벽인 좁은 틈이면(점프해도 12m 밖으로 못 나감) 갇히지 않게, 거기서 점프를 누르면 뛰기 전 자리로 올라옴 */
  let pitA = null;
  const pit = (x0, z0) => { const W = window.__wallCol; if (!W) return false; const S = .8, seen = new Set(['0,0']), Q = [[0, 0, gy(x0, z0)]], c = { x: 0, z: 0 };
    for (let q = 0; q < Q.length; q++) { const [i, j, g] = Q[q]; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + u, b = j + v, k = a + ',' + b; if (seen.has(k)) continue; const x = x0 + a * S, z = z0 + b * S, h = gy(x, z); if (h - g > 1.3) continue; let hit = false; for (const f of [.5, 1]) { const px = x0 + (i + u * f) * S, pz = z0 + (j + v * f) * S; c.x = px; c.z = pz; if (oHit(px, pz) || W.push(c, g + .7, .3, px, pz)) { hit = true; break; } c.x = px; c.z = pz; collide(c); if (Math.hypot(c.x - px, c.z - pz) > .05) { hit = true; break; } } if (hit) continue; seen.add(k); if (Math.hypot(a, b) * S > 12) return false; Q.push([a, b, h]); } }
    return true; };
  const back = a => { if (stBusy) return; pitA = null; stBusy = true; $('#wkFade').style.opacity = 1; setTimeout(() => { P.x = a.x0; P.z = a.z0; P.y = gy(P.x, P.z) + EYE; footY = null; air = null; land = 0; nearCols(); note('담을 넘기 전 자리로 올라왔습니다'); stMsg = performance.now() + 2600; $('#wkFade').style.opacity = 0; stBusy = false; }, 420); };
  function stairs(mx, mz, moving) {
    if (stBusy || air) return; if (pitA && Math.hypot(P.x - pitA.x0, P.z - pitA.z0) > 30) pitA = null; let near = 1e9;
    for (const s of STAIRS) for (const top of [true, false]) { const [x, z] = stAt(s, top), r = Math.hypot(P.x - x, P.z - z); if (Math.abs(P.y - EYE - gy(x, z)) > 1.5) continue; near = Math.min(near, r);
      if (!stArmed || !moving || r > 1.3) continue; const tx = s.c[0] - P.x, tz = s.c[1] - P.z; if ((mx * tx + mz * tz) / ((Math.hypot(tx, tz) || 1) * (Math.hypot(mx, mz) || 1)) < .6) continue;
      stArmed = false; stBusy = true; $('#wkFade').style.opacity = 1;
      setTimeout(() => { const [qx, qz] = stAt(s, !top), ox = top ? s.n[0] : -s.n[0], oz = top ? s.n[1] : -s.n[1]; P.x = qx; P.z = qz; P.yaw = Math.atan2(-ox, -oz); P.pitch = -.05; P.y = gy(qx, qz) + EYE; nearCols();
        note(s.name + ' · ' + (top ? s.dnT || '아랫단으로 내려왔습니다' : s.upT || '단지 위층으로 올라왔습니다')); stMsg = performance.now() + 2600; $('#wkFade').style.opacity = 0; stBusy = false; }, 320);
      return; }
    if (near > 1.8) stArmed = true;
    if (performance.now() > stMsg) note(near < 7 && stArmed ? '계단 · 문으로 걸어가면 위·아래 층으로 이동합니다' : pitA ? '담으로 둘러싸인 곳입니다 · 점프하면 위로 올라갑니다' : ''); }

  let stG = null; /* 옹벽 계단문 그림: 걷는 화면에서만(조감도·촬영 그대로) */
  function stairDoors() {
    stG = new T.Group();
    const M = (color, roughness, metalness, x) => new T.MeshStandardMaterial(Object.assign({ color, roughness, metalness }, x));
    const door = M('#3a4048', .45, .5), steel = M('#c3c7cc', .35, .8), roof = M('#54585e', .6, .3), wall = M('#cdc9c1', .85, 0), pave = M('#a8a49c', .9, 0), glass = M('#9fc4d8', .1, .6), lamp = M('#fff6dc', .8, 0, { emissive: '#ffe9b8', emissiveIntensity: .9 });
    const box = (g, m, w, h, d, x, y, z, cast = true) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); };
    const sign = (g, text, sub, x, y, z, ry) => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#1f2a3a'; c.fillRect(0, 0, 1024, 256); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = 'bold 112px "Malgun Gothic", sans-serif'; c.fillText(text, 512, 92); c.fillStyle = '#cfe0ff'; c.font = '62px "Malgun Gothic", sans-serif'; c.fillText(sub, 512, 196);
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const o = new T.Mesh(new T.PlaneGeometry(2.4, .6), new T.MeshBasicMaterial({ map: tx, toneMapped: false })); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); box(g, roof, 2.46, .66, .04, x, y, z - Math.cos(ry) * .025, false); };
    const doorway = (g, z, f) => { box(g, door, 1.5, 2.3, .06, 0, 1.15, z + f * .03); box(g, glass, .28, 1, .02, -.36, 1.45, z + f * .07, false); box(g, steel, .05, .5, .05, .5, 1.1, z + f * .09, false);
      for (const x of [-.81, .81]) box(g, steel, .12, 2.42, .1, x, 1.21, z + f * .05); box(g, steel, 1.74, .12, .1, 0, 2.36, z + f * .05); box(g, roof, 2.6, .12, 1, 0, 2.62, z + f * .5); box(g, lamp, 1.1, .03, .25, 0, 2.54, z + f * .55, false); };
    for (const s of STAIRS) { if (!s.door) continue; const th = Math.atan2(s.n[0], s.n[1]), [lx, lz] = stAt(s, false), [hx, hz] = stAt(s, true);
      const L = new T.Group(); L.position.set(s.c[0], gy(lx, lz), s.c[1]); L.rotation.y = th; stG.add(L); doorway(L, .03, 1); sign(L, '계단 ↑ 위층', s.upSub, 0, 2.99, 1.06, 0); box(L, pave, 2.4, .04, 1.6, 0, .02, .85, false);
      const U = new T.Group(); U.position.set(s.c[0], gy(hx, hz), s.c[1]); U.rotation.y = th; stG.add(U); box(U, wall, 3, 2.7, 2.2, 0, 1.35, -1.1); box(U, roof, 3.3, .16, 2.5, 0, 2.78, -1.1); doorway(U, -2.2, -1); sign(U, '계단 ↓ 아래층', s.dnSub, 0, 2.99, -3.26, Math.PI); box(U, pave, 2.4, .04, 2.6, 0, .02, -3.5, false);
      (window.__walkBoxes = window.__walkBoxes || []).push({ cx: s.c[0] - s.n[0] * 1.1, cz: s.c[1] - s.n[1] * 1.1, ux: s.n[1], uz: -s.n[0], hx: 1.5, hz: 1.1 }); }
    { stG.updateMatrixWorld(true); const by = new Map(); /* 12-13 루프(최적화): 같은 재질 상자는 계단문 4곳을 통틀어 한 덩어리로(그리기 호출 48 → 약 15) */
      for (const g of stG.children) for (const o of g.children) if (o.geometry.type === 'BoxGeometry') { const k = o.material.uuid + o.castShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
      for (const L of by.values()) { if (L.length < 2) continue; const pos = [], nor = [], idx = []; let n = 0;
        for (const o of L) { const q = o.geometry.applyMatrix4(o.matrixWorld); pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); for (const i of q.index.array) idx.push(i + n); n += q.attributes.position.count; o.parent.remove(o); q.dispose(); }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx); const m = new T.Mesh(geo, L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = true; m.userData.noWall = true; stG.add(m); } }
    { /* 12-12 루프(걷기) 저녁: 계단문 차양 등 불빛 — 문 앞 바닥의 둥근 빛, 문·벽을 타고 내리는 빛, 문 유리로 새는 계단실 불빛(저녁 보기에서만) */
      const gt = lin => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = lin ? c.createLinearGradient(0, 0, 0, 64) : c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,196,120,1)'); g.addColorStop(lin ? .5 : .4, 'rgba(255,196,120,.4)'); g.addColorStop(1, 'rgba(255,196,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); if (lin) { const h = c.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(255,196,120,0)'); h.addColorStop(.32, 'rgba(255,196,120,1)'); h.addColorStop(.68, 'rgba(255,196,120,1)'); h.addColorStop(1, 'rgba(255,196,120,0)'); c.globalCompositeOperation = 'destination-in'; c.fillStyle = h; c.fillRect(0, 0, 64, 64); /* 양옆으로도 사라지게(네모 테두리처럼 보이던 것) */ } return new T.CanvasTexture(cv); };
      const gm = (map, opacity) => new T.MeshBasicMaterial({ map, color: map ? '#ffffff' : '#ffd9a0', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
      const pool = gm(gt(false), .5), wash = gm(gt(true), .34), win = gm(null, .6), pg = new T.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), wg = new T.PlaneGeometry(3, 2.5), ig = new T.PlaneGeometry(.26, .98), eves = [];
      const glowAt = (g, z, f) => { const E = new T.Group(), p = new T.Mesh(pg, pool), w = new T.Mesh(wg, wash), i = new T.Mesh(ig, win); p.position.set(0, .07, z + f * 1.05); w.position.set(0, 1.28, z + f * .13); i.position.set(-.36, 1.45, z + f * .1); if (f < 0) { w.rotation.y = Math.PI; i.rotation.y = Math.PI; } for (const o of [p, w, i]) { o.renderOrder = 8; E.add(o); } E.visible = !!window.__eve; g.add(E); eves.push(E); };
      let k = 0; for (const s of STAIRS) { if (!s.door) continue; glowAt(stG.children[k++], .03, 1); glowAt(stG.children[k++], -2.2, -1); }
      (window.__eveG = window.__eveG || []).push(...eves); }
    D.scene.add(stG); }


  /* 12-12 루프(걷기): 단지 안 옹벽 위(광장·아랫단·외곽길 쪽 낭떠러지) 가장자리에 난간이 없어, 못 내려가게 막힌 자리가 보이지 않는 벽처럼 느껴지던 것 → 단지 둘레와 같은 유리 난간(유리판·스테인리스 손잡이·1.5m 기둥·아래 짙은 틀)을 세움. 자리는 단 경계선 가운데 높이가 1.5m 넘게 꺼지는 구간에서, 이미 벽·건물이 막고 있는 곳과 56T 테라스 위, 계단문 앞은 뺀 나머지. 벽 정보가 다 모인 뒤 한 번 계산, 걷는 화면에서만(조감도·촬영 그대로) */
  let rlG = null, rlBusy = false;
  async function rails() { /* 12-13 루프 perf: 난간 자리 계산·모양 만들기를 한 번에 45ms 하던 것 → 3ms마다 다음 프레임으로 */ let tr = performance.now(); const rest = async () => { if (performance.now() - tr > 3) { await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); tr = performance.now(); } };
    rlG = new T.Group(); const W = window.__wallCol, lv = D.levelAt, inS = (x, z) => D.polyDist(D.SITE, x, z) < -.05, used = new Set(), runs = [], segs = [];
    for (const [Q, closed] of [...D.LVP, ...D.TZ.map(q => [q.P, 1])]) for (let i = 0; i < Q.length - (closed ? 0 : 1); i++) segs.push([Q[i], Q[(i + 1) % Q.length]]);
    for (const [A, B] of segs) { await rest(); const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < .5) continue; const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-u[1], u[0]], mine = []; let cur = null;
      for (let i = 0, N = Math.floor(L / .5); i <= N; i++) { const s = Math.min(L, i * .5), px = A[0] + u[0] * s, pz = A[1] + u[1] * s, lx = px + n[0] * .35, lz = pz + n[1] * .35, rx = px - n[0] * .35, rz = pz - n[1] * .35; let ok = false, sg = 0;
        if (inS(lx, lz) && inS(rx, rz)) { const hL = lv(lx, lz), hR = lv(rx, rz), hU = Math.max(hL, hR); if (Math.abs(hL - hR) >= 1.5) { sg = hL > hR ? 1 : -1; const ux = px + sg * n[0], uz = pz + sg * n[1], qx = px + sg * n[0] * .18, qz = pz + sg * n[1] * .18;
            if (Math.abs(lv(ux, uz) - hU) <= .3 && !D.TZ.some(q => D.inPoly(q.P, ux, uz)) && !STAIRS.some(t => Math.hypot(t.c[0] - px, t.c[1] - pz) < 2.6) && !W.push({ x: qx, z: qz }, hU, .6, qx, qz)) { const t = { x: px - sg * n[0] * .5, z: pz - sg * n[1] * .5 }, tx = t.x, tz = t.z; W.push(t, hU, .3, px + sg * n[0] * .9, pz + sg * n[1] * .9); ok = Math.hypot(t.x - tx, t.z - tz) <= .05 && !used.has(Math.round(qx / .4) + ',' + Math.round(qz / .4)); } } }
        if (ok && cur && cur.sg === sg) cur.s1 = s; else { if (cur) mine.push(cur); cur = ok ? { A, u, n, sg, s0: s, s1: s } : null; } }
      if (cur) mine.push(cur);
      for (const r of mine) { runs.push(r); for (let s = r.s0; s <= r.s1 + .01; s += .5) { const i = Math.round((r.A[0] + r.u[0] * s + r.sg * r.n[0] * .18) / .4), j = Math.round((r.A[1] + r.u[1] * s + r.sg * r.n[1] * .18) / .4); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) used.add((i + a) + ',' + (j + b)); } } } /* 같은 선이 두 경계에 겹쳐 있어도 난간은 한 줄 */
    const mk = () => ({ p: [], n: [] }), GL = mk(), ST = mk(), DK = mk(), quad = (o, a, b, c, d, nn) => { for (const q of [a, b, c, a, c, d]) { o.p.push(q[0], q[1], q[2]); o.n.push(nn[0], nn[1], nn[2]); } };
    const bar = (o, a, b, w, y0, y1) => { /* 두 점(바닥 높이 포함) 사이 띠: 폭 w, 바닥에서 y0~y1 — 비탈이면 비스듬히 */ const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, sx = -dz / l * w / 2, sz = dx / l * w / 2, N1 = [-dz / l, 0, dx / l], N2 = [dz / l, 0, -dx / l], E1 = [dx / l, 0, dz / l], E2 = [-dx / l, 0, -dz / l], V = (p, k, y) => [p[0] + sx * k, p[1] + y, p[2] + sz * k];
      quad(o, V(a, 1, y0), V(b, 1, y0), V(b, 1, y1), V(a, 1, y1), N1); quad(o, V(b, -1, y0), V(a, -1, y0), V(a, -1, y1), V(b, -1, y1), N2); quad(o, V(a, 1, y1), V(b, 1, y1), V(b, -1, y1), V(a, -1, y1), [0, 1, 0]); quad(o, V(a, -1, y0), V(b, -1, y0), V(b, 1, y0), V(a, 1, y0), [0, -1, 0]); quad(o, V(b, 1, y0), V(b, -1, y0), V(b, -1, y1), V(b, 1, y1), E1); quad(o, V(a, -1, y0), V(a, 1, y0), V(a, 1, y1), V(a, -1, y1), E2); };
    /* 12-13 루프 퀄리티업(걷기): 단 경계가 꺾이는 모퉁이에서 난간 두 줄이 1m쯤 떨어져 끊겨, 낭떠러지 쪽이 뚫려 보이던 것 → 가까운 끝끼리는 두 줄이 만나는 점까지 늘리거나 줄여 모서리에서 만나게 하고, 만나는 점이 멀면 짧은 한 칸으로 이음. 계단문 앞은 그대로 비움. 양쪽이 다른 난간에 닿는 2m 미만 짧은 줄도 세움 */
    const endP = (r, e) => { const s = e ? r.s1 : r.s0; return [r.A[0] + r.u[0] * s + r.sg * r.n[0] * .18, r.A[1] + r.u[1] * s + r.sg * r.n[1] * .18]; }, near = (r, e, d) => { const p = endP(r, e); return runs.some(q => q !== r && [0, 1].some(f => { const t = endP(q, f); return Math.hypot(t[0] - p[0], t[1] - p[1]) < d; })); }, keepR = runs.filter(r => r.s1 - r.s0 >= 2 || (r.s1 - r.s0 >= .5 && near(r, 0, 1.2) && near(r, 1, 1.2))), joins = [];
    { const done = new Set(), E = []; keepR.forEach((r, i) => [0, 1].forEach(e => E.push([i, e]))); const C = []; for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) { if (E[a][0] === E[b][0]) continue; const p = endP(keepR[E[a][0]], E[a][1]), q = endP(keepR[E[b][0]], E[b][1]), d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 2) C.push([d, E[a], E[b], p, q]); } C.sort((a, b) => a[0] - b[0]);
      for (const [d, a, b, p, q] of C) { const ka = a.join(), kb = b.join(); if (done.has(ka) || done.has(kb) || d < .03) continue; const ra = keepR[a[0]], rb = keepR[b[0]], hi = (r, e) => { const s = e ? r.s1 : r.s0; return lv(r.A[0] + r.u[0] * s + r.sg * r.n[0] * .35, r.A[1] + r.u[1] * s + r.sg * r.n[1] * .35); }, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if (Math.abs(hi(ra, a[1]) - hi(rb, b[1])) > .4 || STAIRS.some(t => Math.hypot(t.c[0] - mx, t.c[1] - mz) < 2.6) || [.15, .5, .85].some(f => { const x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f; return Object.values(D.BLD).some(B => B.pieces.some(c => Math.abs((x - c.cx) * c.ux + (z - c.cz) * c.uz) < c.L / 2 && Math.abs(-(x - c.cx) * c.uz + (z - c.cz) * c.ux) < D.DEP / 2)); }) /* 건물 모서리를 사이에 둔 끝끼리는 잇지 않음 */) continue;
        const cr = ra.u[0] * rb.u[1] - ra.u[1] * rb.u[0]; let ok = false; if (Math.abs(cr) > .12) { const dx = q[0] - p[0], dz = q[1] - p[1], ta = (dx * rb.u[1] - dz * rb.u[0]) / cr, tb = (dx * ra.u[1] - dz * ra.u[0]) / cr, xa = a[1] ? ta : -ta, xb = b[1] ? tb : -tb; if (xa > -1.2 && xa < 2 && xb > -1.2 && xb < 2 && ra.s1 - ra.s0 + xa > .4 && rb.s1 - rb.s0 + xb > .4) { if (a[1]) ra.s1 += ta; else ra.s0 += ta; if (b[1]) rb.s1 += tb; else rb.s0 += tb; ok = true; } }
        if (!ok) { const u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], n = [-u[1], u[0]], sg = lv(mx + n[0] * .4, mz + n[1] * .4) >= lv(mx - n[0] * .4, mz - n[1] * .4) ? 1 : -1; keepR.push({ A: [p[0] - sg * n[0] * .18, p[1] - sg * n[1] * .18], u, n, sg, s0: 0, s1: d }); } done.add(ka); done.add(kb); joins.push([+mx.toFixed(1), +mz.toFixed(1), +d.toFixed(2), ok ? 1 : 0]); } }
    let len = 0; for (const r of keepR) { await rest(); const L = r.s1 - r.s0; if (L < .05) continue; len += L; const k = Math.max(1, Math.round(L / 1.5)), pp = [];
      for (let i = 0; i <= k; i++) { const s = r.s0 + L * i / k, bx = r.A[0] + r.u[0] * s, bz = r.A[1] + r.u[1] * s; pp.push([bx + r.sg * r.n[0] * .18, lv(bx + r.sg * r.n[0] * .35, bz + r.sg * r.n[1] * .35), bz + r.sg * r.n[1] * .18]); }
      for (const p of pp) bar(ST, [p[0] - r.u[0] * .0225, p[1], p[2] - r.u[1] * .0225], [p[0] + r.u[0] * .0225, p[1], p[2] + r.u[1] * .0225], .045, -.02, 1.13);
      for (let i = 0; i < k; i++) { const a = pp[i], b = pp[i + 1]; quad(GL, [a[0], a[1] + .07, a[2]], [b[0], b[1] + .07, b[2]], [b[0], b[1] + 1.08, b[2]], [a[0], a[1] + 1.08, a[2]], [r.sg * r.n[0], 0, r.sg * r.n[1]]); bar(ST, a, b, .055, 1.08, 1.13); bar(DK, a, b, .07, -.02, .07); } }
    for (const [o, mat] of [[GL, new T.MeshStandardMaterial({ color: '#cfdde2', roughness: .08, metalness: .1, transparent: true, opacity: .28, depthWrite: false, side: T.DoubleSide })], [ST, new T.MeshStandardMaterial({ color: '#c9ccce', roughness: .28, metalness: .75 })], [DK, new T.MeshStandardMaterial({ color: '#4a4d50', roughness: .6, metalness: .3 })]]) { if (!o.p.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); const m = new T.Mesh(g, mat); m.userData.noWall = 1; rlG.add(m); }
    rlG.visible = on; D.scene.add(rlG); window.__walkRails = { runs: keepR.length, m: Math.round(len), joins }; }
  const railLoop = () => { const W = window.__wallCol; if (rlG || !W || !D.LVP) { rlBusy = false; return; } if (W.scan(2)) { setTimeout(railLoop, 16); return; } /* 12-13 루프 perf: 60ms마다 8ms씩 훑어 걷기 첫 몇 초 동안 네 프레임마다 한 번 끊기던 것 → 같은 양을 프레임마다 2ms씩 */ rlBusy = false; rails().catch(e => console.warn('rails', e)); };

  /* 충돌: 동(판상 조각)·코어·공동현관 상자 — 회전된 상자(OBB) */
  const ALL = [];
  for (const k in D.BLD) for (const p of D.BLD[k].pieces) ALL.push({ cx: p.cx, cz: p.cz, ux: p.ux, uz: p.uz, hx: p.L / 2 + .1, hz: D.DEP / 2 + .1 });
  let bN = 0; const boxSync = () => { const L = window.__walkBoxes || []; for (; bN < L.length; bN++) ALL.push(L[bN]); }; boxSync(); /* 화면 전용 물체(주차 차 등) — 걷기 시작 뒤에 늘어난 것도 */
  for (const e of D.WENT || []) { ALL.push({ cx: e.cx, cz: e.cz, ux: e.bux ?? e.ux, uz: e.buz ?? e.uz, hx: D.CORE_W / 2, hz: D.CORE_D / 2 }); ALL.push({ cx: e.x, cz: e.z, ux: e.ux, uz: e.uz, hx: 2.2, hz: 1.2 }); }
  if (D.POND) { const q = D.POND; ALL.push({ cx: q.cx, cz: q.cz, ux: q.ux, uz: q.uz, hx: q.hu + .45, hz: q.hv + .45 }); } /* 12-07 사용자: 저류지 울타리 안으로는 못 들어감 */
  /* 12-08 루프 walkOut: 단지 밖 건물(OSM 외곽선, 단지 로딩 중 계속 늘어남) — 20m 칸에 나눠 두고, 걷는 자리가 벽 0.35m 안이면 미끄러지듯 옆으로만 */
  const OG = new Map(); let oN = 0;
  function oGrid() { const L = D.OBLD || []; for (; oN < L.length; oN++) { const p = L[oN]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      for (let i = Math.floor((x0 - 1) / 20); i <= Math.floor((x1 + 1) / 20); i++) for (let j = Math.floor((z0 - 1) / 20); j <= Math.floor((z1 + 1) / 20); j++) { const k = i * 4099 + j; if (!OG.has(k)) OG.set(k, []); OG.get(k).push(p); } } }
  const oHit = (x, z) => { if (inSite(x, z)) return false; const L = OG.get(Math.floor(x / 20) * 4099 + Math.floor(z / 20)); return !!L && L.some(p => D.polyDist(p, x, z) < .35); };
  /* 12-08 루프 walkOut: 나무 자리(D.TREEC [x, z, 반지름]) 10m 칸 — 원 안으로 더 들어가는 걸음만 막음(처음부터 안에 있으면 나가는 건 됨) */
  const TG = new Map(); let tN = 0;
  function tGrid() { const L = D.TREEC || []; for (; tN < L.length; tN++) { const t = L[tN]; for (let i = Math.floor((t[0] - t[2]) / 10); i <= Math.floor((t[0] + t[2]) / 10); i++) for (let j = Math.floor((t[1] - t[2]) / 10); j <= Math.floor((t[1] + t[2]) / 10); j++) { const k = i * 4099 + j; if (!TG.has(k)) TG.set(k, []); TG.get(k).push(t); } } }
  const tHit = (x, z, ox, oz) => { const L = TG.get(Math.floor(x / 10) * 4099 + Math.floor(z / 10)); return !!L && L.some(t => { const d = Math.hypot(x - t[0], z - t[1]); return d < t[2] && d < Math.hypot(ox - t[0], oz - t[1]); }); };
  function nearCols() { oGrid(); boxSync(); if (window.__wallCol) window.__wallCol.scan(); cols = ALL.filter(b => Math.hypot(b.cx - P.x, b.cz - P.z) < Math.max(b.hx, b.hz) + 40); colAt = performance.now(); }
  function collide(p, r = .3) {
    const dyn = window.__carDyn; for (const b of dyn && dyn.length ? cols.concat(dyn) : cols) { /* 12-12 루프: 달리다 멈춘 차에도 부딪힘 */ const rx = p.x - b.cx, rz = p.z - b.cz; let lx = rx * b.ux + rz * b.uz, lz = -rx * b.uz + rz * b.ux;
      const qx = Math.max(-b.hx, Math.min(lx, b.hx)), qz = Math.max(-b.hz, Math.min(lz, b.hz)); let dx = lx - qx, dz = lz - qz; const d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); lx = qx + dx / d * r; lz = qz + dz / d * r; } else { const ax = b.hx - Math.abs(lx), az = b.hz - Math.abs(lz); if (ax < az) lx = Math.sign(lx || 1) * (b.hx + r); else lz = Math.sign(lz || 1) * (b.hz + r); }
      p.x = b.cx + lx * b.ux - lz * b.uz; p.z = b.cz + lx * b.uz + lz * b.ux; } }

  /* 3인칭 카메라가 벽·건물·땅에 들어가지 않는 거리: 캐릭터 어깨에서 뒤로 15cm씩 더듬어 봄 */
  const BIG = []; for (const k in D.BLD) for (const p of D.BLD[k].pieces) BIG.push([p.cx, p.cz, p.ux, p.uz, p.L / 2 + .2, D.DEP / 2 + .2, 1e9]); for (const e of D.WENT || []) { BIG.push([e.cx, e.cz, e.bux ?? e.ux, e.buz ?? e.uz, D.CORE_W / 2 + .2, D.CORE_D / 2 + .2, 1e9]); BIG.push([e.x, e.z, e.ux, e.uz, 2.4, 1.4, e.y + 3.6]); }
  const cq = { x: 0, z: 0 }; let bigN = [], bigAt = 0;
  function clearDist(ax, ay, az, dx, dy, dz, max) { if (performance.now() - bigAt > 400) { bigAt = performance.now(); bigN = BIG.filter(b => Math.hypot(b[0] - P.x, b[1] - P.z) < Math.max(b[4], b[5]) + 14); }
    for (let t = .3; t <= max; t += .15) { const x = ax + dx * t, y = ay + dy * t, z = az + dz * t; if (y < gy(x, z) + .28) return t - .15;
      for (const b of bigN) { const rx = x - b[0], rz = z - b[1]; if (y < b[6] && Math.abs(rx * b[2] + rz * b[3]) < b[4] && Math.abs(-rx * b[3] + rz * b[2]) < b[5]) return t - .15; }
      if (oHit(x, z)) return t - .15; if (window.__wallCol) { cq.x = x; cq.z = z; if (window.__wallCol.push(cq, y - 1.3, .16, x, z)) return t - .15; } } return max; }

  function entranceFor(d, ho) {
    const E = (D.WENT || []).filter(e => e.d === d); if (!E.length) return null;
    let tx = E[0].x, tz = E[0].z;
    if (ho) { const m = /^(T?)(\d{3,4})$/i.exec(ho); if (m) { const n = +m[2], v = D.unitView(d, m[1] ? -(100 + n % 100) : n); if (v && !v.err) { tx = v.x; tz = v.z; } } }
    return E.reduce((a, e) => Math.hypot(e.x - tx, e.z - tz) < Math.hypot(a.x - tx, a.z - tz) ? e : a, E[0]); }

  function start(d, ho, pick) {
    const e = entranceFor(d, ho); if (!e) return false; dong = d; newMe(pick).catch(er => console.warn('person', er));
    if (!on) saved = { near: camera.near, far: camera.far, fov: camera.fov, order: camera.rotation.order, sky: D.sky ? D.sky.scale.x : 1 };
    on = true; air = null; pitA = null; footY = null; jumpAt = -1e9; window.__walkOn = true; if (!stG) stairDoors(); stG.visible = true; if (rlG) rlG.visible = true; else if (!rlBusy) { rlBusy = true; setTimeout(railLoop, 700); } document.body.classList.add('walking'); ui.hidden = false; if (D.select) D.select(null);
    const k = 1.22 + 2.2; P.x = e.x - e.fx * k; P.z = e.z - e.fz * k; P.yaw = Math.atan2(e.fx, e.fz); P.pitch = -.04; /* 문 밖 2.2m, 건물 반대쪽(바깥)을 봄 */
    P.y = Math.max(gy(P.x, P.z), e.y - .2) + EYE;
    { const inDong = (x, z) => Object.values(D.BLD).some(b => b.pieces.some(p => { const rx = x - p.cx, rz = z - p.cz; return Math.abs(rx * p.ux + rz * p.uz) < p.L / 2 && Math.abs(-rx * p.uz + rz * p.ux) < D.DEP / 2; })); /* 12-12 루프: 116·113동처럼 문 앞 바로 옆이 옹벽이면(117동처럼 다른 건물 벽이어도) 첫 화면이 벽 정면이라 답답 → 더 트인 옆 방향을 봄 */ const y0 = D.levelAt(P.x, P.z), free = a => { for (let t = 2; t < 30; t++) { const x = P.x - Math.sin(a) * t, z = P.z - Math.cos(a) * t; if (inDong(x, z) || D.levelAt(x, z) - y0 > 2.5 || (D.polyDist(D.SITE, x, z) > -2.5 && D.groundAt(x, z) - y0 > 2.5)) return t; } return 30; }, f = free(P.yaw); if (f < 14) { const best = [1.25, -1.25, 1.75, -1.75].map(o => [free(P.yaw + o) - Math.abs(o), P.yaw + o]).sort((a, b) => b[0] - a[0])[0]; if (best[0] > f) P.yaw = best[1]; } }
    { /* 나오는 장면: 문 앞에서 걸어 나오는 모습을 앞에서 보다가 뒤로 돌아가 따라감. 아무 키나 화면을 건드리면 바로 조종 */ C3.cur = 1.2; spd = 0; const out = { x: e.x - e.fx * 1.9, z: e.z - e.fz * 1.9 }; collide(out); intro = C3.on && Math.abs(gy(out.x, out.z) - (P.y - EYE)) < .4 ? { t0: performance.now() + 60000, w: 0, dx: -e.fx, dz: -e.fz, off: Math.atan2(e.fx, e.fz) - P.yaw + Math.PI } : null; if (C3.on) P.pitch = -.12; if (intro) { P.x = out.x; P.z = out.z; } }
    controls.enabled = false; camera.near = .25; camera.far = 9000; camera.fov = isTouch && innerWidth < innerHeight ? 76 : 68; camera.rotation.order = 'YXZ'; camera.updateProjectionMatrix(); if (D.sky) D.sky.scale.setScalar(.3);
    $('#wkTop b').textContent = d + '동 공동현관 앞'; $('#wkTop span').textContent = '단지를 걸어 보세요. 동 사이 길·놀이터·상가까지 갈 수 있습니다.';
    $('#wkHome').hidden = !home; nearCols(); meetOn(); bikeMod(); return true; }
  function exit() { if (!on) return; if (ride) unride(true); $('#wkBike').hidden = true; on = false; if (meet) meet.stop(); window.__walkOn = false; if (stG) stG.visible = false; if (rlG) rlG.visible = false; if (me) me.group.visible = me.shadow.mesh.visible = false; intro = null; if (window.__treeLOD) window.__treeLOD(null); if (window.__wkFac) window.__wkFac(null); document.body.classList.remove('walking'); ui.hidden = true;
    camera.near = saved.near; camera.far = saved.far; camera.fov = saved.fov; camera.rotation.order = saved.order; camera.updateProjectionMatrix(); if (D.sky) D.sky.scale.setScalar(saved.sky);
    controls.enabled = true; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); D.goTo([P.x - fx * 160, P.y + 110, P.z - fz * 160], [P.x, P.y, P.z], 1.8);
    try { history.replaceState(null, '', location.pathname); } catch (er) {} }
  $('#wkExit').addEventListener('click', exit);
  $('#wkHome').addEventListener('click', () => { if (home && type && D.TYPE_PAGE[type]) location.href = D.TYPE_PAGE[type] + '?home=' + encodeURIComponent(home) + '&from=out'; });
  document.querySelectorAll('#bar [data-v]').forEach(b => b.addEventListener('click', exit, true));

  /* 입력 */
  addEventListener('keydown', e => { if (!on || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; keys[e.code] = true; if (intro && /^(Key[WASDQE]|Arrow)/.test(e.code)) intro.skip = 1; if (e.code === 'Space' && !e.repeat) jump(); if (e.code === 'KeyV' && !e.repeat) setView(!C3.on); if (e.code === 'KeyF' && !e.repeat) bikeKey(); if (e.code === 'Escape') exit(); if (/^Arrow|Space/.test(e.code)) e.preventDefault(); });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  let drag = null, joyId = null, jv = { x: 0, y: 0, r: 0 };
  /* 가까이/멀리: 휠, 휴대폰은 두 손가락 */
  canvas.addEventListener('wheel', e => { if (!on || !C3.on) return; e.preventDefault(); C3.d = Math.max(1.6, Math.min(8, C3.d * Math.exp(Math.max(-100, Math.min(100, e.deltaY)) * .0012))); }, { passive: false });
  const tp = new Map(); let pinch = 0; canvas.addEventListener('pointerdown', e => { if (on && e.pointerType === 'touch') { tp.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { tp.delete(e.pointerId); pinch = 0; });
  addEventListener('pointermove', e => { if (!tp.has(e.pointerId)) return; tp.set(e.pointerId, [e.clientX, e.clientY]); if (tp.size !== 2) return; drag = null; const [a, b] = [...tp.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && C3.on) C3.d = Math.max(1.6, Math.min(8, C3.d * pinch / Math.max(20, l))); pinch = l; });
  canvas.addEventListener('pointerdown', e => { if (!on) return; if (intro) intro.skip = 1; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (!on || !drag || drag.id !== e.pointerId) return; const k = isTouch ? .006 : .0042; P.yaw -= (e.clientX - drag.x) * k; P.pitch = Math.max(-1.3, Math.min(1.25, P.pitch - (e.clientY - drag.y) * k)); drag.x = e.clientX; drag.y = e.clientY; });
  addEventListener('pointerup', e => { if (drag && drag.id === e.pointerId) drag = null; }); addEventListener('pointercancel', () => { drag = null; });
  const jm = e => { if (e.pointerId !== joyId) return; const r = joy.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(dx, dy), rn = Math.max(0, Math.min(1, (l - 1.05) / .45)); if (l > 1) { dx /= l; dy /= l; } jv = { x: dx, y: dy, r: rn }; knob.style.transform = `translate(${dx * (34 + 18 * rn)}px,${dy * (34 + 18 * rn)}px)`; knob.style.background = rn > .02 ? `rgba(255,${238 - rn * 90 | 0},${225 - rn * 165 | 0},.95)` : ''; }; /* 12-08 사용자: 모바일 조이스틱을 원 밖까지 멀리 당기면 달리기 — 원 테두리(1.05배)부터 1.5배까지 당긴 만큼 걷기 1.5 → 달리기 4.5m/s(Shift와 같음), 손잡이가 바깥으로 더 따라가며 주황빛 */
  joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); jm(e); e.stopPropagation(); });
  joy.addEventListener('pointermove', jm); const je = e => { if (e.pointerId !== joyId) return; joyId = null; if (Math.hypot(jv.x, jv.y) > .25) { joyAt = performance.now(); joyDir = jv; } jv = { x: 0, y: 0, r: 0 }; knob.style.transform = ''; knob.style.background = ''; }; joy.addEventListener('pointerup', je); joy.addEventListener('pointercancel', je);

  /* 매 프레임(danji 루프에서 부름): 걷는 중이면 카메라를 맡고 true */
  /* 12-12 루프: 상단 제목이 처음 도착한 동 이름으로 남아 있던 것 → 걷는 곳에 따라 바뀜 */
  const whereAmI = () => { const near = (x, z) => Math.hypot(x - P.x, z - P.z);
    const e = (D.WENT || []).reduce((a, q) => !a || near(q.x, q.z) < near(a.x, a.z) ? q : a, null); if (e && near(e.x, e.z) < 9) return e.d + '동 공동현관 앞';
    for (const s of STAIRS) for (const top of [true, false]) { const [x, z] = stAt(s, top); if (near(x, z) < 4 && Math.abs(P.y - EYE - gy(x, z)) < 1.5) return s.name + ' 앞'; } const c = window.__court; if (c && near(c.mid[0], c.mid[1]) < 16) return '농구장'; const sw = window.__swingAt; if (sw) { const v = new T.Vector3(); sw.getWorldPosition(v); if (near(v.x, v.z) < 14) return '놀이터'; }
    if (near(157.5, 41.5) < 9) return '운동마당';
    let bd = 1e9, bk = null; for (const k in D.BLD) for (const p of D.BLD[k].pieces) { const rx = P.x - p.cx, rz = P.z - p.cz, d = Math.hypot(Math.max(0, Math.abs(rx * p.ux + rz * p.uz) - p.L / 2), Math.max(0, Math.abs(-rx * p.uz + rz * p.ux) - D.DEP / 2)); if (d < bd) { bd = d; bk = k; } }
    if (D.polyDist(D.SITE, P.x, P.z) > 2) return '단지 밖'; return bd < 22 ? bk + '동 근처' : '단지 안'; };
  setInterval(() => { if (!on) return; const t = whereAmI(), el = $('#wkTop b'); if (el.textContent !== t) el.textContent = t; }, 700);

  window.__walkTick = dt => { if (!on) return false;
    if (pitA && !air && !stBusy && performance.now() - jumpAt < 220) { jumpAt = -1e9; back(pitA); } if (!air && !stBusy && !intro && performance.now() - jumpAt < 220) { air = { y: P.y - EYE, v: JV, h: gy(P.x, P.z), x0: P.x, z0: P.z }; if (footY !== null) air.o = footY - air.y; jumpAt = -1e9; if (joyId === null && joyDir && performance.now() - joyAt < 900) air.j = joyDir; } /* 왼손 엄지 하나로도 넘게: 원에서 손을 떼고 바로 점프를 누르면 걷던 방향을 공중에서 이어 감 */
    const jv0 = jv; if (air && air.j && joyId === null) jv = air.j; try { if (ride && Math.abs(bv) * dt > .3) { const n = Math.min(4, Math.ceil(Math.abs(bv) * dt / .3)); for (let i = 1; i < n; i++) tick(dt / n); return tick(dt / n); } return tick(dt); } finally { if (air && air.j && jv === air.j || jv === joyDir && joyId === null) jv = jv0; } };
  function tick(dt) {
    const kf = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - jv.y, ks = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + jv.x, kr = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0) + (keys.KeyQ ? 1 : 0) - (keys.KeyE ? 1 : 0);
    P.yaw += kr * dt * 1.7; const x0 = P.x, z0 = P.z; if (intro && !intro.go && me && (window.__loaded || !document.getElementById('loading') || document.getElementById('loading').classList.contains('done'))) { intro.go = 1; intro.t0 = performance.now() + 350; } /* 로딩 화면이 걷힌 뒤에 나오기 시작 */ if (intro && (jv.x || jv.y)) intro.skip = 1;
    if (ride) { /* 자전거: 앞(W·원 위)으로 가속, 뒤(S)는 브레이크·천천히 뒤로, 옆(A·D·원 좌우)은 핸들 — 빠를수록 덜 꺾임 */ const tg = kf > .05 ? BIKE_V * Math.min(1, kf) : kf < -.05 ? (bv > .3 ? 0 : -2 * Math.min(1, -kf)) : 0, ac = tg > bv ? (bv < -.05 ? 10 : 4.5 + 2 * Math.max(0, 1 - bv / 6)) : kf < -.05 ? 11 : 2.2; bv += Math.sign(tg - bv) * Math.min(Math.abs(tg - bv), ac * dt); if (Math.abs(bv) < .02 && !tg) bv = 0; P.yaw -= ks * dt * (2 - .07 * Math.abs(bv)) * (bv < -.05 ? -1 : 1); }
    const mk = ride ? Math.sign(bv) : kf, ms = ride ? 0 : ks;
    const run = keys.ShiftLeft || keys.ShiftRight || jv.r > .5, sp = ride ? Math.abs(bv) * dt : (keys.ShiftLeft || keys.ShiftRight ? 4.5 : Math.max(air ? 2.2 : 0, 1.5 + 3 * jv.r)) * dt, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    const it = intro ? (performance.now() - intro.t0) / 1000 : 9, aw = it > .35 && it < 2.3 && !intro.skip; /* 나오는 장면의 자동 걸음 */
    if ((mk || ms || aw || air) && !stBusy) { const nl = Math.max(1, Math.hypot(mk, ms)), p = aw ? { x: P.x + intro.dx * 1.35 * dt, z: P.z + intro.dz * 1.35 * dt } : { x: P.x + (fx * mk + rx * ms) / nl * sp, z: P.z + (fz * mk + rz * ms) / nl * sp }; if (performance.now() - colAt > 400) nearCols(); collide(p); if (oHit(p.x, p.z)) { if (!oHit(p.x, P.z)) p.z = P.z; else if (!oHit(P.x, p.z)) p.x = P.x; else { p.x = P.x; p.z = P.z; } }
      if (window.__wallCol) { const f0 = air ? air.y - .45 : gy(P.x, P.z); window.__wallCol.push(p, f0, .3, P.x, P.z); collide(p); } /* 12-08 사용자: 건물·벽은 1층 높이(발 +0.6~2m)에서만 막고, 나무·풀은 충돌에서 뺌(나무 자리 막기 없앰) */
      const g0 = gy(P.x, P.z), dr0 = drv(P.x, P.z) > -1e8, ok = (x, z) => { const d = gy(x, z) - g0; if (air) return gy(x, z) <= air.y + .35 && (d > -1.5 || !inSite(x, z) || air.y - g0 > .95); /* 공중: 발보다 높은 땅으로는 못 가고, 낭떠러지 가장자리는 난간 높이만큼 떠 있을 때만 넘음 */ if (dr0 !== drv(x, z) > -1e8 && inSite(x, z) && inSite(P.x, P.z)) return false; /* 12-13: 지하주차장 진입 차로와 그 위 데크 사이는 옹벽 — 입구로만 드나듦 */ if (window.__libY && Math.abs(d) > .6 && window.__libY(P.x, P.z) > -1e8 !== window.__libY(x, z) > -1e8) return false; /* 12-13: 도서관 앞마당 가장자리 유리 난간·기단 옹벽 */ return d < 1.2 && (d > -1.5 || !inSite(x, z)); }; if (ok(p.x, p.z)) { P.x = p.x; P.z = p.z; } else if (ok(p.x, P.z)) P.x = p.x; else if (ok(P.x, p.z)) P.z = p.z; /* 1.2m 넘는 옹벽은 못 올라가고, 12-12: 단지 안에서는 1.5m 넘는 옹벽 아래로도 안 떨어짐(층은 계단문·바깥 길로 오감 — 격자 계산으로 갇히는 자리 0 확인, 3m 기준이면 6.1m 턱에 갇힘). 막히면 옹벽을 따라 미끄러짐 */ }
    if (ride && bv && !air && Math.hypot(P.x - x0, P.z - z0) < Math.abs(bv) * dt * .35) bv *= .35; /* 벽·옹벽에 막히면 멈춤 */
    stairs(fx * mk + rx * ms, fz * mk + rz * ms, !!(mk || ms));
    if (performance.now() - lodAt > 200 || (Math.abs(P.yaw - lodYaw) > .5 && performance.now() - lodAt > 50)) { /* 12-13 루프 perf: 빨리 돌아서면 0.2초를 안 기다리고 바로 다시 고름 */ lodYaw = P.yaw; lodAt = performance.now(); if (window.__treeLOD) window.__treeLOD(P.x, P.z); if (window.__wkFac) window.__wkFac(P.x, P.z); } /* 12-07 루프: 둘레 나무·관목만 촘촘한 모양 */
    const ty = gy(P.x, P.z) + EYE; if (air) { const h = Math.min(dt, .05); air.y += air.v * h - JG * h * h / 2; air.v = Math.max(-16, air.v - JG * h); if (air.v < 0 && air.y <= ty - EYE) { land = Math.min(1, -air.v / 11); const a0 = air; air = null; P.y = ty; if (a0.h - gy(P.x, P.z) > 1.1 && pit(P.x, P.z)) pitA = a0; } else P.y = air.y + EYE; } else P.y += (ty - P.y) * Math.min(1, dt * (ty < P.y ? 6 : 10)); land = Math.max(0, land - dt * 3.2);
    const mvx = P.x - x0, mvz = P.z - z0, ml = Math.hypot(mvx, mvz), vNow = ml < 1 ? ml / Math.max(dt, .004) : 0; spd += (vNow - spd) * Math.min(1, dt * 12);
    if (me) { const g = me.group, show = C3.on; if (ride) C3.yaw = Math.atan2(fx, fz); else if (aw) C3.yaw = Math.atan2(intro.dx, intro.dz); else if (ml > 1e-4 && vNow > .25 && ml < 1) C3.yaw = Math.atan2(mvx, mvz); let dy = C3.yaw - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (!g.visible) { g.rotation.y = C3.yaw; dy = 0; } const st = dy * Math.min(1, dt * 9); g.rotation.y += st; trn += (st / Math.max(dt, .004) - trn) * Math.min(1, dt * 6);
      { const fy = floorY(P.x, P.z); if (air) footY = Math.max(fy, air.y + (air.o || 0)); else footY = footY === null || Math.abs(fy - footY) > 1.3 ? fy : footY + (fy - footY) * Math.min(1, dt * 11); } g.position.set(P.x, footY, P.z); g.visible = me.shadow.mesh.visible = show; if (ride) { crank += bv * dt / .351 / 2.6; me.ride.c = crank; ride.m.update(dt, bv, crank); } if (show) { me.update(dt, spd, trn, air ? 1 : 0, land); me.shadow.draw(!!window.__eve, air ? floorY(P.x, P.z) : undefined); } }
    if (C3.on) { let off = 0; if (intro) { if (it > 3.9) intro = null; else { const t = Math.max(0, Math.min(1, (it - 2.1) / 1.7)); off = intro.off; off = Math.atan2(Math.sin(off), Math.cos(off)); if (Math.abs(off) < .01) off = 0; off *= 1 - t * t * (3 - 2 * t); } if (intro && intro.skip) { intro.s = (intro.s ?? 1) * Math.exp(-dt * 7); off *= intro.s; if (intro.s < .02) { intro = null; off = 0; } } }
      const H = me ? me.height : 1.7, yw = P.yaw + off, cp = Math.cos(P.pitch), bx = Math.sin(yw) * cp, by = -Math.sin(P.pitch), bz = Math.cos(yw) * cp, sd = (innerWidth < innerHeight ? .12 : C3.side) * Math.min(1, C3.cur / 2), ay = P.y - EYE + H * .90; let ax = P.x + Math.cos(yw) * sd, az = P.z - Math.sin(yw) * sd; if (window.__wallCol) { cq.x = ax; cq.z = az; if (window.__wallCol.push(cq, ay - 1.3, .2, P.x, P.z)) { ax = P.x; az = P.z; } }
      const far = clearDist(ax, ay, az, bx, by, bz, C3.d); C3.cur = far < C3.cur ? far : C3.cur + (far - C3.cur) * Math.min(1, dt * 3.5); const d = Math.max(.1, C3.cur);
      if (me && d < .55) me.group.visible = false; camera.position.set(ax + bx * d, Math.max(ay + by * d, gy(ax + bx * d, az + bz * d) + .25), az + bz * d); camera.rotation.set(P.pitch, yw, 0); camera.updateMatrixWorld(); controls.target.set(P.x, P.y, P.z); if (meet) meet.tick(dt); return true; }
    const bob = (mk || ms) && !air && !ride ? Math.sin(performance.now() * (run ? .016 : .011)) * .025 : 0;
    camera.position.set(P.x, P.y + bob, P.z); camera.rotation.set(P.pitch, P.yaw, 0); camera.updateMatrixWorld();
    controls.target.set(P.x + fx * 10, P.y, P.z + fz * 10); if (meet) meet.tick(dt);
    return true; }

  /* 자전거 목록: 데스크톱은 조감도에 세워 둔 자전거(보관대·보도 거치대), 휴대폰은 보관대 자리마다 두 대(가까이 갈 때만 그림) + 내가 내린 자리에 세운 자전거 */
  let BLn = 0; function bikes() { const SL = window.__bikeSlots || []; if (BL && BLn === SL.length && (SL.length || BL.length)) return BL; BL = BL || []; const v = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3(), ax = new T.Vector3();
    for (const s of SL.slice(BLn)) { s.m.decompose(v, q, sc); ax.set(s.ax === 'x' ? 1 : 0, 0, s.ax === 'z' ? 1 : 0).applyQuaternion(q); BL.push({ x: v.x, y: v.y, z: v.z, yaw: Math.atan2(ax.x, ax.z), col: s.col, s }); }
    BLn = SL.length; if (!SL.length && DESKLESS() && !BL.some(e => e.ph)) for (const b of window.__BKZ || []) { const f = Math.sign(-b.uz * -b.fx + b.ux * -b.fz) < 0 ? -1 : 1; for (const lx of [-.69, .91]) BL.push({ x: b.x + (b.ux * lx - b.uz * .25) * f, y: b.y + .08, z: b.z + (b.uz * lx + b.ux * .25) * f, yaw: Math.atan2(-b.uz * f, b.ux * f), col: null, ph: true }); }
    return BL; }
  const DESKLESS = () => !(window.__bikes > 0); /* 보관대 자전거를 그리지 않은 화면(휴대폰) */
  const bikeScale = () => Math.max(.74, Math.min(1.04, (me ? me.height : 1.71) / 1.71));
  function place(e) { if (e.model || !bk) return; e.model = bk.makeBike(T, { color: e.col || undefined, lite: isTouch }); e.col = e.model.color; e.model.park(true); e.model.group.position.set(e.x, e.y, e.z); e.model.group.rotation.y = e.yaw; if (e.sc) e.model.group.scale.setScalar(e.sc); D.scene.add(e.model.group); }
  function onBike(e) { if (!me || ride || !bk) return; const fy = Math.atan2(-Math.sin(P.yaw), -Math.cos(P.yaw)), d = a => Math.abs(Math.atan2(Math.sin(a - fy), Math.cos(a - fy))), by = d(e.yaw) <= d(e.yaw + Math.PI) ? e.yaw : e.yaw + Math.PI;
    if (e.s) { for (const im of e.s.ims) { im.setMatrixAt(e.s.i, ZM); im.instanceMatrix.needsUpdate = true; } e.taken = true; } else { if (e.model) { e.model.dispose(); e.model = null; } if (e.own) BL.splice(BL.indexOf(e), 1); else e.taken = true; }
    const m = bk.makeBike(T, { color: e.col || undefined, lite: isTouch }), k = bikeScale(); m.group.scale.setScalar(k); me.group.add(m.group); me.ride = { s: k, c: crank }; ride = { m, e };
    P.x = e.x; P.z = e.z; P.yaw = by + Math.PI; C3.yaw = by; me.group.rotation.y = by; bv = 0; air = null; footY = null; intro = null; bikeBtn(); }
  function unride(quiet) { if (!ride) return; const g = me && me.group, m = ride.m; ride = null; bv = 0; if (me) me.ride = null; m.dispose(); if (!g) return;
    const e = { x: P.x, y: footY === null ? floorY(P.x, P.z) : footY, z: P.z, yaw: g.rotation.y, col: m.color, own: true, sc: bikeScale() }; bikes().push(e); if (bk) place(e);
    if (!quiet) { const rx = Math.cos(g.rotation.y), rz = -Math.sin(g.rotation.y); for (const sd of [1, -1]) { const p = { x: P.x + rx * sd * .75, z: P.z + rz * sd * .75 }; collide(p); if (Math.abs(gy(p.x, p.z) - gy(P.x, P.z)) < .4 && Math.hypot(p.x - e.x, p.z - e.z) > .5) { P.x = p.x; P.z = p.z; break; } } } bikeBtn(); }
  const bikeBtn = () => { const b = $('#wkBike'), t = ride ? (isTouch ? '자전거 내리기' : '자전거 내리기 (F)') : bkNear ? (isTouch ? '자전거 타기' : '자전거 타기 (F)') : ''; b.hidden = !on || !t; if (t && b.textContent !== t) b.textContent = t; };
  const bikeKey = () => { if (!on) return; if (ride) unride(); else if (bkNear && !air && !stBusy) { if (intro) intro = null; onBike(bkNear); } };
  $('#wkBike').addEventListener('click', e => { e.stopPropagation(); bikeKey(); }); $('#wkBike').addEventListener('pointerdown', e => e.stopPropagation());
  setInterval(() => { if (!on || !bk) return; let best = null, bd = 2.1; const L = bikes(); for (const e of L) { if (e.taken) continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (e.ph) { if (d < 45) place(e); else if (d > 60 && e.model) { e.model.dispose(); e.model = null; } } if (d < bd && Math.abs(e.y - (P.y - EYE)) < 1.3) { bd = d; best = e; } } bkNear = me && !ride ? best : null; bikeBtn(); }, 250);

  /* 동 카드: 공동현관 앞에서 걸어 보기 */
  const cl = document.getElementById('cd-l'); if (cl) cl.addEventListener('click', e => { const a = e.target.closest('[data-walk]'); if (!a) return; e.preventDefault(); home = null; type = null; const d = +a.dataset.walk; import('./pick.js' + new URL(import.meta.url).search).then(m => m.pickPerson()).then(n => { if (n) start(d, null, n); }).catch(er => { console.warn('pick', er); start(d); }); }); /* 12-14 사용자: 나가기 전에 캐릭터 고르기 */

  const api = { start, exit, get meet() { return meet; }, get on() { return on; }, P, cam: C3, get me() { return me; }, jump, get air() { return air; }, get ride() { return ride; }, get bv() { return bv; }, bikes, bikeKey, get pit() { return pitA; }, get meNo() { return meNo; }, newMe };
  window.__walk = api;
  if (!isTouch && !/[?&]cap=/.test(location.search)) { /* 12-13 루프 perf: 걷기를 처음 누를 때 계단문 만들기·셰이더 준비가 몰려 멈칫하던 것 → 조감도가 다 뜬 뒤 한가할 때 미리(안 보이게) */ const prep = () => { if (stG || on) return; if (!window.__loaded) { setTimeout(prep, 1000); return; } const go = () => { if (stG || on) return; stairDoors(); stG.visible = false; try { D.renderer.compile(stG, camera, D.scene); } catch (e) { console.warn('walkPrep', e); } }; window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : go(); }; setTimeout(prep, 4000); }
  /* 주소 ?walk=109-1001&type=55A → 바로 그 동 공동현관 앞 */
  const q = new URLSearchParams(location.search), w = q.get('walk');
  if (w) { const m = /^(\d{3})(?:-(T?\d{3,4}))?$/i.exec(w); if (m) { home = m[2] ? m[1] + '-' + m[2].toUpperCase() : null; type = (q.get('type') || '').toUpperCase() || null; start(+m[1], m[2] || null, +q.get('me') || 0); } }
  return api;
}
