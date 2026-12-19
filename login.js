/* 12-19 사용자: 구글·카카오·네이버·페이스북 로그인. 처음 가입하면 별명과 캐릭터(아바타)를 고르고, 서버(Cloudflare 무료)에 저장했다가 다음부터 불러옴.
   자동 로그인: 로그인하면 받은 열쇠(토큰)를 이 브라우저에 두고, 들어올 때마다 서버가 400일씩 늘려 줌(로그아웃·탈퇴 전까지 계속 로그인).
   저장하는 것은 별명·캐릭터 번호·우리 집 동호수(고른 경우)뿐(이메일·실명·사진은 받지 않음). 로그인하면 별명은 채팅 이름(mtN), 캐릭터는 걷기 캐릭터(wkMe)로 씀 */
import { SERVER } from './meet-config.js';
import { PEOPLE } from './pick.js';
import { UNITS, floorsOf, hosOf, homeInfo } from './homes.js';

const PEND = 'bjPendHome', GOK = 'bjGoHome';
const ss = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k) || ''; v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch (e) { return ''; } };
const KEY = 'bjTok', two = n => String(n).padStart(2, '0');
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, put = (k, v) => { try { v ? localStorage.setItem(k, String(v)) : localStorage.removeItem(k); } catch (e) { } };
const PROV = [['kakao', '카카오로 시작하기', '#FEE500', '#191600'], ['naver', '네이버로 시작하기', '#03C75A', '#fff'], ['google', '구글로 시작하기', '#fff', '#1f1f1f'], ['facebook', '페이스북으로 시작하기', '#1877F2', '#fff']];
const LOGO = {
  kakao: '<svg viewBox="0 0 18 18"><path fill="#191600" d="M9 1.8C4.6 1.8 1 4.6 1 8.1c0 2.2 1.5 4.2 3.7 5.3l-.9 3.4c-.1.3.3.5.5.3l4-2.7c.2 0 .5.1.7.1 4.4 0 8-2.8 8-6.3S13.4 1.8 9 1.8z"/></svg>',
  naver: '<svg viewBox="0 0 18 18"><path fill="#fff" d="M11.4 9.6 6.4 2.5H2.5v13h4.1V8.4l5 7.1h3.9v-13h-4.1z"/></svg>',
  google: '<svg viewBox="0 0 18 18"><path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8a4.1 4.1 0 0 1-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z"/><path fill="#34A853" d="M9 18c2.4 0 4.5-.8 5.9-2.2L12 13.6c-.8.5-1.8.9-3 .9-2.3 0-4.3-1.6-5-3.7H1v2.3A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M4 10.7a5.4 5.4 0 0 1 0-3.4V5H1a9 9 0 0 0 0 8z"/><path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6A9 9 0 0 0 1 5l3 2.3c.7-2.1 2.7-3.7 5-3.7z"/></svg>',
  facebook: '<svg viewBox="0 0 18 18"><path fill="#fff" d="M18 9a9 9 0 1 0-10.4 8.9v-6.3H5.3V9h2.3V7c0-2.3 1.3-3.5 3.4-3.5 1 0 2 .2 2 .2v2.2h-1.1c-1.1 0-1.5.7-1.5 1.4V9h2.6l-.4 2.6h-2.2v6.3A9 9 0 0 0 18 9z"/></svg>'
};

let me = null, chip = null, opts = {}, cfg = null;
const api = async (path, method = 'GET', body) => { const t = get(KEY); if (!t) return { status: 401 }; try { const r = await fetch(SERVER + path, { method, headers: { Authorization: 'Bearer ' + t, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); let j = {}; try { j = await r.json(); } catch (e) { } return { status: r.status, j }; } catch (e) { return { status: 0 }; } };
const pick = j => j ? { nick: j.nick || '', av: j.av || 0, home: j.home || '' } : null;
const apply = m => { me = m; if (m && m.nick) put('mtN', m.nick); if (m && m.av) put('wkMe', m.av); if (m && m.home) put('mh:home', m.home); paint(); window.dispatchEvent(new CustomEvent('bj-account', { detail: m })); };

function css() { if (document.getElementById('lgCss')) return; const s = document.createElement('style'); s.id = 'lgCss'; s.textContent = `
#lgChip{position:fixed;right:12px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:40;display:flex;align-items:center;gap:7px;border:0;border-radius:999px;padding:6px 14px 6px 6px;background:rgba(255,255,255,.95);color:#223;font:600 13px "Noto Sans KR",system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.18);cursor:pointer}
#lgChip.out{padding:8px 16px}#lgChip img{width:28px;height:28px;border-radius:50%;object-fit:cover;object-position:50% 12%;background:#dfe6ec}
.lgBg{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(24,28,36,.55);font-family:"Noto Sans KR",system-ui,sans-serif}
.lgBox{width:min(420px,100%);max-height:100%;overflow:auto;background:#f7f6f2;color:#22262d;border-radius:18px;padding:22px 20px 18px;box-shadow:0 18px 60px rgba(0,0,0,.35)}
.lgBox.wide{width:min(760px,100%)}.lgBox h2{margin:0 0 6px;font-size:20px}.lgBox p{margin:0 0 14px;font-size:13px;color:#5c626c;line-height:1.5}
.lgP{display:block;width:100%;margin:0 0 9px;padding:12px;border-radius:10px;border:1px solid rgba(0,0,0,.12);font-weight:700;font-size:15px;font-family:inherit;cursor:pointer}.lgP[disabled]{opacity:.45;cursor:default}.lgP{display:flex;align-items:center;justify-content:center;gap:8px}.lgLg{display:inline-flex;width:18px;height:18px}.lgLg svg{width:18px;height:18px}
.lgX{display:block;margin:6px auto 0;border:0;background:none;color:#5c626c;font-size:13px;font-family:inherit;cursor:pointer;text-decoration:underline}
.lgBox input{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid #c9ced6;font-size:16px;font-family:inherit;margin:0 0 6px}
.lgErr{min-height:18px;color:#c0392b;font-size:13px;margin:0 0 8px}
.lgG{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:7px;max-height:42vh;overflow:auto;margin:0 0 12px}
.lgG button{display:flex;flex-direction:column;align-items:center;padding:4px 2px 6px;border:2px solid transparent;border-radius:12px;background:#e6ebef;cursor:pointer;font-family:inherit}
.lgG button[aria-pressed=true]{border-color:#2f6fdb;background:#dfeaff}.lgG img{width:100%;aspect-ratio:9/14;object-fit:contain}.lgG span{font-size:11px;line-height:1.25;text-align:center;word-break:keep-all;min-height:2.5em}
.lgOk{display:block;width:100%;padding:12px;border:0;border-radius:10px;background:#2f6fdb;color:#fff;font-weight:700;font-size:15px;font-family:inherit;cursor:pointer}.lgOk[disabled]{opacity:.5}
.lgM{position:fixed;right:12px;z-index:41;background:#fff;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.2);overflow:hidden;font:14px "Noto Sans KR",system-ui,sans-serif}
.lgM button{display:block;width:100%;padding:11px 18px;border:0;background:none;text-align:left;font:inherit;cursor:pointer;color:#223}.lgM button:hover{background:#f0f3f7}
.lgH{display:grid;grid-template-columns:1.2fr 1fr 1.2fr;gap:6px;margin:0 0 6px}.lgH select{width:100%;padding:10px 8px;border-radius:10px;border:1px solid #c9ced6;font-size:15px;font-family:inherit;background:#fff}.lgHi{font-size:12px;color:#5c626c;min-height:16px;margin:0 0 10px}.lgSec{font-weight:700;font-size:14px;margin:12px 0 6px}.lgRow{display:flex;gap:8px}.lgRow .lgOk{flex:1}.lgOk.sub{background:#e6ebef;color:#223}
.lgSmall{font-size:12px;color:#7a808a;text-align:center;margin-top:10px}.lgSmall a{color:#5c626c}`; document.head.append(s); }

function modal(html, wide) { css(); const bg = document.createElement('div'); bg.className = 'lgBg'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.innerHTML = `<div class="lgBox${wide ? ' wide' : ''}">${html}</div>`; document.body.append(bg); const stop = e => e.stopPropagation(); for (const t of ['keydown', 'keyup', 'pointerdown', 'wheel']) bg.addEventListener(t, stop); return bg; }

/* 로그인 창: 회사 4개 */
export async function openLogin(note) {
  const bg = modal(`<h2>${note ? '로그인 / 회원가입' : '로그인'}</h2><p>${note || '로그인하면 별명과 캐릭터가 저장돼 어느 기기에서나 같은 모습으로 단지를 걸을 수 있어요. 한 번 로그인하면 다음부터는 자동으로 로그인됩니다.'}</p>
    ${PROV.map(([k, t, b, c]) => `<button class="lgP" data-p="${k}" style="background:${b};color:${c}"><i class="lgLg">${LOGO[k]}</i>${t}</button>`).join('')}
    <button class="lgX" data-x>나중에 하기</button><div class="lgSmall">이메일·실명은 받지 않고 별명과 캐릭터 번호만 저장합니다. <a href="privacy.html" target="_blank" rel="noopener">개인정보 처리방침</a></div>`);
  bg.querySelector('[data-x]').onclick = () => bg.remove(); bg.addEventListener('click', e => { if (e.target === bg) bg.remove(); });
  if (!cfg) { try { cfg = await (await fetch(SERVER + '/auth/cfg')).json(); } catch (e) { cfg = {}; } }
  for (const b of bg.querySelectorAll('[data-p]')) { const p = b.dataset.p; if (!cfg[p]) { b.disabled = true; b.textContent += ' (준비 중)'; } b.onclick = () => { if (b.disabled) return; const back = location.href.split('#')[0]; location.href = SERVER + '/auth/' + p + '?r=' + encodeURIComponent(back); }; }
}

/* 가입·고치기 창: 별명 + 캐릭터 */
export function openProfile(first) {
  let av = (me && me.av) || +get('wkMe') || 0;
  const bg = modal(`<h2>${first ? '환영합니다! 별명과 캐릭터를 골라 주세요' : '별명·캐릭터 바꾸기'}</h2><p>별명은 단지에서 다른 주민에게 보이는 이름이에요. 한글·영문·숫자 2~8자.</p>
    <input id="lgNick" maxlength="8" autocomplete="off" placeholder="예) 산책왕" value="${((me && me.nick) || '').replace(/"/g, '')}"><div class="lgErr" id="lgErr"></div>
    <div class="lgG" role="listbox" aria-label="캐릭터">${PEOPLE.map((t, i) => `<button type="button" data-n="${i + 1}" aria-pressed="${av === i + 1}"><img src="danji/people/${two(i + 1)}.webp" alt="" loading="lazy"><span>${t}</span></button>`).join('')}</div>
    ${first ? '<div class="lgSec">우리 집 동·호수 <span style="font-weight:400;color:#7a808a">(선택, 나중에 바꿀 수 있어요)</span></div><div id="lgHp"></div>' : ''}<button class="lgOk" id="lgOk">저장하고 시작하기</button>${first ? '' : '<button class="lgX" data-x>닫기</button>'}`, true);
  const hp = bg.querySelector('#lgHp'), hval = hp ? homePicker(hp, (me && me.home) || get('mh:home')) : null;
  const nk = bg.querySelector('#lgNick'), er = bg.querySelector('#lgErr'), ok = bg.querySelector('#lgOk');
  for (const b of bg.querySelectorAll('[data-n]')) b.onclick = () => { av = +b.dataset.n; for (const c of bg.querySelectorAll('[data-n]')) c.setAttribute('aria-pressed', c === b); };
  const x = bg.querySelector('[data-x]'); if (x) x.onclick = () => bg.remove();
  ok.onclick = async () => { const n = nk.value.trim(); if (n.length < 2) { er.textContent = '별명을 2자 이상 지어 주세요.'; nk.focus(); return; } if (!av) { er.textContent = '캐릭터를 하나 골라 주세요.'; return; }
    ok.disabled = true; er.textContent = ''; const body = { nick: n, av }; if (hval) body.home = hval(); const r = await api('/me', 'PUT', body); ok.disabled = false;
    if (r.status === 401) { er.textContent = '로그인이 풀렸어요. 다시 로그인해 주세요.'; put(KEY, ''); apply(null); return; }
    if (!r.j || r.j.err) { er.textContent = (r.j && r.j.err) || '저장하지 못했어요. 잠시 뒤 다시 해 주세요.'; return; }
    apply(pick(r.j)); bg.remove(); put(PEND, ''); afterLogin(); };
  setTimeout(() => nk.focus(), 50);
}

/* 12-19 우리 집 동·층·호 고르기 (첫 화면과 같은 동·호배치도). 동을 '아직 안 정함'으로 두면 빈 값 */
function homePicker(root, init) {
  const box = document.createElement('div'); box.className = 'lgH'; box.innerHTML = '<select aria-label="동"></select><select aria-label="층"></select><select aria-label="호수"></select>';
  const hint = document.createElement('div'); hint.className = 'lgHi'; root.append(box, hint);
  const [sd, sf, sh] = box.querySelectorAll('select');
  sd.add(new Option('아직 안 정함', '')); for (const d of Object.keys(UNITS)) sd.add(new Option(d + '동', d));
  const fillH = keep => { sh.innerHTML = ''; for (const [v, t] of hosOf(sd.value, sf.value)) sh.add(new Option(t, v)); if (keep && [...sh.options].some(o => o.value === keep)) sh.value = keep; show(); };
  const fillF = keep => { sf.innerHTML = ''; for (const [v, t] of floorsOf(sd.value)) sf.add(new Option(t, v)); const want = keep ? keep.slice(0, -2) : '3'; if ([...sf.options].some(o => o.value === want)) sf.value = want; sf.disabled = sh.disabled = !sd.value; fillH(keep); };
  const val = () => sd.value && sh.value ? sd.value + '-' + sh.value : '';
  const show = () => { const h = homeInfo(val()); hint.textContent = h ? h.d + '동 ' + h.ho + '호 · ' + h.t + ' 타입' : '동·호수는 나중에 내 메뉴의 "우리 집 설정"에서 정하거나 바꿀 수 있어요.'; };
  sd.onchange = () => fillF(); sf.onchange = () => fillH(); sh.onchange = show;
  const k = String(init || '').match(/^(1\d\d)-(T?\d{3,4})$/); sd.value = k && UNITS[k[1]] ? k[1] : ''; fillF(k ? k[2] : '');
  return val;
}

export function openHome(go) {
  const cur = (me && me.home) || get(PEND) || '';
  const bg = modal(`<h2>우리 집 설정</h2><p>살고 계신(또는 들어갈) 동·호수를 정해 두면 첫 화면의 '우리 집 들어가기'가 바로 그 집으로 맞춰지고, 언제든 여기서 바꿀 수 있어요. 다른 주민에게는 보이지 않습니다.</p><div id="lgHp"></div><div class="lgErr" id="lgErr"></div>
    <div class="lgRow"><button class="lgOk" id="lgOk">저장</button><button class="lgOk sub" id="lgGo">우리 집 들어가기</button></div><button class="lgX" data-x>닫기</button>`);
  const val = homePicker(bg.querySelector('#lgHp'), go ? cur : (cur || get('mh:home'))), er = bg.querySelector('#lgErr'), ok = bg.querySelector('#lgOk');
  bg.querySelector('[data-x]').onclick = () => bg.remove(); bg.addEventListener('click', e => { if (e.target === bg) bg.remove(); });
  const save = async () => { if (!(me && me.nick)) { const v = val(); if (!v) { er.textContent = '동·호수를 먼저 골라 주세요.'; return false; } put(PEND, v); put('mh:home', v); bg.remove(); needLogin(v); return false; }
    ok.disabled = true; er.textContent = ''; const r = await api('/me', 'PUT', { home: val() }); ok.disabled = false;
    if (r.status === 401) { er.textContent = '로그인이 풀렸어요. 다시 로그인해 주세요.'; put(KEY, ''); apply(null); return false; }
    if (!r.j || r.j.err) { er.textContent = (r.j && r.j.err) || '저장하지 못했어요. 잠시 뒤 다시 해 주세요.'; return false; }
    apply(pick(r.j)); return true; };
  ok.onclick = async () => { if (go) ss(GOK, '1'); if (await save()) { bg.remove(); if (go) afterLogin(); } };
  if (go) { ok.textContent = '저장하고 들어가기'; bg.querySelector('#lgGo').remove(); return; }
  bg.querySelector('#lgGo').onclick = async () => { const h = homeInfo(val()); if (!h) { er.textContent = '동·호수를 먼저 골라 주세요.'; return; } if (await save()) location.href = h.url; };
}

/* 12-19 사용자: 첫 화면 '우리 집 들어가기' 단추 하나. 우리 집이 있으면 바로 입장, 없으면 우리 집 설정 창,
   로그인이 안 돼 있으면 저장할 때 로그인·회원가입 안내 → 로그인하고 돌아오면 고른 집을 저장하고 바로 입장 */
function needLogin(v) { ss(GOK, '1'); const h = homeInfo(v);
  const bg = modal(`<h2>로그인이 필요해요</h2><p>${h ? '<b>' + h.d + '동 ' + h.ho + '호</b>를' : '<b>우리 집</b>을'} 내 집으로 저장하려면 로그인해 주세요. 처음이시면 로그인하면서 바로 회원가입이 돼요(별명과 캐릭터만 고르면 끝). 다음부터는 단추 하나로 바로 들어갑니다.</p>
    <button class="lgOk" id="lgIn">로그인 / 회원가입</button><button class="lgX" id="lgSkip">로그인 없이 이번만 들어가기</button><button class="lgX" data-x>닫기</button>`);
  bg.querySelector('#lgIn').onclick = () => { bg.remove(); openLogin('카카오·네이버·구글 계정으로 로그인하세요. 처음이면 자동으로 회원가입되고, 고른 우리 집이 저장됩니다.'); };
  bg.querySelector('#lgSkip').onclick = () => { ss(GOK, ''); if (h) location.href = h.url; };
  bg.querySelector('[data-x]').onclick = () => { ss(GOK, ''); bg.remove(); }; }
function afterLogin() { if (!ss(GOK)) return; ss(GOK, ''); const h = homeInfo(me && me.home); if (h) location.href = h.url; else openHome(true); }
export function goMyHome() {
  if (me && !me.nick) { ss(GOK, '1'); openProfile(true); return; }
  const h = homeInfo(me && me.nick && me.home); if (h) { location.href = h.url; return; }
  openHome(true); }

function menu() { const old = document.querySelector('.lgM'); if (old) { old.remove(); return; } css(); const m = document.createElement('div'); m.className = 'lgM'; const r = chip.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px';
  const hi = homeInfo(me && me.home);
  m.innerHTML = '<button data-a="p">별명·캐릭터 바꾸기</button><button data-a="h">우리 집 설정' + (hi ? ' (' + hi.d + '동 ' + hi.ho + '호)' : '') + '</button>' + (hi ? '<button data-a="g">우리 집 들어가기</button>' : '') + '<button data-a="o">로그아웃</button><button data-a="d" style="color:#c0392b">회원 탈퇴</button>'; document.body.append(m);
  const close = e => { if (!m.contains(e.target) && e.target !== chip && !chip.contains(e.target)) { m.remove(); removeEventListener('pointerdown', close, true); } }; addEventListener('pointerdown', close, true);
  m.onclick = async e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return; m.remove();
    if (a === 'p') openProfile(false);
    else if (a === 'h') openHome();
    else if (a === 'g') { const h = homeInfo(me && me.home); if (h) location.href = h.url; }
    else if (a === 'o') { await api('/logout', 'POST'); put(KEY, ''); apply(null); }
    else if (a === 'd' && confirm('회원 탈퇴하면 별명과 캐릭터 정보가 서버에서 지워지고, 모든 기기에서 로그아웃됩니다. 탈퇴할까요?')) { await api('/me', 'DELETE'); put(KEY, ''); apply(null); } }; }

function paint() { if (!chip) return; if (me && me.nick) { chip.className = ''; chip.innerHTML = `<img src="danji/people/${two(me.av || 1)}.webp" alt="">${me.nick.replace(/[<>&]/g, '')}`; chip.setAttribute('aria-label', me.nick + ' — 내 계정 메뉴'); } else { chip.className = 'out'; chip.textContent = '로그인'; chip.setAttribute('aria-label', '로그인'); } }

/* 시작: 로그인에서 돌아왔으면 열쇠를 받아 두고, 자동 로그인 */
export async function initLogin(o = {}) {
  if (window.__acct) return window.__acct; opts = o; if (!SERVER) return null;
  const m = location.hash.match(/bjl=([0-9a-f]{64}|cancel)/); if (m) { if (m[1] !== 'cancel') put(KEY, m[1]); history.replaceState(null, '', location.href.split('#')[0] + location.hash.replace(/[#&]?bjl=[0-9a-z]+/, '').replace(/^#?$/, '')); }
  if (o.chip !== false) { css(); chip = document.createElement('button'); chip.type = 'button'; chip.id = 'lgChip'; if (o.chipStyle) chip.style.cssText = o.chipStyle; document.body.append(chip); chip.onclick = () => me && me.nick ? menu() : me ? openProfile(true) : openLogin(); paint(); }
  const acct = window.__acct = { get on() { return !!(me && me.nick); }, get me() { return me; }, openLogin, openProfile, openHome, goMyHome,
    nick: async n => { if (!me) return null; const r = await api('/me', 'PUT', { nick: n }); if (r.j && !r.j.err) apply(pick(r.j)); return r.j && r.j.err || null; },
    avatar: async n => { if (!me) return; const r = await api('/me', 'PUT', { av: n }); if (r.j && !r.j.err) apply(pick(r.j)); } };
  if (get(KEY)) { const r = await api('/me'); if (r.status === 401) { put(KEY, ''); apply(null); } else if (r.status === 200) { apply(pick(r.j)); if (!r.j.nick || !r.j.av) openProfile(true);
    else { const pd = get(PEND); put(PEND, ''); if (pd && pd !== me.home) { const q = await api('/me', 'PUT', { home: pd }); if (q.j && !q.j.err) apply(pick(q.j)); } afterLogin(); } } else paint(); }
  return acct;
}
