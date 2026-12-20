/* 주민 만남 — 같이 걷는 주민의 캐릭터, 이름표, 말풍선, 채팅, 신고·차단. walk.js가 걷기를 시작할 때 부름.
   서버는 server/ 폴더. 위치는 걷는 동안만 1초에 5번 보내고, 조감도로 나가면 바로 끊음. */
import { SERVER as CONF } from './meet-config.js';
const V = new URL(import.meta.url).search;
const WHY = ['욕설·비방', '도배·광고', '개인정보', '성적인 말', '기타'];
const NO = { code: '입장 코드가 맞지 않습니다.', name: '쓸 수 없는 별명입니다. 한글·영문·숫자 2~8자로 정해 주세요. 동·호수는 넣을 수 없습니다.', full: '지금은 자리가 다 찼습니다. 잠시 뒤에 다시 들어와 주세요.', ban: '이용이 제한되어 들어갈 수 없습니다.', wait: '입장 코드를 여러 번 틀렸습니다. 10분 뒤에 다시 해 주세요.', twin: '다른 창에서 들어와서 이 창의 연결을 끊었습니다.', fast: '신호가 너무 많아 연결이 끊겼습니다.', bad: '들어가지 못했습니다. 새로고침한 뒤 다시 해 주세요.' };
const TIP = { slow: '조금 천천히 보내 주세요.', same: '같은 말을 연달아 보낼 수 없습니다.', mute: '신고가 여러 번 들어와 하루 동안 채팅을 쓸 수 없습니다.', mask: '욕설이나 개인정보는 가려서 보냈습니다.', reported: '신고했습니다. 이 사람의 말과 캐릭터는 이제 보이지 않습니다.' };
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { } };
const r2 = v => Math.round(v * 100) / 100, ang = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === 'button') e.type = 'button'; return e; };

const CSS = `
#mtTags{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.mtT{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:4px;will-change:transform}
.mtT[hidden],#mtBox [hidden],#mtDlg [hidden]{display:none!important}
.mtT button{pointer-events:auto;border:0;background:rgba(20,22,26,.72);color:#fff;font-family:inherit;font-size:12px;font-weight:600;line-height:1;border-radius:8px;padding:5px 8px;cursor:pointer}
.mtT p{margin:0;max-width:220px;width:max-content;background:#fff;color:#1d1f23;font-size:14px;line-height:1.4;border-radius:12px;padding:7px 11px;box-shadow:0 3px 12px rgba(0,0,0,.25);overflow-wrap:anywhere;word-break:keep-all}
#mtBox{position:absolute;right:max(12px,env(safe-area-inset-right,0px));bottom:108px;width:300px;display:flex;flex-direction:column;align-items:stretch;gap:8px;pointer-events:none;font-size:14px;color:#22262d}
#mtBox>*{pointer-events:auto}
#mtBox button,#mtDlg button{font-family:inherit;cursor:pointer}
#mtGo{align-self:flex-end;border:0;border-radius:12px;background:#35577d;color:#fff;font-size:14px;font-weight:600;padding:12px 16px;box-shadow:0 4px 14px rgba(0,0,0,.25)}
#mtNote{align-self:flex-end;background:rgba(20,22,26,.85);color:#fff;border-radius:10px;padding:9px 13px;font-size:13px;line-height:1.45;max-width:280px;word-break:keep-all}
#mtP{background:rgba(250,249,246,.95);border-radius:14px;overflow:hidden;box-shadow:0 4px 18px rgba(0,0,0,.25);display:flex;flex-direction:column}
#mtH{display:flex;align-items:center;gap:6px;padding:8px 8px 8px 12px;border-bottom:1px solid #dfddd6}#mtH b{flex:1;font-size:13px;white-space:nowrap}
#mtH button,.mtR button{border:0;border-radius:8px;background:#e4e3de;color:#22262d;font-size:12px;font-weight:600;padding:8px 9px;white-space:nowrap}
#mtL{height:min(190px,calc(100vh - 560px));min-height:96px;overflow-y:auto;overscroll-behavior:contain;padding:8px 12px;line-height:1.5}
#mtL div{overflow-wrap:anywhere}#mtL div button,#mtL div b{border:0;background:none;padding:0;font-size:14px;font-weight:700;margin-right:6px}#mtL div button{color:#35577d}#mtL .s{color:#5c626c;font-size:13px}
#mtW{height:min(190px,calc(100vh - 560px));min-height:120px;overflow-y:auto;padding:4px 12px 8px}.mtR{display:flex;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid #e8e6df}.mtR:last-child{border:0}.mtR span{flex:1;min-width:0}.mtR small{display:block;color:#5c626c}
#mtF{display:flex;gap:6px;padding:8px;border-top:1px solid #dfddd6}#mtF input{flex:1;min-width:0;font-family:inherit;font-size:14px;border:1px solid #b9b7b0;border-radius:9px;padding:10px;background:#fff;color:#22262d}#mtF button{border:0;border-radius:9px;background:#35577d;color:#fff;font-size:14px;font-weight:600;padding:0 14px}
#mtDlg{position:fixed;inset:0;z-index:2147483000;background:rgba(24,28,36,.5);display:flex;align-items:center;justify-content:center;padding:16px;font-family:"Noto Sans KR",system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#22262d}
#mtDlg form{background:#f7f6f2;border-radius:18px;padding:22px;width:min(400px,100%);box-sizing:border-box;max-height:100%;overflow-y:auto;box-shadow:0 18px 60px rgba(0,0,0,.35);word-break:keep-all}
#mtDlg h2{margin:0 0 6px;font-size:19px}#mtDlg p{margin:0 0 14px;font-size:14px;line-height:1.55;color:#4d535c}#mtDlg label{display:block;font-size:13px;font-weight:600;margin:0 0 12px}#mtDlg input{display:block;box-sizing:border-box;width:100%;margin-top:6px;font-size:16px;font-family:inherit;padding:11px 12px;border:1px solid #b9b7b0;border-radius:10px;background:#fff;color:#22262d}
#mtDlg ul{margin:0 0 12px;padding-left:18px;font-size:13px;line-height:1.6;color:#4d535c}#mtDlg .e{color:#a5392f;min-height:1.4em;margin:0 0 10px;font-size:13px}
.mtB{display:flex;gap:8px}.mtB button{flex:1;border:0;border-radius:11px;padding:13px 12px;font-size:14px;font-weight:600;background:#e4e3de;color:#22262d}.mtB .p{background:#35577d;color:#fff}.mtB.v{flex-direction:column}
#mtBox :focus-visible,#mtDlg :focus-visible,.mtT :focus-visible{outline:3px solid #35577d;outline-offset:1px}
@media (max-width:560px){#mtBox{width:auto}#mtBox.o{left:12px;right:12px;bottom:calc(218px + env(safe-area-inset-bottom,0px))}#mtL{height:120px}#mtF input{font-size:16px}}`;

export async function initMeet(o) {
  const { T, D, P, EYE, isTouch, camera } = o, WS = location.hostname === 'localhost' && window.__meetWS || WebSocket, SERVER = CONF || (WS !== WebSocket ? 'http://test' : '');
  if (!SERVER) return { start() { }, stop() { }, tick() { } };
  const SHOW = isTouch ? 8 : 24; let uid = get('mtU'); if (!/^[\w-]{20,60}$/.test(uid)) { uid = [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(16).padStart(2, '0')).join(''); put('mtU', uid); }
  /* 12-14 사용자: 밖에 나오면 묻지 않고 늘 주민들과 함께 걷기 — 별명이 없으면 '주민'+숫자로 들어가고 채팅 창에서 바꿈 */
  let nm = get('mtN'), fresh = false, lastNo = ''; if (!nm) { nm = '주민' + (100 + Math.floor(Math.random() * 900)); put('mtN', nm); fresh = true; }
  let ws = null, my = null, on = false, want = false, tries = 0, again = 0, ping = 0, sentAt = 0, last = null, lastC = 0, kitP = null, now = 0, unread = 0, open = !isTouch, noteT = 0;
  const all = new Map(); let h0 = []; try { h0 = JSON.parse(get('mtHide') || '[]'); } catch (e) { } const hid = new Map(h0), saveHid = () => put('mtHide', hid.size ? JSON.stringify([...hid].slice(-200)) : '');

  document.head.append(el('style', '', CSS)); const tags = el('div'); tags.id = 'mtTags'; o.ui.prepend(tags);
  const box = el('div'); box.id = 'mtBox'; box.innerHTML = '<div id="mtNote" role="status" hidden></div><button type="button" id="mtGo"></button><div id="mtP" hidden><div id="mtH"><b></b><button type="button" id="mtWho" aria-expanded="false">주민 보기</button><button type="button" id="mtHide">접기</button><button type="button" id="mtNm">별명</button></div><div id="mtW" hidden></div><div id="mtL" role="log" aria-label="채팅"></div><form id="mtF"><input maxlength="100" aria-label="채팅 쓰기" autocomplete="off" enterkeyhint="send"><button>보내기</button></form></div>'; o.ui.append(box);
  const $ = s => box.querySelector(s), go = $('#mtGo'), pn = $('#mtP'), logE = $('#mtL'), inp = $('#mtF input'), whoE = $('#mtW'), nt = $('#mtNote'); inp.placeholder = isTouch ? '주민들에게 말하기' : 'Enter를 누르고 말하기';
  const note = t => { if (!t) return; nt.textContent = t; nt.hidden = false; clearTimeout(noteT); noteT = setTimeout(() => { nt.hidden = true; }, 4500); };
  const free = (x, y, z, dx, dy, dz, m) => { try { return o.free(x, y, z, dx, dy, dz, m); } catch (e) { return m; } };
  const end = q => q.q[q.q.length - 1];
  /* 12-15 배드민턴: 채팅의 '배드민턴 같이 칠 사람' → 같이 치기·플레이 버튼, 경기 신호는 두 사람 사이에만 */
  let game = null; import('./badminton.js' + V).then(m => { game = m.initBad({ T, D, P, ui: o.ui, box, isTouch, all, send: d => send(d), note, ground: o.ground, jump: o.jump, who: o.who, me: () => o.me ? o.me() : null, calm: () => { if (o.calm) o.calm(); } }); }).catch(e => console.warn('badminton', e));

  function draw() { const inn = !!my, n = all.size + 1; pn.hidden = !inn || !open; go.hidden = inn && open; box.classList.toggle('o', inn && open); go.textContent = !inn ? (want ? '연결하는 중' : '주민들과 다시 연결하기') : '채팅 · ' + n + '명' + (unread ? ' · 새 말 ' + unread : ''); $('#mtH b').textContent = n + '명이 걷는 중'; if (!whoE.hidden) people(); }
  function line(q, text) { const low = logE.scrollHeight - logE.scrollTop - logE.clientHeight < 40, d = el('div', q ? '' : 's'); if (q) { const me = q.id === my.id, b = el(me ? 'b' : 'button', '', q.n); if (!me) b.onclick = () => menu(q.id, q.n); d.dataset.id = q.id; d.append(b, document.createTextNode(text)); } else d.textContent = text; logE.append(d); while (logE.childElementCount > 80) logE.firstChild.remove(); if (low || !open) logE.scrollTop = 1e6; if (q && !open) { unread++; draw(); } }
  const spot = (x, z) => { if (D.polyDist(D.SITE, x, z) > 2) return '단지 밖'; let b = null, bd = 1e9; for (const e of D.WENT || []) { const d = Math.hypot(e.x - x, e.z - z); if (d < bd) { bd = d; b = e; } } return b ? b.d + '동 근처' : '단지 안'; };
  function people() { if (whoE.contains(document.activeElement)) return; whoE.replaceChildren(); const L = [...all.values()].filter(q => !hid.has(q.id)).sort((a, b) => a.d - b.d); if (!L.length) whoE.append(el('div', 'mtR', '아직 다른 주민이 없습니다.'));
    for (const q of L) { const r = el('div', 'mtR'), s = el('span', '', q.n), e = end(q), g = el('button', '', '옆으로 가기'), m = el('button', '', '더보기'); s.append(el('small', '', spot(e.x, e.z) + ' · ' + Math.round(Math.hypot(e.x - P.x, e.z - P.z)) + 'm')); g.onclick = () => { g.blur(); beside(q); }; m.onclick = () => { m.blur(); menu(q.id, q.n); }; r.append(s, g, m); whoE.append(r); }
    for (const [id, n] of hid) { const r = el('div', 'mtR'), b = el('button', '', '차단 풀기'); r.append(el('span', '', n + ' (차단함)'), b); b.onclick = () => { b.blur(); hid.delete(id); saveHid(); draw(); }; whoE.append(r); } }
  /* 그 사람 곁 1.6m, 벽이 없는 쪽에 서서 마주 봄 */
  function beside(q) { const e = end(q); let at = [e.x, e.z]; for (let k = 0; k < 8; k++) { const a = e.a + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * .8, dx = Math.sin(a), dz = Math.cos(a); if (Math.abs(o.ground(e.x + dx * 1.6, e.z + dz * 1.6) - e.y) < .4 && free(e.x, e.y + 1.2, e.z, dx, 0, dz, 2.2) > 1.9) { at = [e.x + dx * 1.6, e.z + dz * 1.6]; break; } } o.jump(at[0], at[1], at[0] === e.x && at[1] === e.z ? P.yaw : Math.atan2(at[0] - e.x, at[1] - e.z)); }

  function dialog(fill) { const old = document.getElementById('mtDlg'); if (old) old.remove(); o.idle(); const w = el('div'), f = el('form'), back = document.activeElement; w.id = 'mtDlg'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.onsubmit = e => e.preventDefault(); const close = () => { w.remove(); if (back && back !== document.body && back.isConnected && back.offsetParent) back.focus({ preventScroll: true }); }; fill(f, close); w.append(f); w.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); if (e.key === 'Tab') { const L = [...f.querySelectorAll('button,input')], i = L.indexOf(document.activeElement); e.preventDefault(); L[(i + (e.shiftKey ? L.length - 1 : 1)) % L.length].focus(); } }); w.addEventListener('pointerdown', e => { if (e.target === w) close(); }); document.body.append(w); const i = f.querySelector('input,button'); if (i) i.focus(); }
  function menu(id, n) { dialog((f, close) => { const B = el('div', 'mtB v'), b1 = el('button', '', '차단하기(내 화면에서 숨기기)'), b2 = el('button', '', '신고하기'), b3 = el('button', '', '닫기'); f.append(el('h2', '', n), B); B.append(b1, b2, b3); b1.onclick = () => { hide(id, n); close(); }; b3.onclick = close;
    b2.onclick = () => { const R = el('div', 'mtB v'), c = el('button', '', '그만두기'); f.replaceChildren(el('h2', '', n + ' 신고'), el('p', '', '이유를 골라 주세요. 이 사람의 최근 채팅이 관리자에게 함께 전달되고, 내 화면에서는 바로 숨겨집니다.'), R); WHY.forEach((w, y) => { const b = el('button', '', w); b.onclick = () => { send({ t: 'r', id, y }); hide(id, n); close(); }; R.append(b); }); c.onclick = close; R.append(c); R.firstChild.focus(); }; }); }
  function hide(id, n) { hid.set(id, n); saveHid(); const q = all.get(id); if (q) drop(q); for (const d of [...logE.children]) if (d.dataset.id === id) d.remove(); dots(); draw(); }

  async function ask(err) {
    let info = null; try { info = WS === WebSocket ? await (await fetch(SERVER + '/info')).json() : await window.__meetInfo(); } catch (e) { return note('만남 서버에 연결하지 못했습니다. 잠시 뒤에 다시 해 주세요.'); }
    if (!on) return; dialog((f, close) => { f.append(el('h2', '', info.code ? '들어가기' : '별명 바꾸기'), el('p', '', '이름표와 채팅에 이 별명이 보입니다.'));
      const field = (t, k, max, ph) => { const l = el('label', '', t), i = el('input'); i.maxLength = max; i.value = k === 'mtN' ? nm : get(k); i.autocomplete = 'off'; i.placeholder = ph; l.append(i); f.append(l); return i; }, i1 = field('별명', 'mtN', 8, '한글·영문·숫자 2~8자'), i2 = info.code ? field('입장 코드', 'mtK', 20, '안내받은 코드') : null;
      const u = el('ul'); ['동·호수, 전화번호, 실명은 적지 마세요.', '욕설이나 광고를 하면 신고될 수 있습니다.', '채팅은 신고 확인을 위해 하루 동안 보관하고, 신고된 내용은 30일 동안 보관합니다.', '이용 제한에 쓰려고 접속 주소를 알아볼 수 없는 값으로 바꿔 보관합니다.'].forEach(t => u.append(el('li', '', t))); const e = el('div', 'e', err || ''); e.setAttribute('role', 'alert'); f.append(u, e);
      const B = el('div', 'mtB'), no = el('button', '', '닫기'), ok = el('button', 'p', info.code ? '들어가기' : '바꾸기'); ok.type = 'submit'; no.onclick = close; B.append(no, ok); f.append(B);
      f.onsubmit = ev => { ev.preventDefault(); const n = i1.value.replace(/\s/g, ''); if (!/^[가-힣a-zA-Z0-9]{2,8}$/.test(n)) { e.textContent = '별명은 한글·영문·숫자 2~8자로 정해 주세요.'; i1.focus(); return; } const same = n === nm; nm = n; put('mtN', n); if (window.__acct && window.__acct.on) window.__acct.nick(n).then(e => { if (e) note(e); }); /* 12-19 로그인했으면 별명을 서버에도 */ if (i2) put('mtK', i2.value.trim()); close(); if (same && my) return; leave(); join(); }; }); }

  const send = d => { if (ws && ws.readyState === 1) ws.send(typeof d === 'string' ? d : JSON.stringify(d)); };
  /* 12-19 사용자: '소리 켜기'는 그대로 두고 '음성 켜기·끄기' 버튼 하나 — 가까이(20m) 있는 음성 켠 주민끼리 무료 음성(voice.js, 누를 때 처음 불러옴) */
  let voice = null, video = null, vJob = null, turnS = []; const vb = el('button', '', '음성 켜기'); vb.id = 'mtVo'; vb.setAttribute('aria-label', '가까이 있는 주민과 음성으로 말하기 켜기·끄기');
  vb.style.cssText = 'position:fixed;right:12px;top:118px;z-index:30;display:none;border:0;border-radius:10px;padding:10px 18px;background:#fff;color:#222;font:600 14px "Noto Sans KR",sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.2);cursor:pointer'; document.body.append(vb);
  /* 12-19 사용자 '음성 켜기처럼 테이블에 앉으면 화상 켜기·끄기 버튼': 카페 의자에 앉아 있을 때만 보임. 앉으면 지금처럼 화상이 켜지고, 끄면 카메라를 끄고 같은 테이블 화상에서 빠짐(이번 접속 동안 그 선택을 기억) */
  let camWant = true; const cb = el('button', '', '화상 끄기'); cb.id = 'mtCam'; cb.setAttribute('aria-label', '카페 테이블 화상 채팅 켜기·끄기'); cb.style.cssText = vb.style.cssText; document.body.append(cb);
  cb.addEventListener('click', () => { camWant = !camWant; if (!camWant && video) video.stop(); note(camWant ? '화상을 켭니다. 같은 테이블에 앉은 주민끼리 얼굴이 보입니다.' : '화상을 껐습니다. 카메라가 꺼지고 내 얼굴이 보이지 않습니다.'); cPlace(); });
  const cPlace = () => { const sat = !!(on && o.seat && o.seat()); cb.textContent = camWant ? '화상 끄기' : '화상 켜기'; cb.style.background = camWant ? '#fff' : '#ffe9c7'; if (!sat) { cb.style.display = 'none'; return; } const r = vb.getBoundingClientRect(), vt = parseFloat(vb.style.top) || 118; cb.style.top = (isTouch ? Math.max(60, vt - 50) : vt + (r.height || 40) + 7) + 'px'; cb.style.display = 'block'; };
  const vPlace = () => { if (isTouch) { const r = box.getBoundingClientRect(); vb.style.top = Math.max(60, r.top - 50) + 'px'; vb.style.display = on ? 'block' : 'none'; return; } /* 휴대폰: 위쪽은 안내 띠와 겹쳐 채팅 버튼 바로 위 */ let b = 0; for (const k of ['wkShot', 'wkEve', 'wkSound', 'wkExit']) { const e = document.getElementById(k); if (!e || getComputedStyle(e).display === 'none') continue; const r = e.getBoundingClientRect(); if (r.height > 0 && r.right > innerWidth - 40) b = Math.max(b, r.bottom); } vb.style.top = (b ? b + 7 : 118) + 'px'; vb.style.display = on ? 'block' : 'none'; };
  vb.addEventListener('click', async () => { try { const A = window.AudioContext || window.webkitAudioContext; if (A && !vb.ac) vb.ac = new A(); if (vb.ac) vb.ac.resume(); } catch (e) { } /* 아이폰: 누른 순간에 소리 장치를 깨워야 함(불러오기를 기다린 뒤엔 늦음) */ if (!my) { note('주민들과 연결된 뒤에 켤 수 있습니다.'); return; } if (!window.RTCPeerConnection || !navigator.mediaDevices) { note('이 브라우저에서는 음성을 쓸 수 없습니다.'); return; }
    if (!voice) { vb.disabled = true; try { const m = await import('./voice.js' + V); voice = m.initVoice({ T, ac: vb.ac, all, hid, my: () => my, send: d => send(d), camera: o.camera, note, isTouch, label: t => { vb.textContent = t; } }); } catch (e) { console.warn('voice', e); } vb.disabled = false; }
    if (voice) voice.toggle(); });
  function wipe() { if (game) game.stop(); if (voice) voice.stop(); if (video) video.stop(); if (my && my.tag) my.tag.w.remove(); my = null; for (const q of all.values()) drop(q); all.clear(); dots(); }
  function join() { want = true; clearTimeout(again); draw(); if (ws || !on) return; const w = o.who(); if (!w) { again = setTimeout(join, 300); return; }
    const s = ws = new WS(SERVER.replace(/^http/, 'ws') + '/ws'); let no = '';
    s.onopen = () => { const q = o.who() || w; lastC = q.c; send({ t: 'hi', u: uid, n: nm, k: get('mtK'), c: q.c, p: here(0) }); };
    s.onmessage = e => { if (ws !== s || e.data === 'pong') return; let d; try { d = JSON.parse(e.data); } catch (er) { return; } if (d.t === 'no') no = d.why; else got(d); };
    s.onclose = () => { if (ws !== s) return; ws = null; clearInterval(ping); const was = !!my; wipe();
      lastNo = no; if (no) { want = no === 'full' || no === 'fast'; draw(); if (no === 'code' || no === 'name') ask(NO[no]); else note(NO[no] || '연결이 끊겼습니다.'); if (want && on) again = setTimeout(join, 60e3); return; }
      if (want && on) { if (was) note('연결이 끊겨 다시 들어가는 중입니다.'); if (++tries === 5) note('주민들과 연결하지 못했습니다. 계속 다시 시도합니다.'); again = setTimeout(join, Math.min(60e3, 1000 * 2 ** Math.min(tries, 7)) * (.7 + Math.random() * .6)); } draw(); };
    clearInterval(ping); ping = setInterval(() => send('ping'), 40e3); }
  function leave() { want = false; tries = 0; clearTimeout(again); clearInterval(ping); const s = ws; ws = null; wipe(); if (s) try { s.close(1000); } catch (e) { } draw(); }
  const here = s => { const w = o.who(); return [r2(P.x), r2(w && w.y !== undefined ? w.y : P.y - EYE), r2(P.z), r2(w ? w.yaw : P.yaw + Math.PI), r2(w && w.pet ? 41 : w && w.sit ? 40 : w && w.r === 2 ? 60 + Math.min(39, s) : w && w.r ? 20 + Math.min(19, s) : s)]; }; /* 12-19: 의자에 앉은 주민은 40(앉은 자세로 보임) */ /* 12-15: 자전거를 탄 주민은 빠르기에 20을 더해 보냄(20 이상 = 자전거) */
  const snap = p => ({ t: performance.now(), x: p[0], y: p[1], z: p[2], a: p[3], s: p[4] });
  function add(d) { let q = all.get(d.id); if (q && q.c !== d.c) { drop(q); q = null; } if (!q) all.set(d.id, q = { id: d.id, c: d.c, d: 1e9, v: 0, tr: 0 }); q.n = d.n; q.q = [snap(d.p)]; if (q.tag) q.tag.b.textContent = d.n; }
  function got(d) {
    if (d.t === 'ok') { my = { id: d.id, n: d.n }; tries = 0; last = null; d.list.forEach(add); logE.replaceChildren(); line(null, d.n + ' 님으로 들어왔습니다. 지금 ' + (all.size + 1) + '명이 함께 걷고 있습니다.'); line(null, '동·호수, 전화번호, 실명은 적지 마세요. 채팅은 신고 확인을 위해 하루 동안 보관합니다.'); if (fresh) { fresh = false; note(d.n + ' 이름으로 주민들과 함께 걷습니다. 별명은 채팅 창에서 바꿀 수 있습니다.'); } draw(); return; } if (!my) return;
    if (d.t === 'in') { const was = all.has(d.id); add(d); if (!was && !hid.has(d.id)) line(null, d.n + ' 님이 들어왔습니다.'); draw(); }
    else if (d.t === 'out') { if (game) game.out(d.id); if (voice) voice.out(d.id); if (video) video.got({ id: d.id, g: { k: 'xb' } }); const q = all.get(d.id); if (q) { drop(q); all.delete(d.id); if (!hid.has(d.id)) line(null, q.n + ' 님이 나갔습니다.'); draw(); } }
    else if (d.t === 'p') { const q = all.get(d.id); if (q) { const e = snap(d.p); if (!end(q).s && e.t - end(q).t > 400) q.q.push({ ...end(q), t: e.t - 200 }); q.q.push(e); if (q.q.length > 12) q.q.shift(); } }
    else if (d.t === 'c') { if (hid.has(d.id)) return; line(d, d.m); say(d.id === my.id ? my : all.get(d.id), d.m); if (game) game.chat(d, d.id === my.id); }
    else if (d.t === 'g') { if (hid.has(d.id)) return; if (d.g && typeof d.g.k === 'string' && d.g.k[0] === 'v') { if (voice) voice.got(d); else if (d.g.k === 'vo') send({ t: 'g', to: d.id, g: { k: 'vb' } }); } else if (d.g && typeof d.g.k === 'string' && d.g.k[0] === 'x') { if (video) video.got(d); else if (d.g.k === 'xo') send({ t: 'g', to: d.id, g: { k: 'xb' } }); } else if (game) game.got(d); }
    else if (d.t === 'vf') { if (video && !hid.has(d.id)) video.vf(d); }
    else if (d.t === 'tv') { if (Array.isArray(d.s)) turnS = d.s.filter(x => x && x.urls && x.username); if (voice) voice.turn(d.s); }
    else if (d.t === 'au') { if (voice && voice.au) voice.au(d); }
    else if (d.t === 'tip') note(TIP[d.why]); }

  /* 이름표·말풍선: 벽 뒤에 있으면 감춤 */
  function tag(q) { if (q.tag) return q.tag; const w = el('div', 'mtT'), p = el('p'), b = el('button', '', q.n); p.hidden = w.hidden = true; if (q === my) b.hidden = true; b.onclick = () => { b.blur(); menu(q.id, q.n); }; w.append(p, b); tags.append(w); return q.tag = { w, p, b, until: 0, see: true, at: 0 }; }
  function say(q, m) { if (!q) return; const t = tag(q); t.p.textContent = m; t.p.hidden = false; t.until = performance.now() + Math.min(11e3, 4000 + m.length * 90); }
  const v3 = new T.Vector3();
  function place(q, x, y, z, far) { const t = tag(q); if (t.until && now > t.until) { t.until = 0; t.p.hidden = true; } if (q === my && !t.until) { t.w.hidden = true; return; }
    v3.set(x, y, z); const d = v3.distanceTo(camera.position); if (now - t.at > 260 && q !== my) { t.at = now; const c = camera.position; t.see = d < far && free(c.x, c.y, c.z, (x - c.x) / d, (y - c.y) / d, (z - c.z) / d, Math.max(.3, d - .5)) > d - .9; }
    v3.project(camera); const show = t.see && d < far && v3.z < 1 && Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.2; t.w.hidden = !show; if (show) { const zi = q === my ? 999 : 900 - Math.min(800, Math.round(d * 8)); if (t.zi !== zi) t.w.style.zIndex = t.zi = zi; } if (show) t.w.style.transform = 'translate(' + ((v3.x + 1) / 2 * innerWidth).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * innerHeight).toFixed(1) + 'px) translate(-50%,-100%)'; }

  /* 캐릭터: 가까운 사람부터 정해진 수만 그림 */
  const kit = () => kitP || (kitP = import('./person.js' + V)); let blobT = null;
  function blob() { if (!blobT) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(11,20,36,.5)'); r.addColorStop(.45, 'rgba(11,20,36,.3)'); r.addColorStop(1, 'rgba(11,20,36,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); blobT = { m: new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), g: new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) }; blobT.g.userData.live = true; } const b = new T.Mesh(blobT.g, blobT.m); b.renderOrder = 7; b.userData.noWall = b.userData.live = true; return b; }
  function body(q) { if (q.me || q.busy) return; q.busy = true; kit().then(m => m.makePerson(T, 'danji/people/' + String(q.c).padStart(2, '0') + (isTouch ? 's' : '') + '.bin?v=1', isTouch ? { ground: o.ground } : { renderer: D.renderer, sun: D.scene.children.find(s => s.isDirectionalLight && s.castShadow), ground: o.ground })).then(m => { q.busy = false; if (all.get(q.id) !== q || hid.has(q.id) || !on) return m.dispose(); q.me = m; q.blob = blob(); D.scene.add(m.group, q.blob); if (m.shadow) D.scene.add(m.shadow.mesh); q.px = undefined; vis(q, false); }).catch(e => { console.warn('meet person', e); setTimeout(() => { q.busy = false; }, 5000); }); }
  function vis(q, v, sh) { if (!q.me) return; q.me.group.visible = v; if (q.me.shadow) q.me.shadow.mesh.visible = !!(v && sh); q.blob.visible = !!(v && !sh); }
  function drop(q) { if (q.bk) { q.bk.dispose(); q.bk = null; } if (q.me) { D.scene.remove(q.me.group, q.blob); if (q.me.shadow) D.scene.remove(q.me.shadow.mesh); q.me.dispose(); q.me = null; } if (q.tag) { q.tag.w.remove(); q.tag = null; } }
  const dots = () => { window.__meetDots = [...all.values()].filter(q => !hid.has(q.id)).map(q => [end(q).x, end(q).z]); };

  let dotAt = 0, dotN = 0, spd = 0, ox = 0, oz = 0;
  function tick(dt) {
    now = performance.now(); if (now - (vb.pt || 0) > 1000) { vb.pt = now; vPlace(); cPlace(); } else if (now - (cb.pt || 0) > 250) { cb.pt = now; cPlace(); } if (!my) return; if (game) game.tick(dt); if (voice) voice.tick();
    /* 12-19 주민 카페: 의자에 앉으면 화상 채팅(video.js, 처음 앉을 때 불러옴) */ if (video) video.tick(); else if (!vJob && o.seat && o.seat() && window.RTCPeerConnection && navigator.mediaDevices) vJob = import('./video.js' + V).then(m => { video = m.initVideo({ T, all, hid, my: () => my, send: d => send(d), camera: o.camera, note, isTouch, seat: o.seat, me: o.me, turn: () => turnS, want: () => camWant, voiceOn: () => { if (!voice || !voice.on) vb.click(); } }); }).catch(e => { vJob = null; console.warn('video', e); });
    /* 내 위치 보내기: 움직일 때만 1초에 5번, 멈추면 한 번 더 */
    const mv = Math.hypot(P.x - ox, P.z - oz); ox = P.x; oz = P.z; if (mv < 1) spd += (mv / Math.max(dt, .004) - spd) * Math.min(1, dt * 10);
    if (now - sentAt > 200) { const p = here(spd < .15 ? 0 : spd), w = o.who(); if (w && w.c !== lastC) { lastC = w.c; send({ t: 'k', c: w.c }); } if (!last || Math.hypot(p[0] - last[0], p[2] - last[2]) > .03 || Math.abs(p[1] - last[1]) > .05 || Math.abs(ang(0, p[3] - last[3], 1)) > .06 || (last[4] && !p[4]) || (last[4] >= 20) !== (p[4] >= 20) || (last[4] !== p[4] && (last[4] >= 40 || p[4] >= 40))) { last = p; sentAt = now; send({ t: 'p', p }); } }
    /* 0.28초 늦춰서 두 신호 사이를 부드럽게 이음 */
    const L = [], at = now - 280;
    for (const q of all.values()) { const A = q.q; while (A.length > 1 && A[1].t <= at) A.shift(); const a = A[0], b = A[1] || a, k = b === a || Math.hypot(b.x - a.x, b.z - a.z) > 6 ? 1 : Math.max(0, Math.min(1, (at - a.t) / Math.max(1, b.t - a.t))); q.x = a.x + (b.x - a.x) * k; q.z = a.z + (b.z - a.z) * k; q.y = a.y + (b.y - a.y) * k; q.a = ang(a.a, b.a, k); q.d = Math.hypot(q.x - P.x, q.z - P.z); if (!hid.has(q.id)) L.push(q); }
    L.sort((a, b) => a.d - b.d); let n = 0, sh = 0;
    for (const q of L) { const near = q.d < (isTouch ? 70 : 130) && n < SHOW; if (!near) { vis(q, false); if (q.tag) q.tag.w.hidden = true; q.px = undefined; continue; } n++; if (!q.me) body(q); const g0 = o.ground(q.x, q.z), y = q.y - g0 < .35 && q.y - g0 > -.8 ? g0 : q.y, up = y !== g0 && y > g0 && y - g0 < 14; /* 뛰어오른 주민은 공중에 */
      if (q.me) { const g = q.me.group, j = q.px === undefined || Math.hypot(q.x - q.px, q.z - q.pz) > 3, v = j ? 0 : Math.hypot(q.x - q.px, q.z - q.pz) / Math.max(dt, .004); if (j) { g.rotation.y = q.a; q.fy = y; q.v = 0; } q.v += (v - q.v) * Math.min(1, dt * 8); const r = ang(g.rotation.y, q.a, Math.min(1, dt * 10)), tr = (r - g.rotation.y) / Math.max(dt, .004); g.rotation.y = r; q.tr += (tr - q.tr) * Math.min(1, dt * 6); q.fy += (y - q.fy) * Math.min(1, dt * (up ? 18 : 11)); g.position.set(q.x, q.fy, q.z); q.px = q.x; q.pz = q.z;
        const s = !!q.me.shadow && q.d < 26 && sh < 6; if (s) sh++; vis(q, true, s); { const rd = end(q).s >= 20 && end(q).s < 40, B = rd && !q.bk && o.bike && o.bike(); if (B) { q.bk = B.makeBike(T, { lite: isTouch, color: ['#2d5d8a', '#b0362f', '#e6e4de', '#2a2c2f', '#4d7a46', '#c9b25a'][String(q.id).split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 6] }); const k = Math.max(.74, Math.min(1.04, q.me.height / 1.71)); q.bk.group.scale.setScalar(k); q.me.group.add(q.bk.group); q.me.ride = { s: k, c: 0 }; q.cr = 0; } else if (!rd && q.bk) { q.bk.dispose(); q.bk = null; q.me.ride = null; } if (q.bk) { q.cr += q.v * dt / .351 / 2.6; q.me.ride.c = q.cr; q.bk.update(dt, q.v, q.cr); } } /* 다른 주민이 자전거를 타면 자전거와 페달 밟는 자세 */ { const cd = end(q).s >= 60, C = cd && !q.car && o.car && o.car(); if (C) { q.car = C.makeCar(T, { lite: isTouch }); q.me.group.add(q.car.group); q.me.mesh.visible = false; } else if (!cd && q.car) { q.car.dispose(); q.car = null; q.me.mesh.visible = true; } if (q.car) q.car.update(dt, q.v, 0); } /* 12-19 자동차를 탄 주민(60 이상)은 차로 보임 */ { const sv = end(q).s, sit = sv >= 40 && sv < 40.5, pet = sv >= 40.5 && sv < 42; if (sit && !(q.me.pose && q.me.pose.cafe)) q.me.pose = { foot: [-.44, .34], arm: 'lap', lean: .04, hz: -.02, cafe: 1 }; else if (pet && !(q.me.pose && q.me.pose.pet)) q.me.pose = { foot: [-.42, .16], lean: .55, arm: 'pet', hz: -.05, pet: 1 }; else if (!sit && !pet && q.me.pose && (q.me.pose.cafe || q.me.pose.pet)) q.me.pose = null; } /* 12-20 사용자: 고양이를 쓰다듬는 주민(41)은 쪼그려 앉아 손으로 쓰다듬는 자세 */ /* 12-19 의자에 앉은 주민 */ if (q.d < 60 || (q.sk = !q.sk)) q.me.update(q.d < 60 ? dt : dt * 2, q.v, q.tr, up ? 1 : 0); if (s) q.me.shadow.draw(!!window.__eve, up ? g0 : undefined); else q.blob.position.set(q.x, (up ? g0 : q.fy) + .03, q.z); }
      place(q, q.x, y + (q.me ? q.me.height : 1.7) + .16, q.z, q.tag && q.tag.until ? 45 : 32); }
    if (o.third()) { const w = o.who(); place(my, P.x, P.y - EYE + (w ? w.h : 1.7) + .12, P.z, 99); } else if (my.tag) my.tag.w.hidden = true;
    if (now - dotAt > 300) { dotAt = now; dots(); if (!whoE.hidden && ++dotN % 5 === 0) people(); } }

  go.onclick = () => { if (my) { open = true; unread = 0; draw(); logE.scrollTop = 1e6; } else if (!want) lastNo === 'code' || lastNo === 'name' ? ask() : join(); };
  $('#mtHide').onclick = () => { open = false; draw(); go.focus(); go.blur(); };
  $('#mtNm').onclick = e => { e.currentTarget.blur(); ask(); };
  /* 다른 창에 자리를 넘겨준 창은 다시 앞으로 나오면 이어서 함께 걷기 */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on && !want && lastNo === 'twin') join(); });
  $('#mtWho').onclick = e => { whoE.hidden = !whoE.hidden; logE.hidden = !whoE.hidden; if (!logE.hidden) logE.scrollTop = 1e6; e.currentTarget.setAttribute('aria-expanded', !whoE.hidden); e.currentTarget.textContent = whoE.hidden ? '주민 보기' : '채팅 보기'; draw(); };
  $('#mtF').onsubmit = e => { e.preventDefault(); const m = inp.value.trim(); if (m) { send({ t: 'c', m }); inp.value = ''; } else inp.blur(); };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') inp.blur(); if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault(); });
  addEventListener('keydown', e => { if (!on || !my || e.key !== 'Enter' || e.repeat || window.__pickOn || document.getElementById('mtDlg') || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target.tagName)) return; e.preventDefault(); open = true; unread = 0; draw(); inp.focus(); });
  for (const n of ['pointerdown', 'wheel', 'touchmove']) box.addEventListener(n, e => e.stopPropagation(), { passive: true });
  /* 휴대폰: 글자판이 올라오면 입력칸을 그 위로 */
  const vv = window.visualViewport, lift = () => { if (!vv || !isTouch) return; const k = innerHeight - vv.height - vv.offsetTop; box.style.bottom = document.activeElement === inp && k > 120 ? k + 8 + 'px' : ''; }; if (vv) { vv.addEventListener('resize', lift); vv.addEventListener('scroll', lift); } inp.addEventListener('focus', () => { o.idle(); lift(); }); inp.addEventListener('blur', () => setTimeout(lift, 60));
  addEventListener('pagehide', () => { if (ws) try { ws.close(1000); } catch (e) { } });
  draw();
  return { start() { on = true; if (!want) join(); draw(); vPlace(); }, stop() { on = false; if (voice) voice.stop(); if (video) video.stop(); vPlace(); const d = document.getElementById('mtDlg'); if (d) d.remove(); leave(); }, tick, all, get my() { return my; } };
}
