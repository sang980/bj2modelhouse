/* 12-15 사용자: 배드민턴 — 채팅에 '배드민턴 같이 칠 사람' 같은 말이 나오면 다른 주민 화면 오른쪽에 '같이 치기' 버튼,
   누르면 두 사람에게 '플레이' 버튼, 누가 누르든 두 사람이 주민운동시설3 코트 양쪽으로 옮겨져 경기 시작.
   친 사람이 공(셔틀콕)이 날아갈 길(출발점·떨어질 곳·걸리는 시간·높이)을 보내고, 받는 쪽은 자기 코트에서만 맞혔는지·놓쳤는지 정함. 11점 먼저 내면 이김 */
const CSS = `
#bmC{display:flex;flex-direction:column;gap:6px;align-items:stretch}#bmC[hidden],#bmH[hidden],#bmS[hidden]{display:none!important}
.bmK{display:flex;align-items:center;gap:6px;background:rgba(250,249,246,.96);border-radius:12px;padding:8px 8px 8px 12px;box-shadow:0 4px 14px rgba(0,0,0,.22);font-size:13px;line-height:1.35;word-break:keep-all}
.bmK span{flex:1;min-width:0}.bmK button{border:0;border-radius:9px;background:#e4e3de;color:#22262d;font:600 13px/1 inherit;font-family:inherit;padding:9px 11px;white-space:nowrap;cursor:pointer}.bmK button.p{background:#2f8a57;color:#fff}
#bmH{position:absolute;left:50%;top:calc(max(12px,env(safe-area-inset-top,0px)) + 64px);transform:translateX(-50%);background:rgba(20,22,26,.82);color:#fff;border-radius:14px;padding:8px 16px 9px;text-align:center;pointer-events:none;max-width:min(92vw,520px)}
#bmH b{font-size:22px;letter-spacing:.02em}#bmH small{display:block;font-size:12px;opacity:.85;margin-top:3px;word-break:keep-all}#bmH .bmB{pointer-events:auto;margin-top:7px;display:flex;gap:6px;justify-content:center}
#bmH .bmB button{border:0;border-radius:9px;background:#fff;color:#22262d;font:600 13px/1 inherit;font-family:inherit;padding:9px 12px;cursor:pointer}#bmH .bmB button.p{background:#2f8a57;color:#fff}
#bmS{position:absolute;right:max(20px,env(safe-area-inset-right,0px));bottom:calc(200px + env(safe-area-inset-bottom,0px));width:92px;height:92px;border-radius:50%;border:2px solid rgba(255,255,255,.8);background:rgba(47,138,87,.92);color:#fff;font:700 17px/1 inherit;font-family:inherit;pointer-events:auto;touch-action:none;box-shadow:0 4px 14px rgba(0,0,0,.3)}
#bmS.on{background:rgba(30,100,62,.95)}
@media (max-width:560px){#bmH{top:calc(max(12px,env(safe-area-inset-top,0px)) + 132px)}}`;
const WANT = /(배드\s*민턴|베드\s*민턴|뱃\s*민턴|배드민톤)/, ASK = /(같이|함께|칠|치|할|하실|하자|해요|사람|분|\?|ㄱ)/;
const WIN = 11, INV = 180e3, PAIR = 300e3;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === 'button') e.type = 'button'; return e; };

export function initBad(o) {
  const C = window.__bmCourt; if (!C) return null;
  const { T, P, D } = o, [cx, cz] = C.c, U = C.u, F = C.f, HL = C.L / 2, HD = C.D / 2, OA = C.L * (196 / 512), OB = C.D * (155 / 406); /* 가장 바깥 흰 선(코트 그림 512×406의 60~452, 48~358) — 가운데에서 6.13m·3.82m */
  const toW = (a, b) => [cx + U[0] * a + F[0] * b, cz + U[1] * a + F[1] * b], toC = (x, z) => { const dx = x - cx, dz = z - cz; return [dx * U[0] + dz * U[1], dx * F[0] + dz * F[1]]; };
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), tx = (to, g) => o.send({ t: 'g', to, g });
  document.head.append(el('style', '', CSS));
  const cards = el('div'); cards.id = 'bmC'; cards.hidden = true; o.box.prepend(cards);
  const hud = el('div'); hud.id = 'bmH'; hud.hidden = true; hud.setAttribute('role', 'status'); o.ui.append(hud);
  const sb = el('button', '', '치기'); sb.id = 'bmS'; sb.hidden = true; o.ui.append(sb);
  sb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sb.classList.add('on'); swing(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) sb.addEventListener(n, () => sb.classList.remove('on'));
  addEventListener('keydown', e => { if (!G || e.code !== 'KeyF' || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) swing(); }, true);

  const inv = new Map(), joiners = new Map(); let mine = 0, G = null, now = 0, cardAt = 0;
  /* 공·라켓 */
  const wm = new T.MeshStandardMaterial({ color: '#f4f2ea', roughness: .7, transparent: true, opacity: .93, side: T.DoubleSide }), ck = new T.MeshStandardMaterial({ color: '#efe9da', roughness: .6 });
  const sh = new T.Group(); { const k = new T.CylinderGeometry(.034, .012, .062, 12, 1, true); k.rotateX(-Math.PI / 2); k.translate(0, 0, -.004); sh.add(new T.Mesh(k, wm)); const c = new T.Mesh(new T.SphereGeometry(.015, 10, 8), ck); c.position.z = .036; sh.add(c); sh.scale.setScalar(2.2); sh.traverse(m => { if (m.isMesh) m.castShadow = true; }); }
  const dot = new T.Mesh(new T.CircleGeometry(.07, 16).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#10202c', transparent: true, opacity: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); dot.renderOrder = 6;
  function racket() { const g = new T.Group(), fr = new T.MeshStandardMaterial({ color: '#c8323a', roughness: .35, metalness: .3 }), mt = new T.MeshStandardMaterial({ color: '#c9ccd1', roughness: .3, metalness: .8 }), gp = new T.MeshStandardMaterial({ color: '#25272b', roughness: .8 });
    const add = (geo, m, y) => { const o2 = new T.Mesh(geo, m); o2.position.y = y; o2.castShadow = true; g.add(o2); return o2; };
    add(new T.CylinderGeometry(.015, .013, .2, 10), gp, .06); add(new T.CylinderGeometry(.0045, .0045, .23, 6), mt, .27); add(new T.TorusGeometry(.1, .007, 6, 28), fr, .48).scale.set(.82, 1.12, 1);
    add(new T.CircleGeometry(.1, 24), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .28, side: T.DoubleSide, depthWrite: false }), .48).scale.set(.82, 1.12, 1); return g; }
  function hold(p, rk) { if (!p || !p.hand) return null; if (!rk) rk = racket(); const K = p.height / 1.71; rk.position.set(0, .07 * K, .01); rk.rotation.set(.15, 0, 0); p.hand.add(rk); p.rk = true; return rk; }
  function drop(p, rk) { if (rk && rk.parent) rk.parent.remove(rk); if (p) { p.rk = false; p.swing = null; } if (rk) rk.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); }

  /* 오른쪽 카드 */
  function draw() { cards.replaceChildren(); const t = now || performance.now();
    if (!G) { for (const [id, v] of [...inv]) { if (t - v.at > (v.st === 'ask' ? INV : PAIR) || !o.all.has(id)) { inv.delete(id); continue; } const r = el('div', 'bmK');
        if (v.st === 'ask') { const b = el('button', 'p', '같이 치기'); b.onclick = () => { v.st = 'in'; v.at = performance.now(); tx(id, { k: 'join' }); draw(); }; r.append(el('span', '', '🏸 ' + v.n + ' 님: 배드민턴 같이 쳐요'), b); }
        else { const b = el('button', 'p', '플레이'), x = el('button', '', '취소'); b.onclick = () => go(id, v.n, false); x.onclick = () => { tx(id, { k: 'no' }); inv.delete(id); draw(); }; r.append(el('span', '', '🏸 ' + v.n + ' 님과 배드민턴 — 준비되면 플레이'), b, x); } cards.append(r); }
      for (const [id, v] of [...joiners]) { if (t - v.at > PAIR || !o.all.has(id)) { joiners.delete(id); continue; } const r = el('div', 'bmK'), b = el('button', 'p', '플레이'), x = el('button', '', '거절'); b.onclick = () => go(id, v.n, true); x.onclick = () => { tx(id, { k: 'no' }); joiners.delete(id); draw(); }; r.append(el('span', '', '🏸 ' + v.n + ' 님이 같이 치려고 합니다'), b, x); cards.append(r); }
      if (mine && t - mine > INV) mine = 0; if (mine && !joiners.size) { const r = el('div', 'bmK'), x = el('button', '', '취소'); x.onclick = () => { mine = 0; draw(); }; r.append(el('span', '', '🏸 같이 칠 사람을 기다리는 중…'), x); cards.append(r); } }
    cards.hidden = !cards.childElementCount; }

  /* 경기 */
  const gnd = (x, z) => { try { return o.ground(x, z); } catch (e) { return P.y - 1.6; } }, Cy = () => gnd(cx, cz);
  function go(id, n, host) { tx(id, { k: 'go', h: host ? 1 : 0 }); start(id, n, host); }
  function start(id, n, host) { if (G) end(); inv.clear(); joiners.clear(); mine = 0; draw(); o.calm();
    G = { id, n, side: host ? -1 : 1, s: [0, 0], srv: host ? 'me' : 'op', fl: null, rest: 0, over: false, swAt: -1e9, sw: -1, osw: -1, rk: null, ork: null }; place(); sb.hidden = !o.isTouch; hudDraw();
    o.note('배드민턴 시작! ' + (o.isTouch ? '치기 버튼' : 'F 키') + '로 칩니다. 공이 가까이 오면 치세요. 11점 먼저 내면 이깁니다.'); }
  function place() { const [x, z] = toW(G.side * 4, 0); o.jump(x, z, Math.atan2(x - cx, z - cz)); }
  function end(why) { if (!G) return; const q = o.all.get(G.id); drop(o.me(), G.rk); drop(q && q.me, G.ork); if (sh.parent) sh.parent.remove(sh); if (dot.parent) dot.parent.remove(dot); G = null; hud.hidden = true; sb.hidden = true; if (why) o.note(why); draw(); }
  function quit() { if (!G) return; tx(G.id, { k: 'bye' }); end('배드민턴을 마쳤습니다.'); }
  function hudDraw() { if (!G) return; hud.replaceChildren(); const q = o.all.get(G.id), b = el('b', '', '나 ' + G.s[0] + ' : ' + G.s[1] + ' ' + (q ? q.n : G.n));
    const s = el('small', '', G.over ? (G.s[0] > G.s[1] ? '이겼습니다! 🎉' : '졌습니다. 한 판 더?') : G.srv === 'me' && !G.fl ? '내 서브 — ' + (o.isTouch ? '치기 버튼을' : 'F 키를') + ' 누르세요' : G.srv === 'op' && !G.fl ? '상대 서브를 기다리는 중' : '공이 오면 ' + (o.isTouch ? '치기' : 'F') + ' · 빨리 뛰려면 ' + (o.isTouch ? '조이스틱 끝까지' : 'Shift'));
    const B = el('div', 'bmB'); if (G.over) { const a = el('button', 'p', '한 판 더'); a.onclick = () => { tx(G.id, { k: 're' }); again(); }; B.append(a); } const x = el('button', '', '그만하기'); x.onclick = quit; B.append(x); hud.append(b, s, B); hud.hidden = false; }
  function again() { if (!G) return; G.s = [0, 0]; G.over = false; G.fl = null; G.srv = G.side < 0 ? 'me' : 'op'; place(); hudDraw(); }
  const hand = (x, z, yaw, side) => { const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw); return [x + fx * .45 - rx * .25 * side, gnd(x, z) + 1.0, z + fz * .45 - rz * .25 * side]; };
  function myHand() { const w = o.who(); return hand(P.x, P.z, w ? w.yaw : P.yaw + Math.PI, 1); }
  function swing() { if (!G) return; G.swAt = now; if (G.sw < 0 || G.sw > .6) G.sw = 0; if (G.over) return; if (G.srv === 'me' && !G.fl && now > G.rest) hit(myHand(), true); }
  function hit(p, serve) { const w = o.who(), yaw = w ? w.yaw : P.yaw + Math.PI, [a0, b0] = toC(p[0], p[2]), opp = -G.side, d = serve ? rnd(2.4, 5.2) : rnd(2.2, 6.6), at = opp * d, [fa, fb] = [Math.sin(yaw) * U[0] + Math.cos(yaw) * U[1], Math.sin(yaw) * F[0] + Math.cos(yaw) * F[1]];
    let bt = fa * opp > .25 ? b0 + fb / fa * (at - a0) : rnd(-3, 3); if (serve) bt = -b0 * .6 + rnd(-1.2, 1.2); bt = clamp(bt + rnd(-.7, .7), -HD + .8, HD - .8);
    const [qx, qz] = toW(at, bt), dist = Math.hypot(qx - p[0], qz - p[2]), T2 = +(1.2 + dist * .06 + rnd(0, .3)).toFixed(3), h = +rnd(serve ? 2.6 : 2.4, serve ? 3.6 : 4.6).toFixed(2), P2 = p.map(v => +v.toFixed(2)), Q = [+qx.toFixed(2), +qz.toFixed(2)];
    G.fl = { p: P2, q: Q, T: T2, h, t0: now, by: 'me', dead: false }; G.srv = null; tx(G.id, { k: 'hit', p: P2, q: Q, T: T2, h }); hudDraw(); }
  function at(fl, u) { const uu = Math.min(1, Math.max(0, u)), s = (1 - Math.exp(-1.7 * uu)) / (1 - Math.exp(-1.7)), x = fl.p[0] + (fl.q[0] - fl.p[0]) * s, z = fl.p[2] + (fl.q[1] - fl.p[2]) * s, y0 = fl.p[1], yg = gnd(fl.q[0], fl.q[1]) + .04, yA = Cy() + fl.h, c = 2 * yA - (y0 + yg) / 2;
    return [x, (1 - uu) * (1 - uu) * y0 + 2 * uu * (1 - uu) * c + uu * uu * yg, z]; }
  function point(win) { if (win) G.s[0]++; else G.s[1]++; G.srv = win ? 'me' : 'op'; G.rest = now + 1300; if (Math.max(...G.s) >= WIN) G.over = true; hudDraw(); }

  function got(d) { const g = d.g, id = d.id; if (!g) return;
    if (g.k === 'join') { if (!mine || G) return tx(id, { k: 'no' }); joiners.set(id, { n: d.n, at: performance.now() }); o.note(d.n + ' 님이 배드민턴을 같이 치려고 합니다. 플레이를 누르면 시작합니다.'); draw(); return; }
    if (g.k === 'go') { const v = inv.get(id); if (G || !((v && v.st === 'in') || joiners.has(id))) return tx(id, { k: 'no' }); start(id, d.n, !!(joiners.has(id) && !v)); return; }
    if (g.k === 'no') { const had = inv.has(id) || joiners.has(id); inv.delete(id); joiners.delete(id); if (had) o.note(d.n + ' 님이 이번에는 치지 않습니다.'); draw(); return; }
    if (!G || id !== G.id) return;
    if (g.k === 'hit' && Array.isArray(g.p) && g.p.length === 3 && Array.isArray(g.q) && g.q.length === 2 && [...g.p, ...g.q, g.T, g.h].every(Number.isFinite)) { G.fl = { p: g.p, q: g.q, T: clamp(g.T, .6, 4), h: clamp(g.h, 1, 8), t0: now, by: 'op', dead: false }; G.srv = null; G.osw = 0; hudDraw(); }
    else if (g.k === 'pt') { if (G.fl) G.fl.dead = true; point(true); }
    else if (g.k === 'out') { if (G.fl) G.fl.dead = true; o.note('아웃! 내 공이 선 밖에 떨어져 상대 점수입니다.'); point(false); }
    else if (g.k === 're') again();
    else if (g.k === 'bye') end((G.n || '상대') + ' 님이 경기를 마쳤습니다.'); }
  function chat(d, me) { if (!WANT.test(d.m) || !ASK.test(d.m) || G) return; if (me) { mine = performance.now(); o.note('같이 칠 사람이 ‘같이 치기’를 누르면 오른쪽에 플레이 버튼이 나옵니다.'); } else if (!inv.has(d.id) || inv.get(d.id).st === 'ask') inv.set(d.id, { n: d.n, at: performance.now(), st: 'ask' }); draw(); }
  function out(id) { inv.delete(id); joiners.delete(id); if (G && G.id === id) end('상대가 나가서 경기가 끝났습니다.'); else draw(); }

  function tick(dt) { now = performance.now(); if (!G) { if (now - cardAt > 2000 && !cards.hidden) { cardAt = now; draw(); } return; }
    const q = o.all.get(G.id); if (!q) return end('상대가 나가서 경기가 끝났습니다.');
    const me = o.me(); if (me && me.hand && !G.rk) G.rk = hold(me); if (q.me && q.me.hand && !G.ork) G.ork = hold(q.me);
    /* 내 코트 안에서만 */
    { const [a, b] = toC(P.x, P.z), s = G.side, aa = s * clamp(a * s, .8, HL - .2), bb = clamp(b, -HD + .3, HD - .3); if (Math.abs(aa - a) > 1e-3 || Math.abs(bb - b) > 1e-3) { const [x, z] = toW(aa, bb); P.x = x; P.z = z; } }
    if (G.sw >= 0) { G.sw += dt / .42; if (me) me.swing = G.sw < 1 ? G.sw : null; if (G.sw >= 1) G.sw = -1; } if (G.osw >= 0) { G.osw += dt / .42; if (q.me) q.me.swing = G.osw < 1 ? G.osw : null; if (G.osw >= 1) G.osw = -1; }
    if (!sh.parent) D.scene.add(sh, dot);
    let p;
    if (G.fl && !(G.fl.dead && now > G.rest)) { const fl = G.fl, u = (now - fl.t0) / 1000 / fl.T; p = at(fl, u);
      if (fl.by === 'op' && !fl.dead) { const gy = gnd(P.x, P.z), r = Math.hypot(p[0] - P.x, p[2] - P.z);
        if (now - G.swAt < 420 && r < 1.9 && p[1] - gy > .15 && p[1] - gy < 3.4 && u < 1.02) { fl.dead = true; hit(p, false); return tick(0); }
        if (u >= 1) { fl.dead = true; const [la, lb] = toC(fl.q[0], fl.q[1]), inC = Math.abs(la) <= OA + .03 && Math.abs(lb) <= OB + .03; if (inC) { tx(G.id, { k: 'pt' }); point(false); } else { tx(G.id, { k: 'out' }); o.note('아웃! 상대 공이 선 밖에 떨어져 내 점수입니다.'); point(true); } } } /* 12-16 사용자(가장 바깥 선 밖에 떨어져도 친 사람 점수가 오름): 떨어진 자리가 가장 바깥 흰 선(선 위는 안) 밖이면 아웃 — 친 사람이 점수를 잃음 */
      const n = at(fl, u + .02); if (u < 1) { sh.position.set(...p); sh.lookAt(n[0], n[1], n[2]); } else { sh.position.set(p[0], p[1] - .02, p[2]); sh.rotation.set(1.2, 0, 0); } }
    else { if (G.fl && G.fl.dead) G.fl = null; if (G.srv === 'me' && now > G.rest) p = myHand(); else if (G.srv === 'op') p = hand(q.x, q.z, q.me ? q.me.group.rotation.y : q.a || 0, 1); else p = null;
      if (p) { sh.position.set(...p); sh.rotation.set(-Math.PI / 2, 0, 0); } if (G.rest && now > G.rest) { G.rest = 0; hudDraw(); } }
    sh.visible = dot.visible = !!p; if (p) dot.position.set(p[0], gnd(p[0], p[2]) + .02, p[2]); }

  return { got, chat, out, tick, stop: () => { if (G) tx(G.id, { k: 'bye' }); end(); inv.clear(); joiners.clear(); mine = 0; draw(); }, get on() { return !!G; } };
}
