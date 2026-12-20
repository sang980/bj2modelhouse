/* 주민 만남 방 하나 — 접속·위치·채팅·신고·차단. Cloudflare 전용 부분은 worker.js에만 있음.
   아무도 움직이지 않을 때는 잠들어(hibernation) 무료 한도를 쓰지 않도록 타이머를 두지 않음. */
import { cleanChat, cleanName } from './filter.js';

export const MAX = 60;              /* 동시에 걷는 사람 */
const NEAR = 120;                   /* 이보다 멀면 위치를 다섯 번에 한 번만 보냄 */
const DAY = 864e5, KEEP_CHAT = DAY, KEEP_REPORT = 30 * DAY, STALE = 150e3;
const WHY = ['욕설·비방', '도배·광고', '개인정보', '성적인 말', '기타'];
const enc = new TextEncoder();
const hex = async (s, n) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].slice(0, n).map(b => b.toString(16).padStart(2, '0')).join('');
const stamp = t => String(t).padStart(14, '0');

export class Room {
  constructor(ctx, env = {}) {
    this.ctx = ctx; this.env = env; this.st = ctx.storage; this.m = new Map(); this.rate = new Map(); this.wrong = new Map(); this.swept = 0;
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) this.m.set(ws, a); } /* 잠들었다 깨어남 */
  }
  async cfg() { if (!this.c) { this.c = await this.st.get('cfg') || null; if (!this.c) { this.c = { salt: crypto.randomUUID(), code: '' }; await this.st.put('cfg', this.c); } } return this.c; }
  get people() { return [...this.m].filter(([, a]) => a.id); }
  send(ws, o) { try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) { } }
  all(o, but) { const s = JSON.stringify(o); for (const [ws] of this.people) if (ws !== but) this.send(ws, s); }
  no(ws, why, bye = true) { this.send(ws, { t: 'no', why }); if (bye) { this.m.delete(ws); try { ws.close(4000, why); } catch (e) { } } }

  async info() { const c = await this.cfg(); this.sweep(true); return { n: this.people.length, max: MAX, code: !!c.code }; }

  /* 새 연결(아직 별명을 안 보낸 상태) */
  async connect(ws, ip) {
    const c = await this.cfg(), iph = await hex(c.salt + '|ip|' + ip, 8), now = Date.now(); this.sweep(true);
    this.ctx.acceptWebSocket(ws); const a = { iph, at: now }; this.m.set(ws, a); ws.serializeAttachment(a);
    const b = await this.st.get('ban:ip:' + iph); if (b && b.until > now) return this.no(ws, 'ban');
    if ([...this.m.values()].filter(q => q.iph === iph).length > 12) return this.no(ws, 'full'); /* 같은 공유기에서 지나치게 많은 연결 */
  }
  /* 끊긴 줄 모르고 남은 연결 정리 */
  sweep(force) {
    const now = Date.now(); if (!force && now - this.swept < 30e3) return; this.swept = now;
    for (const [ws, a] of [...this.m]) { const p = this.ctx.getWebSocketAutoResponseTimestamp ? this.ctx.getWebSocketAutoResponseTimestamp(ws) : null, seen = Math.max(a.at || 0, a.seen || 0, p ? +p : 0);
      if (now - seen > (a.id ? STALE : 20e3)) { this.gone(ws); try { ws.close(4001, 'idle'); } catch (e) { } } } }
  gone(ws) { const a = this.m.get(ws); this.m.delete(ws); this.rate.delete(ws); if (a && a.id && ![...this.m.values()].some(q => q.id === a.id)) this.all({ t: 'out', id: a.id }); }

  /* 종류별 속도 제한: 초당 r개, 한꺼번에 n개까지 */
  take(ws, k, r, n) { let L = this.rate.get(ws); if (!L) this.rate.set(ws, L = {}); const now = Date.now(), q = L[k] || (L[k] = { v: n, t: now }); q.v = Math.min(n, q.v + (now - q.t) / 1000 * r); q.t = now; if (q.v < 1) return false; q.v--; return true; }

  async message(ws, raw) {
    const a = this.m.get(ws); if (!a) return;
    if (typeof raw === 'string' && raw.startsWith('{"t":"au"')) return this.audio(ws, a, raw);
    if (typeof raw === 'string' && raw.startsWith('{"t":"vf"')) return this.frame(ws, a, raw);
    if (typeof raw !== 'string' || raw.length > 900) return;
    if (!this.take(ws, 'any', 14, 40)) { a.over = (a.over || 0) + 1; if (a.over > 300) { this.gone(ws); this.no(ws, 'fast'); } return; }
    let d; try { d = JSON.parse(raw); } catch (e) { return; } if (!d || typeof d !== 'object') return;
    if (d.t === 'hi') return this.hi(ws, a, d);
    if (!a.id) return;
    a.seen = Date.now(); this.sweep();
    if (d.t === 'p') return this.pos(ws, a, d.p);
    if (d.t === 'k' && Number.isInteger(d.c) && d.c >= 1 && d.c <= 22 && d.c !== a.c && this.take(ws, 'k', .2, 3)) { a.c = d.c; ws.serializeAttachment(this.keep(a)); return this.all({ t: 'in', id: a.id, n: a.n, c: a.c, p: a.p }, ws); } /* 다른 캐릭터로 바꿈 */
    if (d.t === 'c') return this.chat(ws, a, d.m);
    if (d.t === 'r') return this.report(ws, a, d);
    if (d.t === 'g') return this.game(ws, a, d);
    if (d.t === 'tv') return this.turn(ws);
  }

  async hi(ws, a, d) {
    if (a.id || a.busy) return; a.busy = true;
    try {
      const c = await this.cfg(), now = Date.now();
      if (c.code) { const w = this.wrong.get(a.iph) || { n: 0, t: now }; if (now - w.t > 600e3) { w.n = 0; w.t = now; } if (w.n >= 10) return this.no(ws, 'wait'); if (String(d.k || '').trim() !== c.code) { w.n++; this.wrong.set(a.iph, w); return this.no(ws, 'code'); } }
      const uid = String(d.u || ''); if (!/^[\w-]{20,60}$/.test(uid)) return this.no(ws, 'bad');
      let n = cleanName(d.n); if (!n) return this.no(ws, 'name');
      const id = await hex(c.salt + '|id|' + uid, 6), ban = await this.st.get('ban:' + id); if (ban && ban.until > now) return this.no(ws, 'ban');
      if (!this.m.has(ws)) return;
      for (const [o, q] of [...this.m]) if (o !== ws && q.id === id) this.no(o, 'twin'); /* 같은 사람이 다른 창에서 들어옴 */
      const P = this.people; if (P.length >= MAX) return this.no(ws, 'full');
      const used = new Set(P.map(([, q]) => q.n)); if (used.has(n)) { let k = 2; while (used.has(n + k)) k++; n += k; }
      a.id = id; a.n = n; a.c = Number.isInteger(d.c) && d.c >= 1 && d.c <= 22 ? d.c : 1; a.p = this.okPos(d.p) || [0, 0, 0, 0, 0]; a.seen = now; ws.serializeAttachment(this.keep(a));
      this.send(ws, { t: 'ok', id, n, max: MAX, list: P.map(([, q]) => ({ id: q.id, n: q.n, c: q.c, p: q.p })) });
      this.all({ t: 'in', id, n, c: a.c, p: a.p }, ws);
    } finally { a.busy = false; }
  }
  keep(a) { return { iph: a.iph, at: a.at, seen: a.seen, id: a.id, n: a.n, c: a.c, p: a.p }; }
  okPos(p) { if (!Array.isArray(p) || p.length !== 5 || !p.every(Number.isFinite)) return null; const [x, y, z, w, s] = p; if (Math.abs(x) > 3000 || Math.abs(z) > 3000 || Math.abs(y) > 400) return null; const r = v => Math.round(v * 100) / 100; return [r(x), r(y), r(z), r(Math.atan2(Math.sin(w), Math.cos(w))), r(Math.max(0, Math.min(99, s)))]; } /* 12-20: 상태 칸 40까지만 받아 고양이 쓰다듬기(41)·자동차(60~)가 다른 주민에겐 앉은 자세(40)로 보이던 것 → 99까지 */
  pos(ws, a, raw) {
    if (!this.take(ws, 'p', 7, 14)) return; const p = this.okPos(raw); if (!p) return; a.p = p; a.k = (a.k || 0) + 1;
    const s = JSON.stringify({ t: 'p', id: a.id, p }), every = p[4] === 0 || a.k % 5 === 0;
    for (const [o, q] of this.people) if (o !== ws && (every || Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) < NEAR)) this.send(o, s);
    const now = Date.now(); if (p[4] === 0 || now - (a.sv || 0) > 3000) { a.sv = now; ws.serializeAttachment(this.keep(a)); }
  }

  /* 12-15 배드민턴: 두 사람 사이에만 전하는 경기 신호(참여·시작·친 공·점수). 저장하지 않음 */
  game(ws, a, d) {
    const to = String(d.to || ''), g = d.g; if (!/^[0-9a-f]{12}$/.test(to) || to === a.id || !g || typeof g !== 'object' || Array.isArray(g) || typeof g.k !== 'string' || g.k.length > 8) return;
    if (!this.take(ws, 'g', 6, 20)) return; const who = this.people.find(([, q]) => q.id === to); if (who) this.send(who[0], { t: 'g', id: a.id, n: a.n, g });
  }

  /* 12-19 음성 서버 중계: 같은 와이파이인데도 공유기가 기기끼리 직접 통신을 막아 음성이 안 되던 것 → 직접 연결이 안 되는 두 사람은
     전화 품질(8kHz) 말소리 조각을 이 서버로 보내 가까운 상대(최대 8명)에게만 바로 넘김. 저장·녹음하지 않음 */
  audio(ws, a, raw) {
    if (!a.id || raw.length > 1700 || !this.take(ws, 'au', 14, 30)) return;
    let d; try { d = JSON.parse(raw); } catch (e) { return; }
    const to = Array.isArray(d.to) ? d.to.slice(0, 8).map(String) : []; if (!to.length || typeof d.d !== 'string' || d.d.length > 1400 || !/^[A-Za-z0-9+/=]+$/.test(d.d)) return;
    a.seen = Date.now(); const s = JSON.stringify({ t: 'au', id: a.id, d: d.d });
    for (const [o, q] of this.people) if (o !== ws && to.includes(q.id) && (!a.p || !q.p || Math.hypot(q.p[0] - a.p[0], q.p[2] - a.p[2]) < 40)) this.send(o, s);
  }

  /* 12-19 주민 카페 화상 채팅: 바로 연결이 안 되는 두 사람은 작은 얼굴 사진(112px JPEG, 초당 5장)을 이 서버로 — 같은 테이블 상대(최대 3명)에게만 바로 넘김. 저장 안 함 */
  frame(ws, a, raw) {
    if (!a.id || raw.length > 8200 || !this.take(ws, 'vf', 7, 14)) return;
    let d; try { d = JSON.parse(raw); } catch (e) { return; }
    const to = Array.isArray(d.to) ? d.to.slice(0, 3).map(String) : []; if (!to.length || typeof d.d !== 'string' || d.d.length > 8000 || !/^[A-Za-z0-9+/=]+$/.test(d.d)) return;
    a.seen = Date.now(); const s = JSON.stringify({ t: 'vf', id: a.id, d: d.d });
    for (const [o, q] of this.people) if (o !== ws && to.includes(q.id) && (!a.p || !q.p || Math.hypot(q.p[0] - a.p[0], q.p[2] - a.p[2]) < 20)) this.send(o, s);
  }

  /* 12-19 음성 중계(Cloudflare TURN): 들어와 있는 주민에게만 짧은 기간 쓰는 중계 열쇠를 줌(진짜 키는 서버 비밀값 TURN_KEY_ID·TURN_KEY_API_TOKEN, 화면에 안 나감).
     30분마다 한 번만 새로 받아 여럿이 함께 씀 — 비밀값이 없으면 빈 목록(직접 연결만) */
  async turn(ws) {
    if (!this.take(ws, 'tv', 1 / 120, 3)) return;
    const id = String(this.env.TURN_KEY_ID || ''), tok = String(this.env.TURN_KEY_API_TOKEN || ''); if (!id || !tok) return this.send(ws, { t: 'tv', s: [] });
    const now = Date.now();
    if (!this.tv || now - this.tv.at > 30 * 60e3) {
      try {
        const r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + encodeURIComponent(id) + '/credentials/generate-ice-servers', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 4 * 3600 }) });
        if (!r.ok) throw new Error('turn ' + r.status); const j = await r.json(); this.tv = { at: now, s: (Array.isArray(j.iceServers) ? j.iceServers : []).filter(x => x && x.username && x.credential) };
      } catch (e) { console.log('turn', String(e)); return this.send(ws, { t: 'tv', s: [] }); }
    }
    this.send(ws, { t: 'tv', s: this.tv.s });
  }

  async chat(ws, a, raw) {
    if (typeof raw !== 'string') return; const now = Date.now();
    if (!this.take(ws, 'c', .6, 4)) return this.send(ws, { t: 'tip', why: 'slow' });
    const { text, masked } = cleanChat(raw); if (!text) return;
    if (a.last === text && now - a.lastAt < 15e3) return this.send(ws, { t: 'tip', why: 'same' }); a.last = text; a.lastAt = now;
    const mute = await this.st.get('mute:' + a.id); if (mute && mute.until > now) return this.send(ws, { t: 'tip', why: 'mute' });
    this.all({ t: 'c', id: a.id, n: a.n, m: text }); if (masked) this.send(ws, { t: 'tip', why: 'mask' });
    await this.st.put('chat:' + stamp(now) + ':' + a.id, { id: a.id, n: a.n, m: text, at: now }); await this.wake();
  }
  async wake() { if (!this.alarmOn && !(await this.st.getAlarm())) await this.st.setAlarm(Date.now() + 36e5); this.alarmOn = true; }

  async report(ws, a, d) {
    if (!this.take(ws, 'r', 1 / 60, 4)) return this.send(ws, { t: 'tip', why: 'slow' });
    const id = String(d.id || ''); if (!/^[0-9a-f]{12}$/.test(id) || id === a.id) return; const now = Date.now();
    const log = [...(await this.st.list({ prefix: 'chat:', reverse: true, limit: 400 })).values()].filter(q => q.id === id), who = this.people.find(([, q]) => q.id === id);
    if (!who && !log.length) return;
    const old = [...(await this.st.list({ prefix: 'rep:' + id + ':' })).values()]; if (old.some(q => q.by === a.id && now - q.at < DAY)) return this.send(ws, { t: 'tip', why: 'reported' });
    const rep = { id, n: who ? who[1].n : log[0].n, iph: who ? who[1].iph : '', by: a.id, byIp: a.iph, why: WHY[d.y] || WHY[4], at: now, log: log.slice(0, 10).reverse().map(q => q.m) };
    await this.st.put('rep:' + id + ':' + stamp(now), rep); await this.wake(); this.send(ws, { t: 'tip', why: 'reported' });
    /* 서로 다른 곳의 세 사람이 하루 안에 신고하면 하루 동안 채팅 정지 */
    const L = [...old, rep].filter(q => now - q.at < DAY); if (new Set(L.map(q => q.by)).size >= 3 && new Set(L.map(q => q.byIp)).size >= 3) { await this.st.put('mute:' + id, { n: rep.n, until: now + DAY }); if (who) this.send(who[0], { t: 'tip', why: 'mute' }); }
  }

  /* 한 시간마다: 하루 지난 채팅, 한 달 지난 신고, 끝난 정지를 지움 */
  async alarm() {
    const now = Date.now(), del = []; let left = 0;
    for (const [k, v] of await this.st.list({ prefix: 'chat:' })) now - v.at > KEEP_CHAT ? del.push(k) : left++;
    for (const [k, v] of await this.st.list({ prefix: 'rep:' })) now - v.at > KEEP_REPORT ? del.push(k) : left++;
    for (const [pre, ms] of [['try:', DAY], ['aok:', 90 * DAY]]) for (const [k, v] of await this.st.list({ prefix: pre })) now - v.at > ms ? del.push(k) : left++;
    for (const pre of ['mute:', 'ban:']) for (const [k, v] of await this.st.list({ prefix: pre })) v.until < now ? del.push(k) : left++;
    for (let i = 0; i < del.length; i += 100) await this.st.delete(del.slice(i, i + 100));
    this.alarmOn = left > 0; if (left) await this.st.setAlarm(now + 36e5);
  }

  /* 관리 화면(비밀번호 확인은 여기서) */
  async admin(key, d, ip) {
    const c = await this.cfg(), want = String(this.env.ADMIN_KEY || ''); if (want.length < 4) return { err: 'off' };
    /* 짧은 비밀번호도 마구 넣어 맞히지 못하게: 한 곳에서 5번 틀리면 1시간, 모두 합쳐 하루 40번 틀리면 그날은 전에 들어온 적 있는 곳만. 서버가 잠들어도 남도록 저장 */
    const iph = await hex(c.salt + '|ip|' + ip, 8), now = Date.now(), fresh = (w, ms) => w && now - w.at < ms ? w : { n: 0, at: now };
    const mine = fresh(await this.st.get('try:' + iph), 36e5), sum = fresh(await this.st.get('try:all'), DAY), known = await this.st.get('aok:' + iph);
    if (mine.n >= 5 || (sum.n >= 40 && !known)) return { err: 'wait' };
    if (await hex(c.salt + '|key|' + key, 32) !== await hex(c.salt + '|key|' + want, 32)) { mine.n++; sum.n++; await this.st.put('try:' + iph, mine); await this.st.put('try:all', sum); await this.wake(); return { err: 'key', left: 5 - mine.n }; }
    if (mine.n) await this.st.delete('try:' + iph); if (!known || now - known.at > DAY) { await this.st.put('aok:' + iph, { at: now }); await this.wake(); }
    const id = /^[0-9a-f]{12}$/.test(d.id || '') ? d.id : null;
    if (d.op === 'code') { c.code = plainCode(d.code); await this.st.put('cfg', c); }
    if (d.op === 'ban' && id) { const days = Math.max(1, Math.min(365, +d.days || 7)), v = { n: String(d.n || '').slice(0, 12), until: now + days * DAY }; await this.st.put('ban:' + id, v); let iph = ''; for (const [ws, a] of this.people) if (a.id === id) { iph = a.iph; this.gone(ws); this.no(ws, 'ban'); } if (d.ip) { if (!iph) for (const q of (await this.st.list({ prefix: 'rep:' + id + ':' })).values()) iph = q.iph || iph; if (iph) await this.st.put('ban:ip:' + iph, v); } await this.wake(); }
    if (d.op === 'free' && typeof d.k === 'string' && /^(ban|mute):/.test(d.k)) await this.st.delete(d.k);
    /* 12-19 사용자: 입주민 게시판 공지(관리자가 올리면 동 1층 게시판에 한 장씩 붙음, 최대 30개 보관·게시판엔 최근 6개) */
    if (d.op === 'note') { const t = String(d.t || '').replace(/\s+/g, ' ').trim().slice(0, 24), b = String(d.b || '').replace(/\r/g, '').trim().slice(0, 300), p = Number.isFinite(+d.p) && +d.p > 0 ? Math.min(+d.p, now + 400 * DAY) : now, nid = /^\d{14}$/.test(d.nid || '') ? d.nid : stamp(now), e = Number.isFinite(+d.e) && +d.e > p ? Math.min(+d.e, now + 800 * DAY) : 0;
      if (t) { await this.st.put('note:' + nid, { id: nid, t, b, c: Math.max(0, Math.min(5, +d.c || 0)), p, e, at: now }); const all = [...(await this.st.list({ prefix: 'note:' })).keys()]; if (all.length > 60) await this.st.delete(all.slice(0, all.length - 60)); } }
    if (d.op === 'unnote' && /^\d{14}$/.test(d.nid || '')) await this.st.delete('note:' + d.nid);
    if (d.only === 'notes') return { notes: await this.notes(60, true), now };
    if (d.op === 'done' && id) await this.st.delete([...(await this.st.list({ prefix: 'rep:' + id + ':' })).keys()].slice(0, 128));
    const off = []; for (const pre of ['mute:', 'ban:']) for (const [k, v] of await this.st.list({ prefix: pre })) if (v.until > now) off.push({ k, ...v });
    return { n: this.people.length, max: MAX, code: c.code, now: this.people.map(([, a]) => ({ id: a.id, n: a.n })), off,
      rep: [...(await this.st.list({ prefix: 'rep:', limit: 500 })).values()].map(({ id, n, why, at, log }) => ({ id, n, why, at, log })).sort((a, b) => b.at - a.at),
      chat: [...(await this.st.list({ prefix: 'chat:', reverse: true, limit: 100 })).values()], notes: await this.notes(60, true) };
  }
  /* 게시 시각(p)이 된 공지만 게시판에, 최근 것부터 */
  /* 12-20 사용자: 시험 공지 8장을 한 번만 붙임(2027-01-31 23:59 KST까지) — 관리자가 떼면 다시 생기지 않음 */
  async seed() { if (this.seeded || await this.st.get('seed:n1')) { this.seeded = true; return; } this.seeded = true;
    const L = [['12월 승강기 정기 점검', '12월 23일(화) 오전 10시~12시 108동 승강기 2대를 차례로 점검합니다.\n점검 중에는 계단을 이용해 주세요.'], ['분리수거 요일 변경 안내', '1월부터 분리수거는 매주 화·금 저녁 6시~10시입니다.'], ['겨울철 동파 예방', '외출 시 보일러를 외출 모드로 두고, 실외기실 수도꼭지를 조금 열어 두세요.'], ['방문 차량 주차 안내', '방문 차량은 관리사무소에 등록해 주세요.'], ['주민 카페 개장', '118동 앞 주민 카페가 문을 열었습니다.'], ['크리스마스 트리 점등식', '24일 저녁 6시 중앙 광장'], ['택배 보관함 이용 안내', ''], ['층간소음 줄이기 캠페인', '밤 10시 이후에는 세탁기·청소기 사용을 삼가 주세요.']];
    const p0 = Date.parse('2026-12-20T08:00:00+09:00'), e = Date.parse('2027-01-31T23:59:00+09:00'), now = Date.now();
    for (let i = 0; i < L.length; i++) { const id = stamp(p0 - i * DAY); await this.st.put('note:' + id, { id, t: L[i][0], b: L[i][1], c: i % 6, p: p0 - i * DAY, e, at: now }); }
    await this.st.put('seed:n1', { at: now }); }
  async notes(n = 6, all = false) { const now = Date.now(); await this.seed(); return [...(await this.st.list({ prefix: 'note:' })).values()].map(q => ({ ...q, p: q.p || q.at })).filter(q => all || (q.p <= now && !(q.e > 0 && q.e <= now))).sort((a, b) => b.p - a.p).slice(0, n);
  }
}
const plainCode = s => String(s || '').trim().slice(0, 20);
