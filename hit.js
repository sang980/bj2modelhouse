/* 12-24 사용자 '방문객 수를 날짜, 시간별로': 페이지를 열 때 서버에 '왔다'만 알림(누구인지·어디서인지는 안 보냄). 오늘 처음이면 '1', 아니면 '0'. 사진 굽기·숨은 창·내 컴퓨터 시험은 안 셈 */
import { SERVER } from './meet-config.js';
try {
  if (SERVER && window.top === window && !/[?&]cap=/.test(location.search) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    const d = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), k = 'bj:vday'; let nw = false;
    try { nw = localStorage.getItem(k) !== d; if (nw) localStorage.setItem(k, d); } catch (e) { }
    navigator.sendBeacon(SERVER + '/hit', nw ? '1' : '0');
  }
} catch (e) { }
