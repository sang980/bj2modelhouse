/* 밖으로 나갈 때 캐릭터 고르기 — 22명의 사진에서 한 명을 누르면 그 모습으로 나감('무작위로'는 지난번과 다른 한 명).
   로비(lobby.js)에서 공동현관을 나설 때와 조감도 동 카드의 '공동현관 앞에서 걸어 보기'에서 같이 씀. */
export const PEOPLE = ['파란 후드티와 배낭', '긴 머리와 크림색 니트', '파란 모자와 반바지', '단발과 베이지 코트', '남색 패딩과 안경', '자주색 패딩', '분홍 운동복', '흰 셔츠와 가방', '초록 꽃무늬 치마', '빨간 모자 어린이', '분홍 후드티 어린이', '주황 털모자와 검정 패딩', '회색 후드티와 반바지', '줄무늬 티셔츠', '카키 점퍼와 흰 모자', '회색 코트와 안경', '노란 니트와 긴 치마', '교복 남학생', '교복 여학생', '베이지 점퍼 어르신', '강아지 산책', '유모차 밀기'];
const N = PEOPLE.length, two = n => String(n).padStart(2, '0'), last = () => { try { return +localStorage.getItem('wkMe') || 0; } catch (e) { return 0; } };
export const randomPerson = () => { const l = last(); let n; do n = 1 + Math.floor(Math.random() * N); while (n === l); return n; };

export function pickPerson() {
  if (window.__pickOn) return Promise.resolve(0);
  return new Promise(done => {
    const back = document.activeElement, was = last(), el = document.createElement('div'); el.id = 'pkUI'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pkT');
    el.innerHTML = `<style>
#pkUI{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top,0px)) 10px max(10px,env(safe-area-inset-bottom,0px));background:rgba(24,28,36,.55);font-family:"Noto Sans KR",system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;touch-action:auto}
#pkUI *{box-sizing:border-box}
#pkBox{display:flex;flex-direction:column;width:min(1080px,100%);max-height:100%;background:#f7f6f2;color:#22262d;border-radius:18px;overflow:hidden;box-shadow:0 18px 60px rgba(0,0,0,.35)}
#pkHead{display:flex;align-items:center;gap:12px;padding:16px 20px 12px}
#pkHead h2{margin:0;font-size:19px;font-weight:700;flex:1}
#pkHead p{margin:3px 0 0;font-size:13px;font-weight:400;color:#5c626c}
#pkList{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;padding:4px 20px 14px;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
#pkUI button{font-family:inherit;cursor:pointer;color:inherit}
.pkC{position:relative;display:flex;flex-direction:column;align-items:center;padding:6px 4px 8px;border:2px solid transparent;border-radius:12px;background:#e6ebef}
.pkC img{display:block;width:100%;height:auto;aspect-ratio:9/14;object-fit:contain;max-height:18vh}
.pkC span{font-size:12px;line-height:1.3;text-align:center;word-break:keep-all;min-height:2.6em;display:flex;align-items:center}
.pkC i{position:absolute;left:6px;top:6px;font-style:normal;font-size:11px;background:#35577d;color:#fff;border-radius:6px;padding:2px 6px}
.pkC:hover{background:#d8e2ec}.pkC:active{background:#c9d7e5}
#pkUI button:focus-visible{outline:3px solid #35577d;outline-offset:1px}
#pkFoot{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 16px;border-top:1px solid #dfddd6}
#pkFoot button{border:0;border-radius:11px;padding:12px 18px;font-size:14px;font-weight:600;background:#e4e3de}
#pkFoot #pkRnd{background:#35577d;color:#fff}
@media (max-width:860px){#pkList{grid-template-columns:repeat(5,1fr)}}
@media (max-width:560px){#pkHead{padding:14px 14px 10px}#pkHead h2{font-size:17px}#pkList{grid-template-columns:repeat(3,1fr);padding:2px 14px 12px}.pkC img{max-height:none}#pkFoot{padding:10px 14px 12px}#pkFoot button{flex:1;padding:13px 8px}}
</style><div id="pkBox"><div id="pkHead"><h2 id="pkT">누구로 나갈까요?<p>고른 캐릭터로 단지를 걸어 다닙니다.</p></h2></div><div id="pkList">${PEOPLE.map((t, i) => `<button type="button" class="pkC" data-n="${i + 1}"><img src="danji/people/${two(i + 1)}.webp" alt="" width="360" height="560"><span>${t}</span>${was === i + 1 ? '<i>지난번</i>' : ''}</button>`).join('')}</div><div id="pkFoot"><button type="button" id="pkNo">돌아가기</button><button type="button" id="pkRnd">무작위로 나가기</button></div></div>`;
    const end = n => { if (!window.__pickOn) return; window.__pickOn = false; removeEventListener('keydown', key, true); el.remove(); if (n) { try { localStorage.setItem('wkMe', n); } catch (e) {} if (window.__acct && window.__acct.on) window.__acct.avatar(n); /* 12-19 로그인했으면 고른 캐릭터를 서버에도 저장 */ } else if (back && back.focus) back.focus({ preventScroll: true }); done(n); };
    const key = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); end(0); return; }
      const L = [...el.querySelectorAll('button')], i = L.indexOf(document.activeElement); if (e.code === 'Tab') { e.preventDefault(); L[(i + (e.shiftKey ? L.length - 1 : 1)) % L.length].focus(); return; }
      if (/^Arrow/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); const c = getComputedStyle(el.querySelector('#pkList')).gridTemplateColumns.split(' ').length, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -c, ArrowDown: c }[e.code]; L[Math.max(0, Math.min(L.length - 1, i + d))].focus(); } };
    for (const n of ['pointerdown', 'pointermove', 'wheel', 'touchstart', 'touchmove']) el.addEventListener(n, e => e.stopPropagation(), { passive: true });
    el.addEventListener('click', e => { const c = e.target.closest('[data-n]'); e.stopPropagation(); if (c) end(+c.dataset.n); else if (e.target.closest('#pkRnd')) end(randomPerson()); else if (e.target.closest('#pkNo')) end(0); });
    window.__pickOn = true; addEventListener('keydown', key, true); document.body.appendChild(el); (el.querySelector(`[data-n="${was}"]`) || el.querySelector('.pkC')).focus({ preventScroll: false }); });
}
