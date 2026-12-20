/* 12-19 사용자 '단지 고양이 돌보기': 공동현관 옆 길고양이 23마리에게 하루 한 번 밥 주기·쓰다듬기로 친해지기.
   - 고양이마다 이름이 있고, 나와의 친밀도(하트 0~100)를 따로 기억함. 오늘 아직 밥을 안 준 고양이 머리 위엔 밥그릇 표시
   - 밥 주기: 하루 한 번(고양이마다) 그릇을 놓아 주면 고개를 숙여 먹음 +8, 여러 날 이어 주면 덤(최대 +4). 며칠 안 오면 하루 3씩 줄어듦
   - 쓰다듬기(기존 F/단추): ♥+2는 같은 고양이 10분 간격으로 하루 세 번까지(12-20), 그냥 쓰다듬기는 언제나
   - 단계: 낯가림(0) → 관심(15) → 친구(40) → 단짝(70). 단짝이면 '같이 산책'으로 내 뒤를 총총 따라옴
   - 저장: 이 브라우저(bjCat) + 로그인했으면 회원 계정(서버 /hd 'mh:cat')에도 — 다른 기기에서도 같은 친밀도 */
import { SERVER } from './meet-config.js';

const NAMES = ['치즈', '구름', '먹물', '호박', '고등어', '양말', '눈송이', '크림', '호두', '잿빛', '망고', '단추', '두부', '라떼', '모카', '콩이', '보리', '짱아', '나비', '순무', '꼬마', '밤이', '별이'];
const LV = [[70, '단짝'], [40, '친구'], [15, '관심'], [0, '낯가림']];
const KEY = 'bjCat', SK = 'mh:cat', DAYMS = 864e5;
const day = (t = Date.now()) => { const d = new Date(t + 9 * 36e5); return d.toISOString().slice(0, 10); }; /* 한국 날짜 */
const dnum = s => Math.round(Date.parse(s + 'T00:00:00Z') / DAYMS);
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };

export function initCatCare(T, D) {
  if (window.__catCare) return window.__catCare;
  let st = { v: 1, at: 0, c: {} }; try { const s = JSON.parse(get(KEY) || 'null'); if (s && s.c) st = s; } catch (e) {}
  const rec = i => st.c[i] || (st.c[i] = { h: 0, fd: '', sk: 0, pd: '', pn: 0 });
  /* 며칠 안 왔으면 줄이기(마지막으로 밥 준 다음 날부터 하루 3) */
  const decay = () => { const today = dnum(day()); for (const k in st.c) { const r = st.c[k]; if (!r.fd) continue; const miss = today - dnum(r.fd) - 1, done = r.dc || 0; if (miss > done) { r.h = Math.max(0, r.h - (miss - done) * 3); r.dc = miss; if (miss > 0) r.sk = 0; } } };
  decay();
  const tok = () => get('bjTok');
  let pushT = 0; const save = () => { st.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} clearTimeout(pushT); pushT = setTimeout(() => { if (!tok() || !SERVER) return; fetch(SERVER + '/hd', { method: 'PUT', headers: { Authorization: 'Bearer ' + tok(), 'Content-Type': 'application/json' }, body: JSON.stringify({ k: SK, v: JSON.stringify(st), at: st.at }) }).catch(() => {}); }, 1500); };
  /* 회원 계정 것과 맞추기: 더 새것을 씀 */
  if (tok() && SERVER) fetch(SERVER + '/hd?k=' + SK, { headers: { Authorization: 'Bearer ' + tok() } }).then(r => r.status === 200 ? r.json() : null).then(j => { const s = j && j[SK]; if (!s || !s.v) { if (st.at) save(); return; }
    if (s.at > (st.at || 0)) { try { const n = JSON.parse(s.v); if (n && n.c) { const M = new Map(); for (const e of [...(st.log || []), ...(n.log || [])]) if (Array.isArray(e)) M.set(e[0] + ':' + e[1], e); n.log = [...M.values()].sort((a, b) => a[1] - b[1]).slice(-3000); st = n; decay(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} paint(true); } } catch (e) {} } else if (st.at > s.at) { try { const n = JSON.parse(s.v), M = new Map(); for (const e of [...(n.log || []), ...(st.log || [])]) if (Array.isArray(e)) M.set(e[0] + ':' + e[1], e); st.log = [...M.values()].sort((a, b) => a[1] - b[1]).slice(-3000); } catch (e) {} save(); } }).catch(() => {});

  const lv = h => LV.find(([m]) => h >= m)[1];
  const hearts = h => { const n = Math.round(h / 20); return '♥'.repeat(n) + '♡'.repeat(5 - n); };

  /* ───── 화면 ───── */
  const css = document.createElement('style'); css.textContent = `
#ccCard{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(164px + env(safe-area-inset-bottom,0px));min-width:250px;max-width:92vw;background:rgba(255,253,248,.96);color:#2a2622;border-radius:16px;padding:11px 14px 12px;box-shadow:0 6px 22px rgba(0,0,0,.28);pointer-events:auto;font:14px/1.4 "Noto Sans KR",system-ui,sans-serif;text-align:center}
#ccCard b{font-size:16px}#ccCard .h{color:#e2526f;letter-spacing:1px;font-size:15px}#ccCard .s{font-size:12px;color:#7a716a;margin-top:2px}
#ccCard .r{display:flex;gap:8px;justify-content:center;margin-top:9px}#ccCard button{border:0;border-radius:20px;padding:9px 15px;font:600 14px inherit;font-family:inherit;cursor:pointer;background:#f08a24;color:#fff}#ccCard button.g{background:#e6e1da;color:#3b352f}#ccCard button[disabled]{opacity:.5;cursor:default}
#ccToast{position:absolute;left:50%;top:22%;transform:translateX(-50%);background:rgba(40,34,30,.86);color:#fff;border-radius:22px;padding:10px 18px;font:600 15px "Noto Sans KR",system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .3s;white-space:nowrap}
#wkUI.t #ccCard{bottom:auto;top:calc(max(12px,env(safe-area-inset-top,0px)) + 96px)}`;
  document.head.append(css);
  const host = () => document.getElementById('wkUI') || document.body;
  const card = document.createElement('div'); card.id = 'ccCard'; card.hidden = true; const toastEl = document.createElement('div'); toastEl.id = 'ccToast';
  for (const t of ['pointerdown', 'touchstart', 'mousedown', 'click']) card.addEventListener(t, e => e.stopPropagation());
  let tt = 0; const toast = s => { if (!toastEl.parentNode) host().append(toastEl); toastEl.textContent = s; toastEl.style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => toastEl.style.opacity = 0, 2600); };

  /* 밥그릇 표시(머리 위) · 밥그릇(바닥) */
  const icon = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(32, 30, 26, 0, 7); g.fill(); g.fillStyle = '#e07b2a'; g.beginPath(); g.ellipse(32, 38, 17, 9, 0, 0, Math.PI); g.fill(); g.fillRect(15, 34, 34, 4); g.fillStyle = '#8b5a2b'; for (const [x, y] of [[24, 31], [31, 29], [38, 31], [28, 27], [35, 27]]) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const HT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ff5d7a'; g.beginPath(); g.moveTo(32, 54); g.bezierCurveTo(4, 34, 8, 8, 32, 20); g.bezierCurveTo(56, 8, 60, 34, 32, 54); g.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const bowlGeo = new T.CylinderGeometry(.075, .055, .04, 18), bowlMat = new T.MeshStandardMaterial({ color: '#d9742a', roughness: .5 }), kibGeo = new T.SphereGeometry(.06, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), kibMat = new T.MeshStandardMaterial({ color: '#8b5a2b', roughness: .9 });

  let cats = null; const init = () => { const L = window.__cats; if (!L || !L.length) return false;
    cats = L.map((c, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: icon, transparent: true, depthWrite: false })); s.scale.setScalar(.2); s.visible = false; c.C.parent.add(s);
      return { c, i, name: NAMES[i % NAMES.length], home: { x: c.C.position.x, y: c.C.position.y, z: c.C.position.z, r: c.C.rotation.y }, ic: s, eat: 0, bowl: null, petT: 0, petOn: false }; }); return true; };

  const fx = []; const heartsUp = (x, y, z, n = 5) => { const scn = cats[0].c.C.parent; for (let k = 0; k < n; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: HT, transparent: true, depthWrite: false })); s.scale.setScalar(.15); s.position.set(x + (Math.random() - .5) * .3, y + .35 + k * .05, z + (Math.random() - .5) * .3); s.userData.t = -k * .18; scn.add(s); fx.push(s); } };

  const P = () => window.__walk && window.__walk.P;
  const fedToday = () => cats ? cats.filter(k => (st.c[k.i] || {}).fd === day()).length : 0;
  let near = null, follow = null, trail = [];

  /* 12-20 사용자: 쓰다듬기 다시(카드 단추) — 캐릭터가 쪼그려 앉아 쓰다듬고, 2초 지나면 하루 3번까지 ♥+2 */
  const petLeft = r => (r.pd === day() ? 3 - (r.pn || 0) : 3) > 0;
  /* 12-20 사용자: 3번 다 쓰다듬으면 카드의 쓰다듬기 단추는 꺼짐(오늘 쓰다듬기 끝) */ /* 12-20 사용자: ♥+2는 연달아 안 되게 — 같은 고양이는 10분 넘게 띄워서 하루 3번까지. 그냥 쓰다듬기는 언제나 됨 */
  const PET_GAP = 10 * 60 * 1000, petWait = r => Math.max(0, (r.pt || 0) + PET_GAP - Date.now());
  function petAward(k, hearts) { const rr = rec(k.i), t = day(); if (rr.pd !== t) { rr.pd = t; rr.pn = 0; }
    if (rr.pn >= 3) { toast('🐱 ' + k.name + ' 골골골… (오늘 ♥는 3번 다 받았어요)'); return; }
    const w = petWait(rr); if (w > 0) { toast('🐱 ' + k.name + ' 골골골… (♥+2는 ' + Math.ceil(w / 60000) + '분 뒤에 또 받을 수 있어요)'); return; }
    rr.pn++; rr.pt = Date.now(); rr.h = Math.min(100, rr.h + 2); save(); if (hearts) hearts(); toast('🐱 ' + k.name + ' 골골골… ♥+2 (오늘 ' + rr.pn + '/3)'); paint(true); }
  function pet(k) { const W = window.__walk, L = window.__cats, e = L && L.__e && L.__e.find(q => q.c === k.c); if (W && W.startAct && e && !W.act && !e.busy) { W.startAct(e); return; }
    petAward(k, () => heartsUp(k.c.C.position.x, k.c.C.position.y, k.c.C.position.z)); }
  function feed(k) { const r = rec(k.i), t = day(); if (r.fd === t) { toast(k.name + '는 오늘 벌써 먹었어요. 내일 또 와 주세요!'); return; }
    const yest = day(Date.now() - DAYMS); r.sk = r.fd === yest ? (r.sk || 0) + 1 : 1; r.fd = t; r.dc = 0; const add = 8 + Math.min(4, r.sk - 1); r.h = Math.min(100, r.h + add); /* 12-20 사용자: 밥 준 기록도 모두 서버에(회원 계정 mh:cat) — 최근 3000번까지 */ (st.log = st.log || []).push([k.i, Date.now()]); if (st.log.length > 3000) st.log.splice(0, st.log.length - 3000); save();
    const c = k.c.C, f = c.rotation.y; if (k.bowl) { k.bowl.parent.remove(k.bowl); } const b = new T.Group(); b.add(new T.Mesh(bowlGeo, bowlMat)); const kb = new T.Mesh(kibGeo, kibMat); kb.scale.set(1, .35, 1); kb.position.y = .012; b.add(kb); b.position.set(c.position.x + Math.sin(f) * .3, c.position.y + .02, c.position.z + Math.cos(f) * .3); c.parent.add(b); k.bowl = b; k.bowlT = 25; k.eat = 6;
    heartsUp(c.position.x, c.position.y, c.position.z); const L0 = lv(r.h - add), L1 = lv(r.h);
    toast(L1 !== L0 ? '🐱 ' + k.name + '와(과) ' + L1 + ' 사이가 됐어요!' + (L1 === '단짝' ? ' 이제 같이 산책할 수 있어요' : '') : '🐱 ' + k.name + ' 냠냠! ♥+' + add + (r.sk > 1 ? ' (' + r.sk + '일 연속)' : '')); paint(true); }

  function walkWith(k) { if (follow === k) { follow = null; toast(k.name + '가 집(공동현관)으로 돌아가요'); goHome(k); paint(true); return; }
    if (follow) goHome(follow); follow = k; const p = P(); trail = [[p.x, p.z]]; toast('🐾 ' + k.name + '가 뒤를 따라와요'); paint(true); }
  function goHome(k) { const c = k.c.C, h = k.home; c.position.set(h.x, h.y, h.z); c.rotation.y = h.r; if (follow === k) follow = null; }

  let last = '';
  function paint(force) { const k = near; if (!k) { if (!card.hidden) card.hidden = true; return; } const r = rec(k.i), fedNow = r.fd === day(), l = lv(r.h), can = r.h >= 70;
    const sig = [k.i, r.h, fedNow, follow === k, fedToday(), r.pn, r.pd].join(); if (!force && sig === last && !card.hidden) return; last = sig;
    if (!card.parentNode) host().append(card); card.hidden = false;
    card.innerHTML = `<b>🐱 ${k.name}</b> · ${l}<div class="h">${hearts(r.h)} <span style="color:#7a716a;font-size:12px">${r.h}/100</span></div><div class="s">${fedNow ? '오늘 밥 먹었어요' + (r.sk > 1 ? ' · ' + r.sk + '일 연속' : '') : '배고파요! 밥을 주세요'} · 오늘 밥 준 고양이 ${fedToday()}/${cats.length}</div>
      <div class="r"><button type="button" data-a="f"${fedNow ? ' disabled' : ''}>밥 주기</button><button type="button" data-a="p"${!petLeft(r) ? ' disabled' : ''} title="${!petLeft(r) ? '오늘 쓰다듬기 3번을 다 했어요 — 내일 또 쓰다듬어 주세요' : petWait(r) > 0 ? '♥+2는 ' + Math.ceil(petWait(r) / 60000) + '분 뒤에 또 — 그냥 쓰다듬기는 돼요' : '2초 쓰다듬으면 ♥+2 (10분 간격, 하루 3번)'}">${!petLeft(r) ? '오늘 쓰다듬기 끝' : '쓰다듬기'}</button>${can || follow === k ? `<button type="button" class="g" data-a="w">${follow === k ? '집에 데려다 주기' : '같이 산책'}</button>` : `<button type="button" class="g" disabled title="단짝(♥70)이 되면 같이 산책할 수 있어요">산책은 단짝부터</button>`}<button type="button" class="g" data-a="l">밥 준 기록</button></div><div class="lg" hidden style="margin-top:6px;max-height:120px;overflow:auto;font-size:12px;color:#5d554e"></div>`;
    card.querySelector('[data-a=f]').onclick = () => feed(k); { const pb = card.querySelector('[data-a=p]'); if (pb) pb.onclick = () => pet(k); } card.querySelector('[data-a=l]').onclick = () => { const box = card.querySelector('.lg'); box.hidden = !box.hidden; if (box.hidden) return; const L = (st.log || []).filter(e => e[0] === k.i).slice(-30).reverse();
      box.textContent = ''; const h = document.createElement('div'); h.style.fontWeight = '700'; h.textContent = k.name + '에게 밥 준 횟수 ' + (st.log || []).filter(e => e[0] === k.i).length + '번' + (tok() ? ' · 회원 계정에 저장됨' : ' · 로그인하면 회원 계정에 저장돼요'); box.append(h);
      if (!L.length) { const d = document.createElement('div'); d.textContent = '아직 기록이 없어요'; box.append(d); } for (const e of L) { const d = document.createElement('div'); d.textContent = '🍚 ' + new Date(e[1]).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' }); box.append(d); } }; const w = card.querySelector('[data-a=w]'); if (w && !w.disabled) w.onclick = () => walkWith(k); }

  addEventListener('keydown', e => { if (e.code === 'KeyG' && near && window.__walkOn && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) feed(near); });

  let prev = performance.now();
  const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.1, (now - prev) / 1000); prev = now; if (!cats && !init()) return; const on = !!window.__walkOn, p = P(), w = window.__walk;
    if (!on || !p) { if (follow) goHome(follow); near = null; paint(); for (const k of cats) k.ic.visible = false; return; }
    const busy = w && (w.ride || (w.act && w.act.k !== 'cat')); let best = null, bd = 3;
    for (const k of cats) { const c = k.c.C, d = Math.hypot(p.x - c.position.x, p.z - c.position.z), r = st.c[k.i];
      k.ic.visible = c.visible && d < 25 && !(r && r.fd === day()) && k !== follow; if (k.ic.visible) k.ic.position.set(c.position.x, c.position.y + .55 + Math.sin(now / 400 + k.i) * .03, c.position.z);
      if (d < bd && c.visible) { bd = d; best = k; }
      /* 먹는 모습: 고개 숙여 오물오물 */ if (k.eat > 0) { k.eat -= dt; k.c.head.rotation.x = .55 + Math.sin(now / 110) * .12; k.c.head.rotation.y *= .8; }
      if (k.bowl && (k.bowlT -= dt) < 0) { k.bowl.parent.remove(k.bowl); k.bowl = null; }
      /* 쓰다듬기(walk.js가 c.pet을 갱신) → 2초 넘게 쓰다듬으면 하루 3번까지 ♥+2 */ const petting = now - k.c.pet < 1500; /* 12-20: 느린 화면(휴대폰)에서 0.3초 안에 다음 프레임이 안 와 쓰다듬기가 계속 끊기던 것 */
      if (petting) { k.petT += dt; if (k.petT > 2 && !k.petOn) { k.petOn = true; petAward(k); } } else { k.petT = 0; k.petOn = false; } }
    near = busy ? null : best; paint();
    /* 같이 산책: 내가 지나간 길을 1.3m 뒤에서 총총 따라옴(벽을 뚫지 않게 내 발자취를 따라감) */
    if (follow) { const c = follow.c.C, lt = trail[trail.length - 1]; if (Math.hypot(p.x - lt[0], p.z - lt[1]) > .15) { trail.push([p.x, p.z]); if (trail.length > 400) trail.shift(); }
      if (Math.hypot(p.x - c.position.x, p.z - c.position.z) > 40) { walkWith(follow); return; }
      let acc = 0, tx = c.position.x, tz = c.position.z; for (let i = trail.length - 1; i > 0; i--) { const a = trail[i], b = trail[i - 1], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (acc + s >= 1.3) { const u = (1.3 - acc) / s; tx = a[0] + (b[0] - a[0]) * u; tz = a[1] + (b[1] - a[1]) * u; trail.splice(0, Math.max(0, i - 2)); break; } acc += s; }
      const dx = tx - c.position.x, dz = tz - c.position.z, dd = Math.hypot(dx, dz), mv = Math.min(dd, Math.max(1.2, dd * 4) * dt);
      if (dd > .03) { c.position.x += dx / dd * mv; c.position.z += dz / dd * mv; const want = Math.atan2(dx, dz); c.rotation.y += Math.atan2(Math.sin(want - c.rotation.y), Math.cos(want - c.rotation.y)) * Math.min(1, dt * 8); }
      const fy = w && w.floorY ? w.floorY(c.position.x, c.position.z) : null, base = fy != null && isFinite(fy) ? fy + (follow.yOff != null ? follow.yOff : (follow.yOff = follow.home.y - w.floorY(follow.home.x, follow.home.z))) : c.position.y;
      const hop = dd > .05 ? Math.abs(Math.sin(now / 95)) * .045 : 0; c.position.y = base + hop; c.rotation.x = dd > .05 ? Math.sin(now / 95) * .06 : 0; }
    for (let i = fx.length - 1; i >= 0; i--) { const s = fx[i]; s.userData.t += dt; if (s.userData.t < 0) { s.visible = false; continue; } s.visible = true; s.position.y += dt * .4; s.material.opacity = Math.max(0, 1 - s.userData.t / 1.8); if (s.userData.t > 1.8) { s.parent.remove(s); s.material.dispose(); fx.splice(i, 1); } } };
  requestAnimationFrame(loop);

  return window.__catCare = { get st() { return st; }, get near() { return near; }, get follow() { return follow; }, feed: i => cats && feed(cats[i]), walkWith: i => cats && walkWith(cats[i]), get cats() { return cats; } };
}
