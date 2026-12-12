/* 12-13 루프 perf(메모리): 조감도·우리 집을 떠나도 브라우저가 '뒤로 가기'용으로 페이지를 통째로 보관해, 오갈 때마다 한 번에 일반 메모리 약 2.5~2.8GB·그래픽 메모리 약 1.8GB가 쌓이던 것(네 번 오가면 16GB)
   → 이 탭에서 3D 화면을 열 때마다 번호를 매기고, 바로 앞 화면보다 오래된 보관본에 신호를 보내 브라우저가 버리게 함(보관된 페이지는 신호를 받으면 지워짐). 방금 떠난 화면 하나는 남아 '뒤로'가 바로 열림. 휴대폰·창밖 촬영(안쪽 프레임)은 그대로 */
(() => {
  if (window !== window.top || matchMedia('(pointer: coarse)').matches || !window.BroadcastChannel) return;
  try {
    const S = sessionStorage, id = S.getItem('k1id') || Math.random().toString(36).slice(2); S.setItem('k1id', id);
    let ch = null;
    const reg = () => {
      const n = (+S.getItem('k1n') || 0) + 1; S.setItem('k1n', n);
      if (ch) ch.close();
      ch = new BroadcastChannel('k1-' + id + '-' + n); ch.onmessage = () => {};
      for (let k = Math.max(1, n - 8); k <= n - 2; k++) { const b = new BroadcastChannel('k1-' + id + '-' + k); b.postMessage(1); b.close(); }
    };
    reg();
    addEventListener('pageshow', e => { if (e.persisted) reg(); }); /* '뒤로'로 되살아난 화면은 새 번호로 */
  } catch (e) {}
})();
