/* 12-19 사용자: 주민 카페 테이블 화상 채팅 — 의자에 앉으면 카메라를 켜고, 같은 테이블에 앉은 주민(최대 4명)끼리 캐릭터 머리 위 동그라미 화면에 얼굴이 나옴.
   브라우저끼리 바로 연결(영상만, 말소리는 '음성 켜기'가 맡음 — 앉으면 음성도 켬). 바로 연결이 7초 안에 안 되거나 영상이 5초 넘게 안 오면(기기끼리 막힌 와이파이 등)
   작은 사진(112px, 초당 5장)을 채팅 서버로 주고받음. 녹화·저장하지 않음. 일어나면 카메라를 끔 */
const ICE = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
export function initVideo(o) {
  /* o: { T, all, hid, my(), send(d), camera, note(t), isTouch, seat(), me(), turn(), want() 화상 켜기 버튼 상태, voiceOn() } */
  const peers = new Map(), heard = new Map(), first = new Map(), rx = new Map(), cool = new Map(), dots = new Map();
  let on = false, busy = false, cam = null, tbl = -1, hiAt = 0, sid = 1, frAt = 0, cv = null, cx = null, selfV = null;
  const now = () => performance.now(), tell = (id, g) => o.send({ t: 'g', to: id, g });
  const SZ = o.isTouch ? 66 : 92;
  if (!document.getElementById('vdCss')) { const st = document.createElement('style'); st.id = 'vdCss'; st.textContent = `.vdC{position:fixed;left:0;top:0;width:${SZ}px;height:${SZ}px;margin:-${SZ / 2}px 0 0 -${SZ / 2}px;border-radius:50%;overflow:hidden;border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.45);background:#3b4148;z-index:38;pointer-events:none;display:none}.vdC video,.vdC img{width:100%;height:100%;object-fit:cover;display:block}.vdC.me video{transform:scaleX(-1)}.vdC b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:600 ${o.isTouch ? 12 : 13}px system-ui,sans-serif;text-align:center;padding:6px;line-height:1.25}.vdC b[hidden]{display:none}`; document.head.append(st); }
  function dot(id) { let d = dots.get(id); if (d) return d; const w = document.createElement('div'); w.className = 'vdC' + (id === 'me' ? ' me' : ''); const b = document.createElement('b'); w.append(b); document.body.append(w); d = { w, b, v: null, img: null }; dots.set(id, d); return d; }
  function show(d, what, src) { if (what === 'v') { if (d.img) { d.img.remove(); d.img = null; } if (!d.v) { const v = document.createElement('video'); v.muted = true; v.autoplay = true; v.playsInline = true; v.setAttribute('playsinline', ''); d.w.prepend(v); d.v = v; } if (d.v.srcObject !== src) { d.v.srcObject = src; d.v.play().catch(() => { }); } d.b.hidden = true; }
    else if (what === 'i') { if (d.v) { d.v.srcObject = null; d.v.remove(); d.v = null; } if (!d.img) { d.img = document.createElement('img'); d.w.prepend(d.img); } d.img.src = src; d.b.hidden = true; } }
  function undot(id) { const d = dots.get(id); if (!d) return; if (d.v) d.v.srcObject = null; d.w.remove(); dots.delete(id); }
  const seatOf = q => window.__cafe && window.__cafe.seatAt(q.x, q.y, q.z);
  const mates = () => { if (tbl < 0) return []; const L = []; for (const q of o.all.values()) { if (o.hid.has(q.id)) continue; const s = seatOf(q); if (s && s.cafe.t === tbl) L.push(q); } return L.slice(0, 3); };

  async function start(t) {
    if (on || busy) return; busy = true; tbl = t; on = true; hiAt = 0; o.send({ t: 'tv' });
    try { cam = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 240 }, height: { ideal: 240 }, frameRate: { ideal: 15, max: 20 }, facingMode: 'user' }, audio: false }); }
    catch (e) { cam = null; o.note('카메라를 쓸 수 없어 다른 주민 화면만 봅니다. 주소창 옆에서 카메라를 허용해 주세요.'); }
    busy = false; if (!on) { if (cam) cam.getTracks().forEach(x => x.stop()); cam = null; return; }
    const d = dot('me'); if (cam) { show(d, 'v', cam); selfV = d.v; } else { d.b.textContent = '카메라 꺼짐'; d.b.hidden = false; }
    if (cam) o.note('화상 채팅: 같은 테이블에 앉은 주민끼리 얼굴이 보입니다. 일어나면 카메라가 꺼집니다.'); if (o.voiceOn) o.voiceOn();
  }
  function stop() {
    if (!on) return; on = false; for (const id of [...peers.keys()]) { tell(id, { k: 'xb' }); close(id); } if (cam) cam.getTracks().forEach(x => x.stop()); cam = null; selfV = null; tbl = -1; heard.clear(); first.clear(); rx.clear();
    for (const id of [...dots.keys()]) undot(id);
  }
  function close(id) { const p = peers.get(id); if (!p) return; peers.delete(id); try { p.pc && p.pc.close(); } catch (e) { } cool.set(id, now() + 5000); const d = dots.get(id); if (d && d.v) { d.v.srcObject = null; d.v.remove(); d.v = null; d.b.hidden = false; } }
  function mk(id) {
    const pc = new RTCPeerConnection({ iceServers: [...ICE, ...(o.turn ? o.turn() : [])] }), p = { pc, live: false, at: now(), sent: false, q: [], fr: false }; peers.set(id, p);
    pc.onicecandidate = e => { if (e.candidate && e.candidate.candidate && p.sent && peers.get(id) === p) tell(id, { k: 'xi', c: e.candidate.candidate, m: e.candidate.sdpMid, l: e.candidate.sdpMLineIndex }); };
    if (cam) cam.getVideoTracks().forEach(t => pc.addTrack(t, cam)); else pc.addTransceiver('video', { direction: 'recvonly' });
    pc.ontrack = e => { if (peers.get(id) !== p || p.fr) return; p.st = e.streams[0] || new MediaStream([e.track]); show(dot(id), 'v', p.st); };
    pc.onconnectionstatechange = () => { if (peers.get(id) !== p) return; const s = pc.connectionState; if (s === 'connected') { p.live = true; p.liveAt = now(); } else if (s === 'failed') frames(id, true); else if (s === 'closed') close(id); };
    return p;
  }
  /* 바로 연결이 안 되면 작은 사진으로 */
  function frames(id, why) { let p = peers.get(id); if (p && p.fr) return; if (p) { try { p.pc.close(); } catch (e) { } } p = { fr: true, at: now(), live: true }; peers.set(id, p); const d = dot(id); if (d.v) { d.v.srcObject = null; d.v.remove(); d.v = null; } if (why) tell(id, { k: 'xr' }); }
  const flush = p => { for (const c of p.q.splice(0)) p.pc.addIceCandidate(c).catch(() => { }); };
  const gather = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 1500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
  function sendSdp(id, k, sdp) { const s = sid++, L = []; for (let i = 0; i < sdp.length; i += 560) L.push(sdp.slice(i, i + 560)); L.forEach((d, i) => tell(id, { k, s, i, n: L.length, d })); }
  async function call(id) { const p = mk(id); try { await p.pc.setLocalDescription(await p.pc.createOffer()); await gather(p.pc); if (peers.get(id) === p) { sendSdp(id, 'xo', p.pc.localDescription.sdp); p.sent = true; } } catch (e) { console.warn('video call', e); close(id); } }
  async function answer(id, sdp) { if (peers.has(id)) close(id); const p = mk(id); try { await p.pc.setRemoteDescription({ type: 'offer', sdp }); flush(p); await p.pc.setLocalDescription(await p.pc.createAnswer()); await gather(p.pc); if (peers.get(id) === p) { sendSdp(id, 'xa', p.pc.localDescription.sdp); p.sent = true; } } catch (e) { console.warn('video answer', e); close(id); } }
  const isMate = id => mates().some(q => q.id === id);
  function got(d) {
    const id = d.id, g = d.g; if (!g || o.hid.has(id)) return;
    if (g.k === 'xh') { heard.set(id, now()); return; }
    if (g.k === 'xb') { heard.delete(id); close(id); return; }
    if (g.k === 'xr') { if (on && isMate(id)) frames(id, false); return; }
    if (g.k === 'xi') { const p = peers.get(id); if (!p || !p.pc || typeof g.c !== 'string' || g.c.length > 600) return; const c = { candidate: g.c, sdpMid: typeof g.m === 'string' ? g.m : null, sdpMLineIndex: Number.isInteger(g.l) ? g.l : null }; if (p.pc.remoteDescription) p.pc.addIceCandidate(c).catch(() => { }); else p.q.push(c); return; }
    if ((g.k !== 'xo' && g.k !== 'xa') || !Number.isInteger(g.i) || !Number.isInteger(g.n) || g.n < 1 || g.n > 12 || typeof g.d !== 'string') return;
    let r = rx.get(id); if (!r || r.s !== g.s || r.k !== g.k) rx.set(id, r = { s: g.s, k: g.k, n: g.n, parts: [] });
    r.parts[g.i] = g.d; if (r.parts.filter(x => x !== undefined).length < r.n) return; rx.delete(id); const sdp = r.parts.join('');
    if (!on || !isMate(id)) { tell(id, { k: 'xb' }); return; }
    if (g.k === 'xo') { heard.set(id, now()); const mine = peers.get(id), me = o.my(); if (mine && mine.fr) return; if (mine && mine.pc && mine.pc.signalingState === 'have-local-offer' && me && me.id < id && now() - mine.at < 3000) return; answer(id, sdp); }
    else { const p = peers.get(id); if (p && p.pc && p.pc.signalingState === 'have-local-offer') p.pc.setRemoteDescription({ type: 'answer', sdp }).then(() => flush(p)).catch(e => { console.warn('video', e); close(id); }); }
  }
  function vf(d) { if (!on || o.hid.has(d.id) || typeof d.d !== 'string' || !isMate(d.id)) return; let p = peers.get(d.id); if (!p || !p.fr) { frames(d.id, false); p = peers.get(d.id); } p.rbAt = now(); show(dot(d.id), 'i', 'data:image/jpeg;base64,' + d.d); }
  let stAt = 0; async function meter() { for (const [id, p] of peers) { if (p.fr || !p.live) continue; try { const S = await p.pc.getStats(); S.forEach(r => { if (r.type === 'inbound-rtp' && r.kind === 'video') { const b = r.bytesReceived || 0; if (b > (p.rb || 0)) { p.rb = b; p.rbAt = now(); } } }); } catch (e) { } if (peers.get(id) === p && now() - (p.rbAt || p.liveAt || p.at) > 5000) frames(id, true); } }
  function sendFrame(to) { if (!selfV || selfV.readyState < 2) return; if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = 112; cx = cv.getContext('2d'); } const vw = selfV.videoWidth, vh = selfV.videoHeight, s = Math.min(vw, vh); if (!s) return; cx.drawImage(selfV, (vw - s) / 2, (vh - s) / 2, s, s, 0, 0, 112, 112); const u = cv.toDataURL('image/jpeg', .55), b = u.slice(u.indexOf(',') + 1); if (b.length < 7800) o.send({ t: 'vf', to, d: b }); }
  const v3 = new o.T.Vector3();
  let nDock = 0; /* 화면 밖(옆자리·1인칭의 나)은 오른쪽 아래에 나란히 */
  function place(d, x, y, z, me) { const cp = o.camera.position, far = Math.hypot(x - cp.x, y - cp.y, z - cp.z); v3.set(x, y, z).project(o.camera); if (v3.z > 1 || v3.z < -1 || Math.abs(v3.x) > .92 || Math.abs(v3.y) > .9 || (me && far < 1.3)) { const k = nDock++; d.w.style.display = 'block'; d.w.style.transform = `translate(${(innerWidth - SZ / 2 - 14 - k * (SZ + 10)) | 0}px,${(innerHeight - SZ / 2 - (o.isTouch ? 150 : 96)) | 0}px)`; return; } d.w.style.display = 'block'; d.w.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth) | 0}px,${((1 - v3.y) / 2 * innerHeight) | 0}px)`; }
  function tick() {
    const s = o.seat ? o.seat() : null, want = o.want ? o.want() : true; if (s && want && (!on || s.cafe.t !== tbl)) { if (on) stop(); start(s.cafe.t); } else if ((!s || !want) && on) stop(); if (!on || busy) return;
    const t = now(), me = o.my(), M = mates(); if (!me) return;
    if (t - hiAt > 2000) { hiAt = t; for (const q of M) tell(q.id, { k: 'xh' }); }
    for (const q of M) { if (peers.has(q.id) || !(t - (heard.get(q.id) || -1e9) < 6000)) { if (!peers.has(q.id)) first.delete(q.id); continue; } if (!first.has(q.id)) first.set(q.id, t); if ((cool.get(q.id) || 0) > t) continue; if (me.id < q.id || t - first.get(q.id) > 6000) { if (me.id > q.id) first.set(q.id, t); call(q.id); } }
    for (const [id, p] of [...peers]) { if (!M.some(q => q.id === id) || !(t - (heard.get(id) || -1e9) < 9000)) { tell(id, { k: 'xb' }); close(id); continue; } if (!p.fr && !p.live && t - p.at > 7000) frames(id, true); }
    if (t - stAt > 700) { stAt = t; meter(); }
    const fr = [...peers].filter(([, p]) => p.fr).map(([id]) => id); if (fr.length && cam && t - frAt > 200) { frAt = t; sendFrame(fr); }
    for (const id of [...dots.keys()]) if (id !== 'me' && !M.some(q => q.id === id)) undot(id);
    nDock = 0; if (dots.has('me') && s) place(dots.get('me'), s.x, s.y + 1.2, s.z, true);
    for (const q of M) { const d = dot(q.id); if (!d.v && !d.img) { d.b.textContent = q.n || '주민'; d.b.hidden = false; } place(d, q.x, (q.y || 0) + 1.05, q.z); }
  }
  return { tick, got, vf, stop, get on() { return on; } };
}
