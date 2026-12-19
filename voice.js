/* 12-19 사용자: 가까이 있는 주민끼리 무료 음성 — '음성 켜기'를 누른 사람끼리, 15m 안에 들어오면 브라우저끼리 바로 연결(WebRTC)해 말소리를 주고받고,
   멀어지면 작아지다 22m 밖에서 끊김. 소리는 서버를 거치지 않음(서버는 처음 연결 신호만 기존 배드민턴 신호 길로 전함 — 서버 고칠 것 없음).
   녹음하지 않음. 차단한 주민과는 연결하지 않음. 마이크는 누를 때만 켬. */
const NEAR = 15, FAR = 22, MAXP = 8, HI = 2500, HEARD = 7000;
const ICE = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }]; /* 직접 연결이 막힌 망(휴대폰 데이터 등)은 서버가 주는 Cloudflare 중계(TURN)를 함께 씀 */

export function initVoice(o) {
  /* o: { T, all, hid, my(), send(d), camera, note(t), isTouch, label(t) } */
  const ns = new Map(); let on = false, busy = false, mic = null, ac = null, hiAt = 0, sid = 1, upAt = 0, turn = [];
  const peers = new Map(), heard = new Map(), cool = new Map(), rx = new Map();
  const fwd = new o.T.Vector3();
  /* 12-19 고침(소리 안 남): 아이폰·아이패드 사파리는 원격 말소리를 Web Audio로 돌리면 소리가 안 나는 경우가 있어 → 그냥 오디오 요소로 틀고 크기만 거리로(아이폰은 크기 조절을 무시하므로 늘 같은 크기) */
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const kick = () => { for (const p of peers.values()) if (p.el && p.el.paused) p.el.play().catch(() => { }); if (ac) ac.resume().catch(() => { }); };
  addEventListener('pointerdown', kick, true); /* 소리 재생이 막혔으면 다음에 화면을 누를 때 다시 틂 */
  const now = () => performance.now();
  const tell = (id, g) => o.send({ t: 'g', to: id, g });
  const live = () => [...peers.values()].filter(p => p.live).length;
  const label = () => o.label(on ? '음성 끄기' + (live() ? ' · ' + live() + '명' + (meIn ? ' 🎤' : '') + (youIn ? ' 🔊' : '') : '') : '음성 켜기');

  async function start() {
    if (on || busy) return; busy = true; o.label('마이크 여는 중');
    try {
      if (!ac) ac = o.ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => { }); /* 아이폰: 버튼을 누른 그 순간 만든 소리 장치(o.ac)를 써야 소리가 남 */
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      on = true; hiAt = 0; o.send({ t: 'tv' });
      o.note('음성을 켰습니다. 15m 안에서 음성을 켠 주민과 말할 수 있습니다. 녹음하지 않습니다.');
    } catch (e) { mic = null; o.note('마이크를 쓸 수 없습니다. 브라우저 주소창 옆에서 마이크를 허용해 주세요.'); }
    busy = false; label();
  }
  function stop() {
    if (!on) { label(); return; } on = false;
    for (const id of [...peers.keys()]) { tell(id, { k: 'vb' }); close(id); }
    if (mic) mic.getTracks().forEach(t => t.stop()); mic = null; gated = false; heard.clear(); rx.clear(); label();
  }
  function close(id) {
    const p = peers.get(id); if (!p) return; peers.delete(id);
    try { p.pc.close(); } catch (e) { }
    try { if (p.src) p.src.disconnect(); if (p.pan) p.pan.disconnect(); } catch (e) { }
    if (p.el) { p.el.srcObject = null; p.el.remove(); }
    cool.set(id, now() + 6000); label();
  }
  function mk(id) {
    const pc = new RTCPeerConnection({ iceServers: [...ICE, ...turn] }), p = { pc, live: false, at: now(), sent: false, q: [] }; peers.set(id, p);
    /* 12-19 고침(음성이 안 됨): 바깥 주소(srflx)가 연결 정보를 보낸 뒤에 늦게 나오면 집 안 주소만 전해져 서로 다른 망(휴대폰 LTE·다른 와이파이)끼리 연결이 안 되던 것 → 늦게 나온 주소도 따로 보냄 */
    pc.onicecandidate = e => { if (e.candidate && e.candidate.candidate && p.sent && peers.get(id) === p) tell(id, { k: 'vi', c: e.candidate.candidate, m: e.candidate.sdpMid, l: e.candidate.sdpMLineIndex }); };
    if (mic) mic.getTracks().forEach(t => pc.addTrack(t, mic));
    pc.ontrack = e => play(id, e.streams[0] || new MediaStream([e.track]));
    pc.onconnectionstatechange = () => { const s = pc.connectionState; if (peers.get(id) !== p) return; if (s === 'connected') { p.live = true; label(); } else if (s === 'failed' || s === 'closed') { if (s === 'failed') { const q = o.all.get(id); o.note((q && q.n ? q.n + ' 님과' : '가까운 주민과') + ' 음성 연결이 안 됩니다. 휴대폰 데이터(LTE·5G)나 회사 망에서는 막힐 수 있습니다. 와이파이로 바꿔 보세요.'); } close(id); } };
    return p;
  }
  function play(id, st) {
    const p = peers.get(id); if (!p || p.src) return;
    /* 12-19 고침(마이크는 들어가는데 소리가 안 남): Web Audio(방향 소리)를 거치면 기기·브라우저에 따라 소리가 안 나는 경우가 있어 → 모든 기기에서 오디오 요소로 바로 틀고 크기만 거리로 */
    const el = document.createElement('audio'); el.autoplay = true; el.setAttribute('playsinline', ''); el.muted = false; el.volume = 1; el.srcObject = st; el.style.display = 'none'; document.body.append(el); p.el = el; p.src = 1;
    el.play().catch(() => o.note('소리를 틀려면 화면을 한 번 눌러 주세요.'));
    const q = o.all.get(id); o.note((q && q.n ? q.n + ' 님과' : '가까운 주민과') + ' 음성이 연결되었습니다.');
  }
  /* 버튼에 🎤(내 마이크 소리가 나감)·🔊(상대 말소리가 들어옴) — 어디서 소리가 끊기는지 보이게. 연결됐는데 5초 넘게 아무 소리도 안 들어오면 안내 */
  let stAt = 0, meIn = false, youIn = false;
  /* 12-19 하울링 막기(한 사람씩 말하기): 같은 방에 기기 두 대가 있으면 한쪽 스피커 소리가 다른 쪽 마이크로 들어가 계속 돌며 '삐-' 소리가 남.
     상대 말소리가 들어오는 동안(내가 먼저 말하고 있지 않을 때) 내 마이크를 잠깐 끄고, 상대가 멈추고 0.5초 뒤 다시 켬 → 소리가 돌아오는 고리가 끊김 */
  let gAt = 0, gBusy = false, talkT = -1e9, listenT = -1e9, gated = false;
  function setGate(g) { if (g === gated) return; gated = g; const tr = mic && mic.getAudioTracks()[0]; if (tr) tr.enabled = !g; }
  async function gate() {
    if (gBusy) return; gBusy = true; let mi = 0, yi = 0;
    try { for (const p of peers.values()) { if (!p.live) continue; const S = await p.pc.getStats(); S.forEach(r => {
      if (r.type === 'media-source' && r.kind === 'audio') mi = Math.max(mi, r.audioLevel || 0);
      if (r.type === 'inbound-rtp' && r.kind === 'audio') yi = Math.max(yi, r.audioLevel || 0); }); } } catch (e) { }
    gBusy = false; const t = now();
    if (yi > .025 && t - talkT > 350) listenT = t;
    if (!gated && mi > .03 && t - listenT > 500) talkT = t;
    setGate(t - listenT < 550);
  }
  async function meter() {
    let mi = false, yi = false;
    for (const [id, p] of peers) { if (!p.live) continue; try { const S = await p.pc.getStats(); S.forEach(r => {
      if (r.type === 'media-source' && r.kind === 'audio' && (r.audioLevel || 0) > .02) mi = true;
      if (r.type === 'inbound-rtp' && r.kind === 'audio') { if ((r.audioLevel || 0) > .01) yi = true; const b = r.bytesReceived || 0; if (b > (p.rb || 0)) { p.rb = b; p.rbAt = now(); } }
      if (r.type === 'outbound-rtp' && r.kind === 'audio' && (r.bytesSent || 0) === 0 && now() - p.at > 8000 && !p.warnOut) { p.warnOut = 1; o.note('내 마이크 소리가 나가지 않습니다. 브라우저에서 마이크를 허용했는지 확인해 주세요.'); } }); } catch (e) { }
      if (now() - (p.rbAt || p.at) > 8000 && !p.warnIn) { p.warnIn = 1; const q = o.all.get(id); o.note((q && q.n ? q.n + ' 님의' : '상대') + ' 말소리가 들어오지 않습니다. 상대가 마이크를 허용했는지 확인해 주세요.'); } }
    if (!mi && mic) { const tr = mic.getAudioTracks()[0]; if (tr && tr.muted) mi = false; }
    if (mi !== meIn || yi !== youIn) { meIn = mi; youIn = yi; label(); }
  }
  const flush = p => { for (const c of p.q.splice(0)) p.pc.addIceCandidate(c).catch(() => { }); };
  const gather = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 1500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
  function sendSdp(id, k, sdp) { /* 서버는 한 신호에 900자까지 — 연결 정보를 560자씩 나눠 보냄 */
    const s = sid++, L = []; for (let i = 0; i < sdp.length; i += 560) L.push(sdp.slice(i, i + 560));
    L.forEach((d, i) => tell(id, { k, s, i, n: L.length, d }));
  }
  async function call(id) {
    const p = mk(id);
    try { await p.pc.setLocalDescription(await p.pc.createOffer()); await gather(p.pc); if (peers.get(id) === p) { sendSdp(id, 'vo', p.pc.localDescription.sdp); p.sent = true; } }
    catch (e) { console.warn('voice call', e); close(id); }
  }
  async function answer(id, sdp) {
    if (peers.has(id)) close(id);
    const p = mk(id);
    try { await p.pc.setRemoteDescription({ type: 'offer', sdp }); flush(p); await p.pc.setLocalDescription(await p.pc.createAnswer()); await gather(p.pc); if (peers.get(id) === p) { sendSdp(id, 'va', p.pc.localDescription.sdp); p.sent = true; } }
    catch (e) { console.warn('voice answer', e); close(id); }
  }
  function got(d) {
    const id = d.id, g = d.g; if (!g || o.hid.has(id)) return;
    if (g.k === 'vh') { heard.set(id, now()); return; }
    if (g.k === 'vb') { heard.delete(id); close(id); return; }
    if (g.k === 'vi') { const p = peers.get(id); if (!p || typeof g.c !== 'string' || g.c.length > 600) return; const c = { candidate: g.c, sdpMid: typeof g.m === 'string' ? g.m : null, sdpMLineIndex: Number.isInteger(g.l) ? g.l : null }; if (p.pc.remoteDescription) p.pc.addIceCandidate(c).catch(() => { }); else p.q.push(c); return; }
    if ((g.k !== 'vo' && g.k !== 'va') || !Number.isInteger(g.i) || !Number.isInteger(g.n) || g.n < 1 || g.n > 12 || typeof g.d !== 'string') return;
    let r = rx.get(id); if (!r || r.s !== g.s || r.k !== g.k) rx.set(id, r = { s: g.s, k: g.k, n: g.n, parts: [] });
    r.parts[g.i] = g.d; if (r.parts.filter(x => x !== undefined).length < r.n) return; rx.delete(id); const sdp = r.parts.join('');
    if (!on) { tell(id, { k: 'vb' }); return; }
    if (g.k === 'vo') { const q = o.all.get(id); if (!q || q.d > FAR) { tell(id, { k: 'vb' }); return; } heard.set(id, now());
      const mine = peers.get(id), me = o.my(); if (mine && mine.pc.signalingState === 'have-local-offer' && me && me.id < id && now() - mine.at < 3000) return; /* 둘이 동시에 걸면 번호가 작은 쪽 것만 살림 */
      answer(id, sdp); }
    else { const p = peers.get(id); if (p && p.pc.signalingState === 'have-local-offer') p.pc.setRemoteDescription({ type: 'answer', sdp }).then(() => flush(p)).catch(e => { console.warn('voice', e); close(id); }); }
  }
  function tick() {
    if (!on) return; const me = o.my(); if (!me) { stop(); return; } const t = now();
    const near = [...o.all.values()].filter(q => !o.hid.has(q.id) && q.d < FAR + 5).sort((a, b) => a.d - b.d).slice(0, MAXP);
    if (t - hiAt > HI) { hiAt = t; for (const q of near) tell(q.id, { k: 'vh' }); }
    /* 12-19 고침(휴대폰이 연결 안 됨): 원래 번호가 작은 쪽만 연결을 걸었는데, 그쪽이 오래된 화면이거나 걸기에 실패하면 영영 연결이 안 됐음
       → 가까이서 서로 음성을 켠 채 6초가 지나도 연결이 없으면 번호가 큰 쪽도 직접 검 */
    for (const q of near) { if (peers.has(q.id) || !(q.d < NEAR) || !(t - (heard.get(q.id) || -1e9) < HEARD)) { if (!peers.has(q.id)) ns.delete(q.id); continue; } if (!ns.has(q.id)) ns.set(q.id, t); if ((cool.get(q.id) || 0) > t) continue;
      if ((me.id < q.id || t - ns.get(q.id) > 6000) && peers.size < MAXP) { if (me.id > q.id) ns.set(q.id, t); call(q.id); } }
    for (const [id, p] of [...peers]) { const q = o.all.get(id); if (!q || o.hid.has(id) || q.d > FAR || !(t - (heard.get(id) || -1e9) < HEARD + 3000)) { if (q) tell(id, { k: 'vb' }); close(id); continue; } if (!p.live && t - p.at > 20000) { close(id); continue; }
      if (p.el) p.el.volume = Math.max(.12, Math.min(.8, .8 * (1 - (q.d - 3) / (FAR - 3)))); /* 최대 80% — 하울링 줄임 */
      if (p.pan) { const y = (q.y || 0) + 1.5; if (p.pan.positionX) { p.pan.positionX.value = q.x; p.pan.positionY.value = y; p.pan.positionZ.value = q.z; } else p.pan.setPosition(q.x, y, q.z); } }
    if (t - stAt > 600) { stAt = t; meter(); }
    if (live()) { if (t - gAt > 90) { gAt = t; gate(); } } else setGate(false);
    if (ac && t - upAt > 50) { upAt = t; const c = o.camera, L = ac.listener; c.getWorldDirection(fwd); const cp = c.getWorldPosition ? c.getWorldPosition(new o.T.Vector3()) : c.position;
      if (L.positionX) { L.positionX.value = cp.x; L.positionY.value = cp.y; L.positionZ.value = cp.z; L.forwardX.value = fwd.x; L.forwardY.value = fwd.y; L.forwardZ.value = fwd.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
      else { L.setPosition(cp.x, cp.y, cp.z); L.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0); } }
  }
  label();
  return { turn(s) { if (Array.isArray(s)) turn = s.filter(x => x && x.urls && x.username); }, toggle() { if (on) stop(); else start(); }, stop, got, tick, out(id) { heard.delete(id); close(id); }, get on() { return on; }, get n() { return live(); } };
}
