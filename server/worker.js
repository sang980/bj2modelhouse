/* 단지 걷기 — 주민 만남·채팅 서버(Cloudflare Workers + Durable Objects)
   /ws 실시간 연결 · /info 지금 몇 명 · /admin 관리 화면 */
import { DurableObject } from 'cloudflare:workers';
import { Room } from './room.js';
import { ADMIN } from './admin.js';

export class Town extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); this.room = new Room(ctx, env); }
  async fetch(req) {
    const path = new URL(req.url).pathname, ip = req.headers.get('CF-Connecting-IP') || '0';
    if (path === '/ws') { const [a, b] = Object.values(new WebSocketPair()); await this.room.connect(b, ip); return new Response(null, { status: 101, webSocket: a }); }
    if (path === '/info') return Response.json(await this.room.info());
    if (path === '/admin/api') { let d = {}; try { d = await req.json(); } catch (e) { } return Response.json(await this.room.admin(safe(req.headers.get('X-Key')), d || {}, ip)); }
    return new Response('not found', { status: 404 });
  }
  webSocketMessage(ws, m) { return this.room.message(ws, m); }
  webSocketClose(ws, code) { this.room.gone(ws); try { ws.close(code >= 3000 ? code : 1000); } catch (e) { } }
  webSocketError(ws) { this.room.gone(ws); }
  alarm() { return this.room.alarm(); }
}

const safe = s => { try { return decodeURIComponent(s || ''); } catch (e) { return ''; } };
const okOrigin = (req, env) => { const o = req.headers.get('Origin') || ''; return (env.ORIGINS || '').split(',').map(s => s.trim()).includes(o) ? o : ''; };
export default {
  async fetch(req, env) {
    const url = new URL(req.url), town = () => env.TOWN.get(env.TOWN.idFromName('bj2'), { locationHint: 'apac' });
    if (url.pathname === '/ws') { if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 }); if (!okOrigin(req, env)) return new Response('forbidden', { status: 403 }); return town().fetch(req); }
    if (url.pathname === '/info') { const o = okOrigin(req, env), r = await town().fetch(req), h = new Headers(r.headers); h.set('Cache-Control', 'no-store'); h.set('Vary', 'Origin'); if (o) h.set('Access-Control-Allow-Origin', o); return new Response(r.body, { headers: h }); }
    if (url.pathname === '/admin/api') { if (req.method !== 'POST' || (req.headers.get('Origin') && req.headers.get('Origin') !== url.origin)) return new Response('forbidden', { status: 403 }); return town().fetch(req); }
    if (url.pathname === '/admin') return new Response(ADMIN, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex' } });
    return new Response('단지 걷기 만남 서버가 켜져 있습니다.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  },
};
