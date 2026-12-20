/* 12-19 사용자 '우리 집 초대하기'(재미있는 기능 41번).
   집주인: 우리 집(?home=)에서 '집에 초대하기' → 초대 링크(7일, 들어올 때마다 연장)를 카톡 등으로 보냄. 지금 와 있는 손님·방명록을 봄
   손님: 링크(?home=동-호&inv=코드)로 들어오면 집주인이 꾸민 그대로(옵션·가구 배치·줄자)의 집을 보고, 내 브라우저의 다른 저장은 건드리지 않음
   같이: 집 안에 함께 있는 사람(집주인·손님, 최대 12명)이 캐릭터로 보이고 걸어 다님, 채팅(말풍선), 손님은 방명록을 남김
   서버: Cloudflare 무료(Users SQLite) — 2초마다 위치·채팅을 주고받고, 아무도 없으면 부르지 않음 */
import { SERVER } from './meet-config.js';
const V = new URL(import.meta.url).search;
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { } };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const api = async (path, method, body, auth) => { const h = { 'Content-Type': 'application/json' }, t = get('bjTok'); if (auth !== false && t) h.Authorization = 'Bearer ' + t;
  try { const r = await fetch(SERVER + path, { method: method || 'GET', headers: h, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, j: await r.json().catch(() => null) }; } catch (e) { return { status: 0, j: null }; } };
const homeName = h => String(h || '').replace(/^(\d+)-(T?\d+)$/i, '$1동 $2호');

/* 손님: 집주인이 꾸민 집을 이 브라우저의 임시 칸(mh:home:v코드)에 넣어 두고 그 칸으로 불러오게 함 */
let INV = null;
export async function guestPrep(code, home) {
  if (!SERVER || !/^[0-9a-f]{10}$/.test(code)) return false;
  const r = await api('/inv/' + code, 'GET', null, false); if (!r.j || r.j.err || r.j.home !== home) { INV = { bad: true }; return false; }
  INV = { code, ...r.j }; const vk = 'v' + code;
  for (const [k, s] of [['mh:home:', 'mh:home:' + home], ['mh:measure:', 'mh:measure:' + home], ['mh:veranda:', 'mh:veranda:' + home]]) { const v = r.j.data && r.j.data[s]; put(k + vk, v || ''); }
  window.__vhome = vk; return true;
}

export function initVisit(o) {
  const { THREE: T, scene, HOME } = o; if (!SERVER || !HOME) return; const code = o.INV || '', guest = !!code;
  const css = document.createElement('style'); css.textContent = `
#vsBtn{position:fixed;left:calc(50% + 64px);top:calc(12px + env(safe-area-inset-top,0px));z-index:30;border:0;border-radius:20px;background:#f08a24;color:#fff;font:700 14px "Noto Sans KR",system-ui,sans-serif;padding:9px 16px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
@media (max-width:760px){#vsBtn{left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px))}}
#vsBan{position:fixed;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top,0px));z-index:30;max-width:94vw;background:rgba(255,250,240,.96);color:#2a2622;border-radius:16px;padding:9px 14px;box-shadow:0 4px 16px rgba(0,0,0,.25);font:14px/1.4 "Noto Sans KR",system-ui,sans-serif;display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}
#vsBan button,#vsChat button{border:0;border-radius:14px;background:#35577d;color:#fff;font:600 13px inherit;font-family:inherit;padding:7px 11px;cursor:pointer}#vsBan button.g{background:#e6e1da;color:#3b352f}
#vsChat{position:fixed;right:12px;bottom:calc(120px + env(safe-area-inset-bottom,0px));z-index:30;width:min(290px,80vw);background:rgba(250,249,246,.96);border-radius:14px;box-shadow:0 4px 18px rgba(0,0,0,.25);font:14px/1.45 "Noto Sans KR",system-ui,sans-serif;color:#22262d;overflow:hidden}
#vsLog{max-height:150px;overflow-y:auto;padding:8px 11px}#vsLog div{overflow-wrap:anywhere}#vsLog b{margin-right:5px;color:#35577d}#vsLog .s{color:#7a716a;font-size:12px}
#vsChat form{display:flex;gap:6px;padding:7px;border-top:1px solid #e2dfd8}#vsChat input{flex:1;min-width:0;border:1px solid #c9c5bd;border-radius:9px;padding:8px;font:16px inherit;font-family:inherit}
.vsBg{position:fixed;inset:0;z-index:2147483000;background:rgba(24,28,36,.5);display:flex;align-items:center;justify-content:center;padding:14px;font-family:"Noto Sans KR",system-ui,sans-serif}
.vsBox{width:min(430px,100%);max-height:100%;overflow:auto;background:#f7f6f2;color:#22262d;border-radius:18px;padding:20px 18px 16px;box-shadow:0 18px 60px rgba(0,0,0,.35)}.vsBox h2{margin:0 0 6px;font-size:19px}.vsBox p{margin:0 0 12px;font-size:13px;color:#5c626c;line-height:1.55}
.vsBox input,.vsBox textarea{width:100%;box-sizing:border-box;border:1px solid #c9ced6;border-radius:10px;padding:10px;font:15px inherit;font-family:inherit;margin:0 0 8px}.vsRow{display:flex;gap:8px;margin:0 0 10px}.vsRow button,.vsBox .ok{flex:1;border:0;border-radius:10px;padding:11px;font:700 14px inherit;font-family:inherit;cursor:pointer;background:#2f6fdb;color:#fff}.vsRow button.g{background:#e6ebef;color:#223}
.vsBook{max-height:200px;overflow:auto;background:#fff;border-radius:10px;padding:6px 10px;font-size:13px;line-height:1.5}.vsBook div{padding:5px 0;border-bottom:1px solid #eee}.vsBook div:last-child{border:0}.vsBook small{color:#8a8f97;margin-left:6px}
.vsX{display:block;margin:6px auto 0;border:0;background:none;color:#5c626c;font:13px inherit;font-family:inherit;text-decoration:underline;cursor:pointer}`;
  document.head.append(css);
  const stop = e => e.stopPropagation(), guard = el => { for (const t of ['keydown', 'keyup', 'pointerdown', 'mousedown', 'touchstart', 'wheel']) el.addEventListener(t, stop); return el; };
  const modal = html => { const bg = guard(document.createElement('div')); bg.className = 'vsBg'; bg.innerHTML = `<div class="vsBox">${html}<button class="vsX" data-x>닫기</button></div>`; document.body.append(bg); bg.querySelector('[data-x]').onclick = () => bg.remove(); bg.addEventListener('click', e => { if (e.target === bg) bg.remove(); }); return bg; };
  function banner(text, bad) { let b = document.getElementById('vsBan'); if (!b) { b = guard(document.createElement('div')); b.id = 'vsBan'; document.body.append(b); } b.innerHTML = text; if (bad) setTimeout(() => b.remove(), 9000); return b; }
  const bookHtml = L => L && L.length ? L.map(q => `<div><b>${esc(q.nick)}</b><small>${new Date(q.t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}</small><br>${esc(q.txt)}</div>`).join('') : '<div style="color:#8a8f97">아직 방명록이 없어요.</div>';

  if (guest && (!INV || INV.bad)) { banner('초대 링크가 끝났거나 맞지 않아요. 집주인에게 새 링크를 받아 주세요.', true); return; }
  /* ───── 나 ───── */
  const myId = (() => { let s = ''; try { s = sessionStorage.getItem('vsId') || ''; if (!s) { s = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('vsId', s); } } catch (e) { s = Math.random().toString(36).slice(2, 12); } return s; })();
  const myNick = () => get('mtN') || '손님', myAv = () => +get('wkMe') || 1 + (myId.charCodeAt(0) % 22);
  let code2 = guest ? code : get('bjInv:' + HOME), host = false;

  /* ───── 집주인: 초대 단추 ───── */
  if (!guest && get('bjTok')) api('/me').then(r => { if (!r.j || r.j.err || !r.j.nick) return; host = true; const btn = guard(document.createElement('button')); btn.id = 'vsBtn'; btn.textContent = '🏠 집에 초대하기'; document.body.append(btn); btn.onclick = openInvite; if (code2) start(); });
  async function openInvite() { const r = await api('/inv', 'POST', { home: HOME }); if (!r.j || !r.j.code) { alert('초대 링크를 만들지 못했어요. 로그인을 확인해 주세요.'); return; }
    code2 = r.j.code; put('bjInv:' + HOME, code2); start();
    const url = location.origin + location.pathname + '?home=' + encodeURIComponent(HOME) + '&inv=' + code2;
    const bg = modal(`<h2>🏠 ${homeName(HOME)}에 초대하기</h2><p>이 링크를 받은 사람은 로그인 없이도 내가 꾸민 그대로의 우리 집에 들어와, 같이 둘러보고 채팅하고 방명록을 남길 수 있어요. 링크는 7일 동안 쓸 수 있고 내가 집에 들어올 때마다 늘어나요.</p>
      <input readonly value="${esc(url)}"><div class="vsRow"><button data-c>링크 복사</button>${navigator.share ? '<button class="g" data-s>카톡 등으로 보내기</button>' : ''}</div>
      <p style="margin:4px 0 6px"><b>지금 와 있는 사람</b> <span data-n>${others.size}명</span></p><p style="margin:8px 0 6px"><b>방명록</b></p><div class="vsBook" data-b>불러오는 중…</div>
      <div class="vsRow" style="margin-top:10px"><button class="g" data-stop>초대 그만하기(링크 끄기)</button></div>`);
    const inp = bg.querySelector('input'); inp.onfocus = () => inp.select();
    bg.querySelector('[data-c]').onclick = async e => { try { await navigator.clipboard.writeText(url); e.target.textContent = '복사했어요!'; } catch (er) { inp.select(); document.execCommand && document.execCommand('copy'); e.target.textContent = '복사했어요!'; } };
    const sh = bg.querySelector('[data-s]'); if (sh) sh.onclick = () => navigator.share({ title: '우리 집에 놀러 와요', text: homeName(HOME) + '에 초대합니다. 링크를 누르면 3D로 우리 집에 들어와요!', url }).catch(() => {});
    bg.querySelector('[data-stop]').onclick = async () => { if (!confirm('초대 링크를 끄면 지금 링크로는 더 들어올 수 없고 방명록도 지워집니다. 끌까요?')) return; await api('/inv', 'POST', { home: HOME, stop: 1 }); put('bjInv:' + HOME, ''); code2 = ''; bg.remove(); };
    api('/inv/' + code2, 'GET', null, false).then(g => { const b = bg.querySelector('[data-b]'); if (b) b.innerHTML = bookHtml(g.j && g.j.book); }); }

  /* ───── 손님: 안내 띠 ───── */
  function paintBan() { const n = others.size, hostIn = [...others.values()].some(q => q.host);
    const b = banner(`🏠 <b>${esc(INV.nick)}</b>님 집(${homeName(HOME)})에 놀러 왔어요 ${hostIn ? '· 집주인이 집에 있어요' : ''}${n ? ' · 같이 있는 사람 ' + n + '명' : ''} <button data-w>방명록</button>`);
    b.querySelector('[data-w]').onclick = () => { const bg = modal(`<h2>📖 ${esc(INV.nick)}님 집 방명록</h2><p>다녀간 흔적을 남겨 주세요. 집주인과 다른 손님이 봐요.</p><input maxlength="8" placeholder="내 이름(2~8자)" value="${esc(myNick() === '손님' ? '' : myNick())}"><textarea rows="3" maxlength="100" placeholder="예) 거실이 정말 예뻐요! 집들이 축하해요 🎉"></textarea><button class="ok">남기기</button><p style="margin:12px 0 6px"><b>남긴 글</b></p><div class="vsBook">${bookHtml(INV.book)}</div>`);
      bg.querySelector('.ok').onclick = async () => { const n2 = bg.querySelector('input').value.trim(), t = bg.querySelector('textarea').value.trim(); if (!t) return; if (n2) put('mtN', n2); const r = await api('/inv/' + code + '/book', 'POST', { nick: n2 || '손님', txt: t }, false); if (r.j && r.j.ok) { INV.book = [{ nick: n2 || '손님', txt: t, t: Date.now() }, ...(INV.book || [])]; bg.querySelector('.vsBook').innerHTML = bookHtml(INV.book); bg.querySelector('textarea').value = ''; } else alert((r.j && r.j.err) || '남기지 못했어요.'); }; }; }

  /* ───── 같이 있는 사람: 캐릭터·이름표·말풍선 ───── */
  const others = new Map(); let kit = null; const K = () => kit || (kit = import('./person.js' + V));
  const tag = (text, bub) => { const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = (bub ? '500 30px' : 'bold 30px') + ' "Noto Sans KR",sans-serif'; const w = Math.min(560, g.measureText(text).width + 36); c.width = w; c.height = 54; g.font = (bub ? '500 30px' : 'bold 30px') + ' "Noto Sans KR",sans-serif'; g.fillStyle = bub ? 'rgba(255,255,255,.96)' : 'rgba(20,22,26,.72)'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, 54, 16) : g.rect(0, 0, w, 54); g.fill(); g.fillStyle = bub ? '#1d1f23' : '#fff'; g.textBaseline = 'middle'; g.fillText(text, 18, 28); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.renderOrder = 9; s.scale.set(w / 54 * .16, .16, 1); return s; };
  function addP(q) { const e = { ...q, cx: q.x, cz: q.z, cr: q.r, m: null, sp: 0 }; others.set(q.id, e); e.g = new T.Group(); scene.add(e.g); e.nt = tag((q.host ? '🏠 ' : '') + q.nick); e.nt.position.y = 1.95; e.g.add(e.nt);
    K().then(m => m.makePerson(T, 'danji/people/' + String(q.av).padStart(2, '0') + (matchMedia('(pointer: coarse)').matches ? 's' : '') + '.bin?v=1', {})).then(p => { if (others.get(q.id) !== e) { p.dispose(); return; } e.m = p; e.g.add(p.group); p.group.traverse(x => { if (x.isMesh) x.castShadow = true; }); }).catch(() => {}); return e; }
  function delP(id) { const e = others.get(id); if (!e) return; scene.remove(e.g); if (e.m) e.m.dispose(); others.delete(id); }
  function say(e, m) { if (!e) return; if (e.bb) e.g.remove(e.bb); e.bb = tag(m.length > 22 ? m.slice(0, 21) + '…' : m, true); e.bb.position.y = 2.2; e.g.add(e.bb); e.bbT = 6; }

  /* 채팅 상자 */
  let chat = null; const log = (n, m, me) => { if (!chat) { chat = guard(document.createElement('div')); chat.id = 'vsChat'; chat.innerHTML = '<div id="vsLog"><div class="s">집 안에 있는 사람끼리 대화해요.</div></div><form><input maxlength="100" placeholder="말하기…" enterkeyhint="send"><button>보내기</button></form>'; document.body.append(chat);
      chat.querySelector('form').onsubmit = e => { e.preventDefault(); const i = chat.querySelector('input'), t = i.value.trim(); if (!t) return; i.value = ''; outMsg = t; tick(true); }; }
    if (n) { const L = chat.querySelector('#vsLog'), d = document.createElement('div'); d.innerHTML = `<b>${esc(n)}</b>${esc(m)}`; if (me) d.style.opacity = .8; L.append(d); L.scrollTop = 1e9; } };

  /* 2초마다 주고받기 */
  let since = 0, outMsg = '', busy = false, timer = 0, gone = false;
  async function tick(now) { if (busy || gone || !code2) return; if (document.hidden && !now) return; busy = true; const me = o.me(), m = outMsg; outMsg = '';
    const r = await api('/inv/' + code2 + '/p', 'POST', { id: myId, nick: myNick(), av: myAv(), x: me.x, z: me.z, r: me.r, m: m || undefined, since }, host);
    busy = false; if (!r.j) return; if (r.j.err === 'gone' || r.status === 404) { gone = true; if (guest) banner('초대가 끝났어요. 집주인이 링크를 껐어요.', true); return; } if (r.j.err === 'full') { banner('집이 꽉 찼어요(최대 12명). 잠시 뒤 다시 와 주세요.', true); return; }
    const seen = new Set(); for (const q of r.j.ps || []) { seen.add(q.id); const e = others.get(q.id) || (log(), addP(q)); Object.assign(e, { x: q.x, z: q.z, r: q.r, host: q.host }); }
    for (const id of [...others.keys()]) if (!seen.has(id)) delP(id);
    for (const c of r.j.ch || []) { since = Math.max(since, c.t); const mine = c.id === myId; log(c.n, c.m, mine); if (!mine) say(others.get(c.id), c.m); }
    if (others.size || chat) log(); if (guest) paintBan(); }
  function start() { if (timer) return; tick(true); timer = setInterval(tick, 2000); }

  /* 매 장면: 부드럽게 따라 걷기 */
  let prev = performance.now(); const loop = now => { requestAnimationFrame(loop); const dt = Math.min(.1, (now - prev) / 1000); prev = now;
    for (const e of others.values()) { const k = 1 - Math.exp(-dt * 4), ox = e.cx, oz = e.cz; e.cx += (e.x - e.cx) * k; e.cz += (e.z - e.cz) * k; const da = Math.atan2(Math.sin(e.r - e.cr), Math.cos(e.r - e.cr)); e.cr += da * k;
      const sp = Math.hypot(e.cx - ox, e.cz - oz) / Math.max(dt, 1e-3); e.sp += (sp - e.sp) * Math.min(1, dt * 6); e.g.position.set(e.cx, 0, e.cz); if (e.m) { e.m.group.rotation.y = e.cr; e.m.update(dt, e.sp < .08 ? 0 : e.sp); }
      if (e.bb && (e.bbT -= dt) < 0) { e.g.remove(e.bb); e.bb = null; } } };
  requestAnimationFrame(loop);
  addEventListener('pagehide', () => { gone = true; });
  if (guest) { paintBan(); start(); }
  window.__visit = { get others() { return others; }, get code() { return code2; }, tick };
}
