/* 단지 걷기 — 주민 만남·채팅 서버(Cloudflare Workers + Durable Objects)
   /ws 실시간 연결 · /info 지금 몇 명 · /admin 관리 화면
   12-19 로그인: /auth/cfg 쓸 수 있는 로그인 · /auth/{google|kakao|naver|facebook} 로그인 시작 · /auth/{회사}/cb 돌아오는 곳 · /me 내 별명·캐릭터(GET 읽기, PUT 저장, DELETE 탈퇴) · /logout */
import { DurableObject } from 'cloudflare:workers';
import { Room } from './room.js';
import { ADMIN } from './admin.js';
import { Users, PROV, ready, idFrom, sha, rnd } from './users.js';
export { Users };

export class Town extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); this.room = new Room(ctx, env); }
  async fetch(req) {
    const path = new URL(req.url).pathname, ip = req.headers.get('CF-Connecting-IP') || '0';
    if (path === '/ws') { const [a, b] = Object.values(new WebSocketPair()); await this.room.connect(b, ip); return new Response(null, { status: 101, webSocket: a }); }
    if (path === '/info') return Response.json(await this.room.info());
    if (path === '/notes') return Response.json(await this.room.notes(8));
    if (path === '/admin/api') { let d = {}; try { d = await req.json(); } catch (e) { } return Response.json(await this.room.admin(safe(req.headers.get('X-Key')), d || {}, ip)); }
    return new Response('not found', { status: 404 });
  }
  webSocketMessage(ws, m) { return this.room.message(ws, m); }
  webSocketClose(ws, code) { this.room.gone(ws); try { ws.close(code >= 3000 ? code : 1000); } catch (e) { } }
  webSocketError(ws) { this.room.gone(ws); }
  alarm() { return this.room.alarm(); }
}

const safe = s => { try { return decodeURIComponent(s || ''); } catch (e) { return ''; } };
/* 로그인 API를 부를 수 있는 곳: 단지 사이트 + 내 컴퓨터 시험(localhost) */
const apiOrigin = (req, env) => { const o = req.headers.get('Origin') || ''; if (okOrigin(req, env)) return o; try { const u = new URL(o); return u.hostname === 'localhost' || u.hostname === '127.0.0.1' ? o : ''; } catch (e) { return ''; } };
const backOk = (r, env) => { try { const u = new URL(r); return (env.ORIGINS || '').split(',').map(s => s.trim()).includes(u.origin) || ((u.hostname === 'localhost' || u.hostname === '127.0.0.1') && u.protocol === 'http:'); } catch (e) { return false; } };
const cors = (o, extra = {}) => ({ 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin', 'Cache-Control': 'no-store', ...extra });
const page = (msg, back) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>로그인</title><body style="font-family:system-ui,sans-serif;padding:40px 20px;text-align:center;color:#223"><p style="font-size:17px">${msg}</p>${back ? `<p><a href="${back.replace(/"/g, '&quot;')}">단지로 돌아가기</a></p>` : ''}</body>`, { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
async function auth(req, env, url) {
  const users = env.USERS.get(env.USERS.idFromName('users')), seg = url.pathname.split('/').filter(Boolean);
  if (seg[0] === 'auth' && seg[1] === 'cfg') { const o = apiOrigin(req, env), r = {}; for (const p in PROV) r[p] = ready(env, p); return Response.json(r, { headers: o ? cors(o) : { 'Cache-Control': 'no-store' } }); }
  if (seg[0] === 'auth' && PROV[seg[1]]) {
    const p = seg[1], c = PROV[p], redirect = url.origin + '/auth/' + p + '/cb';
    if (seg.length === 2) { const r = url.searchParams.get('r') || ''; if (!backOk(r, env)) return page('잘못된 주소입니다.'); if (!ready(env, p)) return page(c.name + ' 로그인은 아직 준비 중입니다.', r);
      const st = rnd(16); await users.newState(st, p, r); const q = { client_id: env[c.id], redirect_uri: redirect, response_type: 'code', state: st, ...(c.scope ? { scope: c.scope } : {}), ...(c.extra || {}) };
      return Response.redirect(c.auth + '?' + new URLSearchParams(q), 302); }
    if (seg[2] === 'cb') { const st = url.searchParams.get('state') || '', s = await users.takeState(st); if (!s || s.p !== p) return page('로그인 시간이 지났습니다. 다시 눌러 주세요.');
      const back = s.r.split('#')[0]; if (url.searchParams.get('error') || !url.searchParams.get('code')) return Response.redirect(back + '#bjl=cancel', 302);
      try { const id = await idFrom(env, p, url.searchParams.get('code'), st, redirect), pk = await sha(p + ':' + id + ':' + (env.PK_SALT || 'bj2')), r = await users.login(pk); return Response.redirect(back + '#bjl=' + r.tok, 302); }
      catch (e) { console.warn('auth', p, e && e.message); return page(c.name + ' 로그인에 실패했습니다. 잠시 뒤 다시 해 주세요.', back); } }
    return new Response('not found', { status: 404 }); }
  /* /me, /logout: 브라우저가 Authorization: Bearer 열쇠로 부름 */
  const o = apiOrigin(req, env); if (!o) return new Response('forbidden', { status: 403 });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(o) });
  /* 12-19 우리 집 초대하기: GET /inv/코드 (집주인 별명·꾸민 집·방명록) · POST /inv/코드/p 집 안 위치·채팅 · POST /inv/코드/book 방명록 — 손님은 로그인 없이 */
  if (seg[0] === 'inv' && seg[1]) { const code = seg[1], tk = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, ''), hh = /^[0-9a-f]{64}$/.test(tk) ? await sha(tk) : null;
    let d = {}; if (req.method === 'POST') { try { const t = await req.text(); if (t.length > 4000) throw 0; d = JSON.parse(t) || {}; } catch (e) { return Response.json({ err: 'bad' }, { status: 400, headers: cors(o) }); } }
    const r = req.method === 'GET' && !seg[2] ? await users.invGet(code) : req.method === 'POST' && seg[2] === 'p' ? await users.invPing(code, hh, d) : req.method === 'POST' && seg[2] === 'book' ? await users.invBook(code, d.nick, d.txt) : undefined;
    if (r === undefined) return new Response('not found', { status: 404, headers: cors(o) });
    return Response.json(r || { err: 'gone' }, { status: r ? 200 : 404, headers: cors(o) }); }
  const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, ''); if (!/^[0-9a-f]{64}$/.test(tok)) return Response.json({ err: 'login' }, { status: 401, headers: cors(o) }); const h = await sha(tok);
  /* 12-19 /hd: 우리 집 저장(옵션·가구 배치·줄자). GET ?home=101-301 → 그 집 저장 둘, PUT {k, v, at} (v가 null이면 지움). 한 칸 최대 300KB */
  if (url.pathname === '/hd') { const HK = /^(mh:(home|measure|veranda):1(0[1-9]|1\d|2[0-2])-T?\d{3,4}|mh:cat)$/;
    if (req.method === 'GET' && url.searchParams.get('k') === 'mh:cat') { const r = await users.hdGetK(h, 'mh:cat'); return r ? Response.json(r, { headers: cors(o) }) : Response.json({ err: 'login' }, { status: 401, headers: cors(o) }); } /* 12-19 고양이 돌보기 친밀도 */
    if (req.method === 'GET') { const hm = url.searchParams.get('home') || ''; if (!/^1(0[1-9]|1\d|2[0-2])-T?\d{3,4}$/.test(hm)) return Response.json({ err: 'bad' }, { status: 400, headers: cors(o) });
      const r = await users.hdGet(h, hm); return r ? Response.json(r, { headers: cors(o) }) : Response.json({ err: 'login' }, { status: 401, headers: cors(o) }); }
    if (req.method === 'PUT') { let d; try { const t = await req.text(); if (t.length > 300000) throw 0; d = JSON.parse(t); if (!d || !HK.test(d.k) || !(d.v === null || typeof d.v === 'string')) throw 0; } catch (e) { return Response.json({ err: 'bad' }, { status: 400, headers: cors(o) }); }
      const r = await users.hdPut(h, d.k, d.v, Math.min(Date.now(), Math.round(+d.at) || Date.now())); return Response.json(r, { status: r.err === 'login' ? 401 : 200, headers: cors(o) }); }
    return new Response('not found', { status: 404, headers: cors(o) }); }
  if (url.pathname === '/inv' && req.method === 'POST') { let d = {}; try { d = JSON.parse(await req.text()) || {}; } catch (e) { } const r = d.stop ? await users.invStop(h, String(d.home || '')) : await users.invMake(h, String(d.home || '')); return Response.json(r, { status: r.err === 'login' ? 401 : 200, headers: cors(o) }); }
  if (url.pathname === '/logout' && req.method === 'POST') { await users.logout(h); return Response.json({ ok: true }, { headers: cors(o) }); }
  if (req.method === 'GET') { const m = await users.me(h); return m ? Response.json(m, { headers: cors(o) }) : Response.json({ err: 'login' }, { status: 401, headers: cors(o) }); }
  if (req.method === 'PUT') { let d = {}; try { const t = await req.text(); if (t.length > 2000) throw 0; d = JSON.parse(t) || {}; } catch (e) { return Response.json({ err: 'bad' }, { status: 400, headers: cors(o) }); }
    const r = await users.save(h, { nick: d.nick, av: d.av, home: d.home }); return Response.json(r, { status: r.err === 'login' ? 401 : 200, headers: cors(o) }); }
  if (req.method === 'DELETE') { const ok = await users.del(h); return Response.json({ ok }, { status: ok ? 200 : 401, headers: cors(o) }); }
  return new Response('not found', { status: 404, headers: cors(o) });
}
const okOrigin = (req, env) => { const o = req.headers.get('Origin') || ''; return (env.ORIGINS || '').split(',').map(s => s.trim()).includes(o) ? o : ''; };
export default {
  async fetch(req, env) {
    const url = new URL(req.url), town = () => env.TOWN.get(env.TOWN.idFromName('bj2'), { locationHint: 'apac' });
    if (url.pathname === '/ws') { if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 }); if (!okOrigin(req, env)) return new Response('forbidden', { status: 403 }); return town().fetch(req); }
    if (url.pathname === '/info') { const o = okOrigin(req, env), r = await town().fetch(req), h = new Headers(r.headers); h.set('Cache-Control', 'no-store'); h.set('Vary', 'Origin'); if (o) h.set('Access-Control-Allow-Origin', o); return new Response(r.body, { headers: h }); }
    if (url.pathname === '/notes') { const o = apiOrigin(req, env), r = await town().fetch(req), h = new Headers(r.headers); h.set('Cache-Control', 'public, max-age=30'); h.set('Vary', 'Origin'); if (o) h.set('Access-Control-Allow-Origin', o); return new Response(r.body, { headers: h }); } /* 12-19 입주민 게시판 공지(누구나 읽기) */
    if (url.pathname === '/board/api') { /* 12-20 단지 사이트의 게시판 관리 화면(톱니바퀴): 관리자 비밀번호(ADMIN_KEY)는 서버에서만 확인 */
      const o = apiOrigin(req, env); if (!o) return new Response('forbidden', { status: 403 }); const H = { ...cors(o), 'Access-Control-Allow-Headers': 'Content-Type, X-Key', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H }); if (req.method !== 'POST') return new Response('no', { status: 405, headers: H });
      let d = {}; try { d = await req.json(); } catch (e) { } d = { ...(d || {}), only: 'notes' }; if (d.op && d.op !== 'note' && d.op !== 'unnote') delete d.op;
      const r = await town().fetch(new Request(new URL('/admin/api', url), { method: 'POST', headers: req.headers, body: JSON.stringify(d) }));
      /* 12-20 사용자: 입주 현황(우리 집 등록 세대·회원 수)은 관리자 페이지에서만 — 비밀번호가 맞은 답에만 붙임 */
      if (r.ok) { let j = null; try { j = await r.clone().json(); } catch (e) { } if (j && !j.err) { try { j.st = await env.USERS.get(env.USERS.idFromName('users')).stats(); } catch (e) { } return Response.json(j, { headers: H }); } }
      return new Response(r.body, { status: r.status, headers: { ...H, 'Content-Type': 'application/json' } }); }
    if (url.pathname === '/hit') { /* 12-24 방문객 세기: 우리 사이트에서 보낸 것만, 본문은 '1'(오늘 처음) 또는 '0' */ if (req.method !== 'POST' || !apiOrigin(req, env)) return new Response(null, { status: 204 }); let b = ''; try { b = (await req.text()).slice(0, 2); } catch (e) { } try { await env.USERS.get(env.USERS.idFromName('users')).hit(b === '1'); } catch (e) { } return new Response(null, { status: 204, headers: cors(apiOrigin(req, env)) }); }
    if (url.pathname === '/admin/api') { if (req.method !== 'POST' || (req.headers.get('Origin') && req.headers.get('Origin') !== url.origin)) return new Response('forbidden', { status: 403 }); return town().fetch(req); }
    if (url.pathname.startsWith('/auth/') || url.pathname === '/me' || url.pathname === '/hd' || url.pathname === '/inv' || url.pathname.startsWith('/inv/') || url.pathname === '/logout') return auth(req, env, url);
    if (url.pathname === '/admin') return new Response(ADMIN, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex' } });
    return new Response('단지 걷기 만남 서버가 켜져 있습니다.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  },
};
