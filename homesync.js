/* 12-19 사용자 '우리 집 지정하면 우리 집의 옵션이나 모든 변경사항을 계정별로 데이터베이스에 저장 (무료 티어)'.
   로그인한 사람이 '우리 집'(?home=동-호)으로 들어오면:
   1) 들어갈 때: 서버(Cloudflare 무료 SQLite)에 저장된 그 집의 옵션·가구 배치(mh:home:동-호)와 줄자 치수(mh:measure:동-호)를 받아
      이 브라우저 것보다 새것이면 덮어씀 → 다른 기기·브라우저에서도 같은 집 그대로. 이 브라우저 것이 더 새것이면 서버로 올림
   2) 그 뒤로 바뀔 때마다(저장될 때마다) 1.5초 모아서 서버에 올림
   로그인 안 했으면 아무것도 안 함(지금처럼 이 브라우저에만 저장) */
import { SERVER } from './meet-config.js';

const TOK = 'bjTok', AT = 'mh:at:';
const raw = Storage.prototype.getItem, rawSet = Storage.prototype.setItem, rawDel = Storage.prototype.removeItem;
const tok = () => { try { return raw.call(localStorage, TOK) || ''; } catch (e) { return ''; } };
const call = async (path, method, body) => { const t = tok(); if (!t || !SERVER) return null;
  try { const r = await fetch(SERVER + path, { method: method || 'GET', headers: { Authorization: 'Bearer ' + t, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return r.status === 200 ? await r.json() : null; } catch (e) { return null; } };

let started = false;
export function syncHome(home) {
  if (started || !/^1\d\d-T?\d{3,4}$/.test(home || '') || !tok() || !SERVER) return Promise.resolve(false); started = true;
  const keys = ['mh:home:' + home, 'mh:measure:' + home, 'mh:veranda:' + home], ls = localStorage;
  const atOf = k => +(raw.call(ls, AT + k) || 0) || (() => { try { return JSON.parse(raw.call(ls, k) || 'null').at || 0; } catch (e) { return 0; } })();
  const timers = {}, push = k => { clearTimeout(timers[k]); timers[k] = setTimeout(() => { delete timers[k]; const v = raw.call(ls, k); call('/hd', 'PUT', { k, v: v === null ? '' : v, at: atOf(k) || Date.now() }); }, 1500); };
  /* 들어가기: 서버 것과 비교(최대 3초만 기다리고, 늦으면 이 브라우저 것으로 시작) */
  const pull = call('/hd?home=' + encodeURIComponent(home)).then(srv => { if (!srv) return false;
    for (const k of keys) { const s = srv[k], la = atOf(k), lv = raw.call(ls, k);
      if (s && s.at > la) { if (s.v) rawSet.call(ls, k, s.v); else rawDel.call(ls, k); rawSet.call(ls, AT + k, String(s.at)); } /* 빈 값 = 다른 기기에서 처음 구성으로 되돌림 */
      else if (lv !== null && (!s || la > s.at)) push(k); }
    return true; });
  /* 그 뒤 저장될 때마다 올리기: 이 집 두 칸에 쓰거나 지우는 것을 지켜봄 */
  Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === ls && keys.includes(k)) { rawSet.call(ls, AT + k, String(Date.now())); push(k); } };
  Storage.prototype.removeItem = function (k) { rawDel.call(this, k); if (this === ls && keys.includes(k)) { rawSet.call(ls, AT + k, String(Date.now())); push(k); } };
  addEventListener('pagehide', () => { for (const k in timers) { clearTimeout(timers[k]); const v = raw.call(ls, k);
    try { fetch(SERVER + '/hd', { method: 'PUT', keepalive: true, headers: { Authorization: 'Bearer ' + tok(), 'Content-Type': 'application/json' }, body: JSON.stringify({ k, v: v === null ? '' : v, at: atOf(k) || Date.now() }) }); } catch (e) { } } });
  return Promise.race([pull, new Promise(r => setTimeout(() => r(false), 3000))]);
}
