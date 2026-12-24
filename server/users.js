/* 12-19 사용자 '구글·카카오·페이스북·네이버 로그인, 처음엔 별명·아바타 고르기, 자동 로그인 최대한 길게, 아바타 정보는 서버에 저장'.
   무료 요금제(SQLite Durable Object 하나)에 회원·로그인 기록을 둠.
   저장하는 것: 로그인 회사+그 회사의 회원 번호를 섞은 값(SHA-256, 원래 번호는 저장 안 함), 별명, 캐릭터 번호, 가입·마지막 접속 날짜. 이메일·실명·사진은 받지 않음.
   자동 로그인: 로그인하면 긴 무작위 열쇠(토큰)를 브라우저에 주고 서버엔 그 열쇠의 SHA-256만 저장. 400일 동안 유효하고, 접속할 때마다 다시 400일로 늘어남 */
import { DurableObject } from 'cloudflare:workers';
import { cleanName, cleanChat } from './filter.js';

const DAY = 864e5, SESS = 400 * DAY, AVN = 22;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export const rnd = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));

export class Users extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    for (const q of ['CREATE TABLE IF NOT EXISTS users(uid TEXT PRIMARY KEY, pk TEXT UNIQUE, nick TEXT, nk TEXT UNIQUE, av INTEGER, ct INTEGER, seen INTEGER)', 'CREATE TABLE IF NOT EXISTS sess(h TEXT PRIMARY KEY, uid TEXT, exp INTEGER)', 'CREATE INDEX IF NOT EXISTS sess_uid ON sess(uid)', 'CREATE TABLE IF NOT EXISTS st(s TEXT PRIMARY KEY, p TEXT, r TEXT, exp INTEGER)']) this.sql.exec(q);
    try { this.sql.exec('ALTER TABLE users ADD COLUMN home TEXT'); } catch (e) { /* 이미 있음 */ }
    /* 12-19 사용자 '우리 집의 옵션이나 모든 변경사항을 계정별로 저장': 집(동·호)마다 옵션·가구 배치(mh:home:…)와 줄자 치수(mh:measure:…)를 회원별로 */
    this.sql.exec('CREATE TABLE IF NOT EXISTS hd(uid TEXT, k TEXT, v TEXT, at INTEGER, PRIMARY KEY(uid, k))');
    /* 12-19 사용자 '우리 집 초대하기': 초대 코드(7일, 쓸 때마다 연장) · 방명록 */
    this.sql.exec('CREATE TABLE IF NOT EXISTS inv(code TEXT PRIMARY KEY, uid TEXT, home TEXT, exp INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS book(code TEXT, nick TEXT, txt TEXT, t INTEGER)'); this.sql.exec('CREATE INDEX IF NOT EXISTS book_c ON book(code)');
    /* 12-24 사용자 '방문객 수를 날짜, 시간별로 그래프': 한 시간 칸마다 방문자 수(v, 그날 처음 온 브라우저)와 페이지 수(p)만 셈. 누구인지는 저장 안 함 */
    this.sql.exec('CREATE TABLE IF NOT EXISTS vis(h INTEGER PRIMARY KEY, v INTEGER, p INTEGER)');
    this.pres = new Map(); this.chat = new Map();
  }
  hit(nw) { const h = Math.floor(Date.now() / 36e5) * 36e5; this.sql.exec('INSERT INTO vis VALUES(?,?,1) ON CONFLICT(h) DO UPDATE SET v = v + excluded.v, p = p + 1', h, nw ? 1 : 0); if (Math.random() < .01) this.sql.exec('DELETE FROM vis WHERE h < ?', h - 400 * DAY); return true; }
  one(q, ...a) { const r = this.sql.exec(q, ...a).toArray(); return r[0] || null; }
  /* 12-20 사용자: 관리자 페이지 입주 현황 — 우리 집(동·호)을 등록한 서로 다른 세대 수와 회원 수만 셈(누가 어느 집인지는 내보내지 않음) */
  stats() { const a = this.one("SELECT COUNT(DISTINCT home) AS n FROM users WHERE home IS NOT NULL AND home != ''"), b = this.one('SELECT COUNT(*) AS n FROM users'); return { homes: Math.min(892, (a && a.n) | 0), members: (b && b.n) | 0, total: 892, mem: this.memStats() }; }
  /* 12-20 사용자 '관리자 페이지에 입주민 관리 — 총 회원 수 같은 통계': 숫자 묶음 + 전체 회원(별명·가입·마지막 접속·집 등록 여부만, 동·호수와 로그인 회사는 안 보냄) */
  memStats() { const now = Date.now(), K = 9 * 36e5, d0 = Math.floor((now + K) / DAY) * DAY - K, n = (q, ...v) => { const r = this.one(q, ...v); return (r && r.n) | 0; };
    const r = { total: n('SELECT COUNT(*) AS n FROM users'), named: n("SELECT COUNT(*) AS n FROM users WHERE nick IS NOT NULL AND nick != ''"), withHome: n("SELECT COUNT(*) AS n FROM users WHERE home IS NOT NULL AND home != ''"),
      newToday: n('SELECT COUNT(*) AS n FROM users WHERE ct >= ?', d0), new7: n('SELECT COUNT(*) AS n FROM users WHERE ct >= ?', d0 - 6 * DAY), new30: n('SELECT COUNT(*) AS n FROM users WHERE ct >= ?', d0 - 29 * DAY),
      actToday: n('SELECT COUNT(*) AS n FROM users WHERE seen >= ?', d0), act7: n('SELECT COUNT(*) AS n FROM users WHERE seen >= ?', d0 - 6 * DAY), act30: n('SELECT COUNT(*) AS n FROM users WHERE seen >= ?', d0 - 29 * DAY), day: [], dong: [], recent: [] };
    for (let i = 13; i >= 0; i--) { const s = d0 - i * DAY; r.day.push([s, n('SELECT COUNT(*) AS n FROM users WHERE ct >= ? AND ct < ?', s, s + DAY)]); }
    for (const q of this.sql.exec("SELECT substr(home, 1, 3) AS d, COUNT(*) AS m, COUNT(DISTINCT home) AS h FROM users WHERE home IS NOT NULL AND home != '' GROUP BY d ORDER BY d").toArray()) r.dong.push([q.d, q.m | 0, q.h | 0]);
    for (const q of this.sql.exec('SELECT nick, ct, seen, (home IS NOT NULL AND home != \'\') AS hm FROM users ORDER BY ct DESC LIMIT 10000').toArray()) r.recent.push([q.nick || '', q.ct ? +q.ct : 0, q.seen ? +q.seen : 0, q.hm ? 1 : 0]);
    r.vd = []; r.vh = []; const vs = (a, b) => this.one('SELECT COALESCE(SUM(v),0) AS v, COALESCE(SUM(p),0) AS p FROM vis WHERE h >= ? AND h < ?', a, b) || { v: 0, p: 0 };
    for (let i = 13; i >= 0; i--) { const s = d0 - i * DAY, q = vs(s, s + DAY); r.vd.push([s, q.v | 0, q.p | 0]); }
    const h0 = Math.floor(now / 36e5) * 36e5; for (let i = 47; i >= 0; i--) { const s = h0 - i * 36e5, q = vs(s, s + 36e5); r.vh.push([s, q.v | 0, q.p | 0]); }
    return r; }
  /* 로그인 시작: 10분짜리 확인값(state) */
  newState(s, p, r) { const now = Date.now(); this.sql.exec('DELETE FROM st WHERE exp < ?', now); this.sql.exec('DELETE FROM sess WHERE exp < ?', now); this.sql.exec('INSERT INTO st VALUES(?,?,?,?)', s, p, r, now + 10 * 60e3); return true; }
  takeState(s) { const r = this.one('SELECT p, r, exp FROM st WHERE s = ?', s); if (r) this.sql.exec('DELETE FROM st WHERE s = ?', s); return r && r.exp > Date.now() ? { p: r.p, r: r.r } : null; }
  /* 로그인 끝: 회원이 없으면 만들고 새 열쇠를 줌 */
  async login(pk) {
    const now = Date.now(); let u = this.one('SELECT uid, nick FROM users WHERE pk = ?', pk), isNew = false;
    if (!u) { u = { uid: rnd(12), nick: null }; this.sql.exec('INSERT INTO users(uid, pk, ct, seen) VALUES(?,?,?,?)', u.uid, pk, now, now); isNew = true; }
    const tok = rnd(32); this.sql.exec('INSERT INTO sess VALUES(?,?,?)', await sha(tok), u.uid, now + SESS);
    return { tok, isNew: isNew || !u.nick };
  }
  who(h) { const s = this.one('SELECT uid, exp FROM sess WHERE h = ?', h), now = Date.now(); if (!s || s.exp < now) return null;
    if (s.exp - now < SESS - DAY) this.sql.exec('UPDATE sess SET exp = ? WHERE h = ?', now + SESS, h); return s.uid; }
  me(h) { const uid = this.who(h); if (!uid) return null; this.sql.exec('UPDATE users SET seen = ? WHERE uid = ?', Date.now(), uid); const u = this.one('SELECT nick, av, home, ct FROM users WHERE uid = ?', uid); return u ? { nick: u.nick || '', av: u.av || 0, home: u.home || '', since: u.ct } : null; }
  save(h, d) {
    const uid = this.who(h); if (!uid) return { err: 'login' };
    if (d.nick !== undefined) { const n = cleanName(d.nick); if (!n) return { err: '별명은 한글·영문·숫자 2~8자로 지어 주세요(욕설·동호수·관리자 같은 말은 안 됩니다).' };
      const k = n.toLowerCase(), o = this.one('SELECT uid FROM users WHERE nk = ?', k); if (o && o.uid !== uid) return { err: '이미 쓰는 별명입니다. 다른 별명을 지어 주세요.' };
      this.sql.exec('UPDATE users SET nick = ?, nk = ? WHERE uid = ?', n, k, uid); }
    if (d.av !== undefined) { const a = Math.round(+d.av); if (!(a >= 1 && a <= AVN)) return { err: '캐릭터를 골라 주세요.' }; this.sql.exec('UPDATE users SET av = ? WHERE uid = ?', a, uid); }
    /* 12-19 우리 집 동·호('101-301', 테라스 '104-T101'). 빈 값이면 지움 */
    if (d.home !== undefined) { const v = String(d.home || ''); if (v && !/^1(0[1-9]|1\d|2[0-2])-T?\d{3,4}$/.test(v)) return { err: '동·호수를 다시 골라 주세요.' }; this.sql.exec('UPDATE users SET home = ? WHERE uid = ?', v || null, uid); }
    return { ok: true, ...this.me(h) };
  }
  hdGet(h, home) { const uid = this.who(h); if (!uid) return null; const out = {};
    for (const r of this.sql.exec('SELECT k, v, at FROM hd WHERE uid = ? AND (k = ? OR k = ? OR k = ?)', uid, 'mh:home:' + home, 'mh:measure:' + home, 'mh:veranda:' + home).toArray()) out[r.k] = { v: r.v, at: r.at };
    return out; }
  hdGetK(h, k) { const uid = this.who(h); if (!uid) return null; const r = this.one('SELECT v, at FROM hd WHERE uid = ? AND k = ?', uid, k); return r ? { [k]: { v: r.v, at: r.at } } : {}; }
  hdPut(h, k, v, at) { const uid = this.who(h); if (!uid) return { err: 'login' };
    if (v === null) { this.sql.exec('DELETE FROM hd WHERE uid = ? AND k = ?', uid, k); return { ok: true }; }
    const has = this.one('SELECT 1 AS x FROM hd WHERE uid = ? AND k = ?', uid, k);
    if (!has && this.one('SELECT COUNT(*) AS n FROM hd WHERE uid = ?', uid).n >= 60) return { err: '저장할 수 있는 집이 너무 많아요.' };
    this.sql.exec('INSERT OR REPLACE INTO hd VALUES(?,?,?,?)', uid, k, v, at); return { ok: true }; }
  /* ───── 우리 집 초대하기 ───── */
  invMake(h, home) { const uid = this.who(h); if (!uid) return { err: 'login' }; if (!/^1(0[1-9]|1\d|2[0-2])-T?\d{3,4}$/.test(home)) return { err: 'bad' };
    const now = Date.now(); this.sql.exec('DELETE FROM inv WHERE exp < ?', now); let r = this.one('SELECT code FROM inv WHERE uid = ? AND home = ?', uid, home);
    if (!r) { r = { code: rnd(5) }; this.sql.exec('INSERT INTO inv VALUES(?,?,?,?)', r.code, uid, home, now + 7 * DAY); } else this.sql.exec('UPDATE inv SET exp = ? WHERE code = ?', now + 7 * DAY, r.code);
    return { code: r.code }; }
  invStop(h, home) { const uid = this.who(h); if (!uid) return { err: 'login' }; const r = this.one('SELECT code FROM inv WHERE uid = ? AND home = ?', uid, home); if (r) { this.sql.exec('DELETE FROM inv WHERE code = ?', r.code); this.pres.delete(r.code); } return { ok: true }; }
  invRow(code) { const r = /^[0-9a-f]{10}$/.test(code || '') ? this.one('SELECT uid, home, exp FROM inv WHERE code = ?', code) : null; return r && r.exp > Date.now() ? r : null; }
  invGet(code) { const r = this.invRow(code); if (!r) return null; const u = this.one('SELECT nick, av FROM users WHERE uid = ?', r.uid) || {}, data = {};
    for (const q of this.sql.exec('SELECT k, v FROM hd WHERE uid = ? AND (k = ? OR k = ? OR k = ?)', r.uid, 'mh:home:' + r.home, 'mh:measure:' + r.home, 'mh:veranda:' + r.home).toArray()) data[q.k] = q.v;
    return { nick: u.nick || '이웃', av: u.av || 1, home: r.home, data, book: this.sql.exec('SELECT nick, txt, t FROM book WHERE code = ? ORDER BY t DESC LIMIT 40', code).toArray() }; }
  /* 집 안 위치·채팅(메모리에만, 2초마다 주고받음). 6초 넘게 소식 없으면 나간 것으로 */
  invPing(code, h, d) { const r = this.invRow(code); if (!r) return null; const now = Date.now(), uid = h ? this.who(h) : null, host = !!uid && uid === r.uid;
    let P = this.pres.get(code); if (!P) this.pres.set(code, P = new Map()); for (const [k, v] of P) if (now - v.t > 6000) P.delete(k);
    const id = /^[0-9a-z]{6,16}$/.test(d.id || '') ? d.id : null; if (!id) return { err: 'bad' };
    if (!P.has(id) && P.size >= 12) return { err: 'full' };
    const nick = host ? ((this.one('SELECT nick FROM users WHERE uid = ?', uid) || {}).nick || '집주인') : (cleanName(d.nick) || '손님'), n = v => Math.round((+v || 0) * 100) / 100;
    P.set(id, { id, nick, av: Math.max(1, Math.min(22, Math.round(+d.av) || 1)), x: n(d.x), z: n(d.z), r: n(d.r), host, t: now });
    let C = this.chat.get(code); if (!C) this.chat.set(code, C = []);
    if (d.m) { const c = cleanChat(d.m); if (c.text) { C.push({ n: nick, m: c.text, t: now, id }); if (C.length > 40) C.shift(); } }
    if (host) this.sql.exec('UPDATE inv SET exp = ? WHERE code = ?', now + 7 * DAY, code);
    const since = +d.since || 0; return { ps: [...P.values()].filter(v => v.id !== id), ch: C.filter(c => c.t > since && now - c.t < 36e5), now, host }; }
  invBook(code, nick, txt) { const r = this.invRow(code); if (!r) return { err: 'gone' }; const n = cleanName(nick) || '손님', c = cleanChat(txt); if (!c.text) return { err: '내용을 적어 주세요.' };
    if (this.one('SELECT COUNT(*) AS n FROM book WHERE code = ?', code).n >= 200) this.sql.exec('DELETE FROM book WHERE code = ? AND t = (SELECT MIN(t) FROM book WHERE code = ?)', code, code);
    this.sql.exec('INSERT INTO book VALUES(?,?,?,?)', code, n, c.text, Date.now()); return { ok: true }; }
  logout(h) { this.sql.exec('DELETE FROM sess WHERE h = ?', h); return true; }
  /* 탈퇴: 회원 정보와 모든 기기의 자동 로그인을 지움 */
  del(h) { const uid = this.who(h); if (!uid) return false; this.sql.exec('DELETE FROM sess WHERE uid = ?', uid); this.sql.exec('DELETE FROM hd WHERE uid = ?', uid); for (const q of this.sql.exec('SELECT code FROM inv WHERE uid = ?', uid).toArray()) this.sql.exec('DELETE FROM book WHERE code = ?', q.code); this.sql.exec('DELETE FROM inv WHERE uid = ?', uid); this.sql.exec('DELETE FROM users WHERE uid = ?', uid); return true; }
  count() { return this.one('SELECT COUNT(*) AS n FROM users').n; }
}

/* 로그인 회사별 주소(주소에 회사 키가 없으면 그 단추는 '준비 중') */
export const PROV = {
  google: { name: '구글', auth: 'https://accounts.google.com/o/oauth2/v2/auth', token: 'https://oauth2.googleapis.com/token', id: 'GOOGLE_ID', sec: 'GOOGLE_SECRET', scope: 'openid', extra: { prompt: 'select_account' } },
  kakao: { name: '카카오', auth: 'https://kauth.kakao.com/oauth/authorize', token: 'https://kauth.kakao.com/oauth/token', id: 'KAKAO_ID', sec: 'KAKAO_SECRET', me: 'https://kapi.kakao.com/v2/user/me' },
  naver: { name: '네이버', auth: 'https://nid.naver.com/oauth2.0/authorize', token: 'https://nid.naver.com/oauth2.0/token', id: 'NAVER_ID', sec: 'NAVER_SECRET', me: 'https://openapi.naver.com/v1/nid/me' },
  facebook: { name: '페이스북', auth: 'https://www.facebook.com/v21.0/dialog/oauth', token: 'https://graph.facebook.com/v21.0/oauth/access_token', id: 'FB_ID', sec: 'FB_SECRET', me: 'https://graph.facebook.com/me?fields=id', scope: 'public_profile' },
};
export const ready = (env, p) => !!(PROV[p] && env[PROV[p].id] && (p === 'kakao' || env[PROV[p].sec]));

/* 받은 code로 그 회사의 회원 번호를 알아냄 */
export async function idFrom(env, p, code, state, redirect) {
  const c = PROV[p], cid = env[c.id], sec = env[c.sec] || '', form = b => ({ method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8', Accept: 'application/json' }, body: new URLSearchParams(b) });
  if (p === 'google') { const t = await (await fetch(c.token, form({ code, client_id: cid, client_secret: sec, redirect_uri: redirect, grant_type: 'authorization_code' }))).json(); if (!t.id_token) throw new Error('google token'); const b = t.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); const j = JSON.parse(atob(b + '='.repeat((4 - b.length % 4) % 4))); if (j.aud !== cid) throw new Error('google aud'); return j.sub; }
  let at;
  if (p === 'kakao') { const b = { grant_type: 'authorization_code', client_id: cid, redirect_uri: redirect, code }; if (sec) b.client_secret = sec; at = (await (await fetch(c.token, form(b))).json()).access_token; }
  else if (p === 'naver') at = (await (await fetch(c.token, form({ grant_type: 'authorization_code', client_id: cid, client_secret: sec, code, state }))).json()).access_token;
  else if (p === 'facebook') at = (await (await fetch(c.token + '?' + new URLSearchParams({ client_id: cid, client_secret: sec, redirect_uri: redirect, code }))).json()).access_token;
  if (!at) throw new Error(p + ' token');
  const me = await (await fetch(p === 'facebook' ? c.me + '&access_token=' + encodeURIComponent(at) : c.me, { headers: p === 'facebook' ? {} : { Authorization: 'Bearer ' + at } })).json();
  const id = p === 'naver' ? me.response && me.response.id : me.id; if (!id) throw new Error(p + ' me'); return String(id);
}
