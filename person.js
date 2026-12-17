/* 단지 걷기의 내 캐릭터 — danji/people/01~21.bin(직접 만든 사람 21명·관절 18개) 가운데 하나를 읽어 서기·걷기·달리기 동작과 바닥 그림자를 만듦.
   바라보는 앞쪽은 +z. 발이 바닥에 닿도록 매 프레임 골반 높이를 맞춤. */
const D2R = Math.PI / 180;
const PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 3, 9, 10, 1, 12, 13, 1, 15, 16];
/* 한 걸음 주기(0 = 이 발 뒤꿈치가 닿는 순간)를 10칸으로 나눈 관절 각도(도) */
const WALK = { hip: [28, 24, 16, 7, -2, -10, -6, 11, 25, 30], knee: [4, 15, 16, 9, 6, 11, 36, 60, 44, 14], foot: [2, -5, 3, 7, 9, 2, -16, -5, 2, 3] };
const RUN = { hip: [36, 31, 18, 4, -10, -16, 0, 24, 43, 45], knee: [20, 38, 40, 27, 22, 44, 84, 104, 78, 36], foot: [4, 14, 20, 10, -14, -20, -6, 0, 4, 5] };
const cyc = (a, t) => { t = (t - Math.floor(t)) * 10; const i = Math.floor(t), f = t - i, g = k => a[(i + k + 10) % 10], p0 = g(-1), p1 = g(0), p2 = g(1), p3 = g(2); return p1 + .5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); };
const mix = (a, b, t) => a + (b - a) * t;

/* 같은 캐릭터가 여럿이어도 모양은 한 번만 내려받아 나눠 씀 */
const GEO = new Map();
async function loadGeo(T, url) {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x31535250) throw new Error('person.bin');
  const nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), nj = dv.getUint32(12, true); let at = 16;
  const J = new Float32Array(buf, at, nj * 3); at += nj * 12;
  const take = (C, n) => { const a = new C(buf, at, n); at += n * C.BYTES_PER_ELEMENT; return a; };
  const q = take(Int16Array, nv * 3), pos = new Float32Array(nv * 3); if (nv % 2) at += 2; for (let i = 0; i < q.length; i++) pos[i] = q[i] / 16000;
  const geo = new T.BufferGeometry(), nor = take(Int8Array, nv * 4), colr = take(Uint8Array, nv * 4), si = take(Uint8Array, nv * 4), sw = take(Uint8Array, nv * 4), ix = take(Uint16Array, ni);
  const n3 = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) n3[i * 3 + k] = nor[i * 4 + k] / 127;
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(n3, 3)); geo.setAttribute('color', new T.BufferAttribute(colr, 4, true));
  geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); geo.setIndex(new T.BufferAttribute(ix, 1));
  geo.userData.live = true; geo.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 1.4); geo.boundingBox = new T.Box3(new T.Vector3(-.7, 0, -.7), new T.Vector3(.7, 1.9, .7));
  return { geo, J, nj }; }

export async function makePerson(T, url, o = {}) {
  let job = GEO.get(url); if (!job) { job = loadGeo(T, url); GEO.set(url, job); job.catch(() => GEO.delete(url)); } const { geo, J, nj } = await job;

  const group = new T.Group(), bones = []; for (let i = 0; i < nj; i++) { const b = new T.Bone(), p = PAR[i]; b.position.set(J[i * 3] - (p < 0 ? 0 : J[p * 3]), J[i * 3 + 1] - (p < 0 ? 0 : J[p * 3 + 1]), J[i * 3 + 2] - (p < 0 ? 0 : J[p * 3 + 2])); bones.push(b); if (p < 0) group.add(b); else bones[p].add(b); }
  group.updateMatrixWorld(true);
  const mat = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .6 });
  mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = pow(vColor.rgb, vec3(2.2));'); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vColor.a;'); };
  mat.customProgramCacheKey = () => 'person1';
  const sk = new T.Skeleton(bones), mesh = new T.SkinnedMesh(geo, mat); mesh.bind(sk, new T.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.noWall = true; mesh.userData.live = true; group.add(mesh);

  /* 21번 = 강아지 산책: 강아지(dog.js)를 오른손 목줄로 데리고 다님. 강아지를 못 받아도 사람은 그대로 걸음 */
  let pet = null; if (/\/21\.bin/.test(url)) try { const DG = 'danji/people/dog.bin?v=2', V = new URL(import.meta.url).search; let dj = GEO.get(DG); if (!dj) { dj = loadGeo(T, DG); GEO.set(DG, dj); dj.catch(() => GEO.delete(DG)); } const [dg, dm] = await Promise.all([dj, import('./dog.js' + V)]); pet = dm.makeDog(T, dg, { mat, owner: group, hand: bones[11], ground: o.ground }); } catch (e) { console.warn('dog', e); }

  const [root, hips, spine, chest, neck, head, aL, fL, hL, aR, fR, hR, tL, sL, oL, tR, sR, oR] = bones, hy0 = hips.position.y, K = hy0 / .93;
  /* 12-15 사용자: 22번 = 유모차 밀기 — 유모차(stroller.js)를 두 손으로 밀고 다님 */
  if (/\/22\.bin/.test(url)) try { const sm = await import('./stroller.js' + new URL(import.meta.url).search); pet = sm.makeStroller(T, { K }); group.add(pet.group); } catch (e) { console.warn('stroller', e); } /* K = 몸 크기(어린이 등) */
  const X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), q4 = new T.Quaternion(), v = new T.Vector3();
  const arm = (b, swing, low, side) => { b.quaternion.copy(q1.setFromAxisAngle(X, -swing * D2R)).multiply(q2.setFromAxisAngle(Z, -side * low * D2R)); };
  const SOLE = [[0, -.095, -.076], [0, -.095, .115], [0, -.085, .19]].map(a => a.map(c => c * K));
  let ph = 0, mv = 0, rn = 0, t = 0, look = 0, lookT = 0, lookAt = 3, ar = 0;

  /* speed = 실제로 움직인 빠르기(m/s), turn = 몸이 도는 빠르기 */
  /* air = 공중에 떠 있음(1), land = 막 내려앉아 무릎을 굽힌 정도(0~1) */
  /* 12-15 사용자: 자전거 타기 — api.ride = { s: 자전거 크기, c: 페달 각(라디안) }이면 안장에 앉아 두 발로 페달을 밟는 자세(다리는 엉덩이·무릎 두 관절로 페달까지 맞춤) */
  const hz0 = hips.position.z, LT = sL.position.length(), LS = oL.position.length(), aT0 = Math.atan2(sL.position.z, -sL.position.y), aS0 = Math.atan2(oL.position.z, -oL.position.y);
  function rideP(dt, speed, R, turn) {
    const s = R.s || 1, c = R.c || 0, hy = .965 * s + .085 * K - tL.position.y - root.position.y, hz = -.235 * s - tL.position.z - root.position.z; t += dt; mv = rn = 0; ar = 0;
    hips.rotation.set(0, 0, 0); hips.position.set(0, hy, hz); const Hy = hy + tL.position.y + root.position.y, Hz = hz + tL.position.z + root.position.z;
    for (const [h, sk, f, sd] of [[tL, sL, oL, 1], [tR, sR, oR, -1]]) { const py = .3 * s - sd * .17 * s * Math.cos(c), pz = -.06 * s - sd * .17 * s * Math.sin(c), dy = py + .085 * K - Hy, dz = pz - .02 * K - Hz;
      const d = Math.max(.25, Math.min((LT + LS) * .995, Math.hypot(dy, dz))), be = Math.PI - Math.acos(Math.max(-1, Math.min(1, (LT * LT + LS * LS - d * d) / (2 * LT * LS)))), al = Math.acos(Math.max(-1, Math.min(1, (LT * LT + d * d - LS * LS) / (2 * LT * d)))), th = Math.atan2(dz, -dy) + al;
      h.rotation.set(-(th - aT0), 0, sd * .04); sk.rotation.set(be + aS0 - aT0, 0, 0); f.rotation.set(th - be + .12, 0, 0); }
    const lean = .3 + Math.min(.12, speed * .008); spine.rotation.set(lean * .62, 0, 0); chest.rotation.set(lean * .38, 0, 0); look += (Math.max(-.4, Math.min(.4, turn * .1)) - look) * Math.min(1, dt * 3); neck.rotation.set(-lean * .55, look * .4, 0); head.rotation.set(-lean * .35, look * .5, 0);
    for (const [b, f, sd] of [[aL, fL, 1], [aR, fR, -1]]) { arm(b, 52, 9, sd); f.rotation.set(-26 * D2R, 0, -sd * .05); } hL.rotation.set(.2, 0, -.1); hR.rotation.set(.2, 0, .1);
    group.updateMatrixWorld(true); if (pet) pet.update(dt, speed, 0, true); }
  /* 12-15 사용자: 놀이기구 — api.pose = { th: 허벅지 앞으로 든 각(도), kn: 무릎 굽힘(도), foot: [y, z] 발을 둘 자리(있으면 두 관절로 맞춤), arm: up·down·bar·hold, lean: 몸 앞으로 숙임(라디안) }.
     그룹 원점 = 엉덩이가 닿는 자리(좌석 윗면), 앞 = +z */
  function poseP(dt, Q) { t += dt; mv = rn = ar = 0; const hy = .09 * K - tL.position.y - root.position.y, hz = (Q.hz ?? -.04) - tL.position.z - root.position.z; hips.rotation.set(0, 0, 0); hips.position.set(0, hy, hz); const Hy = hy + tL.position.y + root.position.y, Hz = hz + tL.position.z + root.position.z;
    for (const [h, sk, f, sd] of [[tL, sL, oL, 1], [tR, sR, oR, -1]]) { let th, be; if (Q.foot) { const dy = Q.foot[0] + .085 * K - Hy, dz = Q.foot[1] - .02 * K - Hz, d = Math.max(.25, Math.min((LT + LS) * .995, Math.hypot(dy, dz))); be = Math.PI - Math.acos(Math.max(-1, Math.min(1, (LT * LT + LS * LS - d * d) / (2 * LT * LS)))); th = Math.atan2(dz, -dy) + Math.acos(Math.max(-1, Math.min(1, (LT * LT + d * d - LS * LS) / (2 * LT * d)))); } else { th = (Q.th ?? 85) * D2R; be = ((Q.kn ?? 80) + (Q.kd || 0) * sd) * D2R; }
      h.rotation.set(-(th - aT0), 0, sd * (Q.spread ?? .06)); sk.rotation.set(be + aS0 - aT0, 0, 0); f.rotation.set(th - be + .1, 0, 0); }
    const ln = Q.lean || 0; spine.rotation.set(ln * .6, 0, 0); chest.rotation.set(ln * .4, 0, 0); neck.rotation.set(-ln * .4, 0, 0); head.rotation.set(-ln * .3 + .03, 0, 0);
    const A = { up: [158, 10, -32], down: [-12, 22, -10], bar: [8, 18, -18], hold: [48, 9, -40], wave: [150, 40, -20], lap: [30, 12, -58], hang: [172, 8, -8], pet: [30, 12, -40] }[Q.arm || 'down'] || [-12, 22, -10];
    for (const [b, f, sd] of [[aL, fL, 1], [aR, fR, -1]]) { arm(b, A[0], A[1], sd); f.rotation.set(A[2] * D2R, 0, 0); } hL.rotation.set(-.08, 0, -.07); hR.rotation.set(-.08, 0, .07);
    if (Q.arm === 'hang') { const pl = Q.pull || 0; for (const [b, f, sd] of [[aL, fL, 1], [aR, fR, -1]]) { arm(b, 172 - 40 * pl, 8, sd); f.rotation.set((-8 - 95 * pl) * D2R, 0, 0); } }
    if (Q.arm === 'pet') { /* 고양이 쓰다듬기: 오른손을 앞 아래로 뻗어 쓸어 줌, 왼손은 무릎 위 */ arm(aR, 38 + 14 * Math.sin(t * 4.5), 6, -1); fR.rotation.set((-18 - 10 * Math.sin(t * 4.5)) * D2R, 0, 0); arm(aL, 30, 14, 1); fL.rotation.set(-55 * D2R, 0, 0); }
    if (Q.arm === 'wave') { arm(aR, 165, 25 + 18 * Math.sin(t * 9), -1); }
    group.updateMatrixWorld(true); if (pet) pet.update(dt, 0, 0, true); }
  function update(dt, speed, turn = 0, air = 0, land = 0) { if (api.ride) return rideP(dt, speed, api.ride, turn); if (api.pose) return poseP(dt, api.pose); hips.position.z = hz0;
    t += dt; ar += (air - ar) * Math.min(1, dt * (air ? 11 : 16)); const k = Math.min(1, dt * 9); mv += (Math.min(1, speed / 1.1) - mv) * k; rn += (Math.max(0, Math.min(1, (speed - 2) / 1.6)) - rn) * Math.min(1, dt * 6);
    const stride = mix(1.42, 2.75, rn) * mix(K, 1, .25); ph += dt * Math.max(speed, mv * .3) / stride; ph -= Math.floor(ph);
    const A = (n, p) => mix(cyc(WALK[n], p), cyc(RUN[n], p), rn) * mv, idle = 1 - mv, br = Math.sin(t * 1.7), sway = Math.sin(t * .55) * idle;
    for (const [h, s, f, p, sd] of [[tL, sL, oL, ph, 1], [tR, sR, oR, ph + .5, -1]]) { const hp = A('hip', p), kn = A('knee', p) + idle * 3, an = A('foot', p); h.rotation.set(-(hp + idle * 1.5) * D2R, sd * .09 * idle, sd * (.035 * idle + .012 * sway) - .02 * sway); s.rotation.set(kn * D2R, 0, 0); f.rotation.set(-an * D2R - (idle * 1.5) * D2R, 0, -sd * .035 * idle); }
    if (ar > .003 || land > .003) for (const [h, s, f, hp, kn, an] of [[tL, sL, oL, 46, 72, -12], [tR, sR, oR, 12, 58, -24]]) { const q = land * (1 - ar); h.rotation.x = mix(h.rotation.x, -hp * D2R, ar) - 34 * D2R * q; s.rotation.x = mix(s.rotation.x, kn * D2R, ar) + 62 * D2R * q; f.rotation.x = mix(f.rotation.x, -an * D2R, ar) - 28 * D2R * q; }
    const c = Math.cos(ph * Math.PI * 2), c2 = Math.sin(ph * Math.PI * 4);
    hips.rotation.set(mix(.02, .10, rn) * mv, -c * mix(.09, .14, rn) * mv, Math.sin(ph * Math.PI * 2) * .035 * mv + sway * .02);
    spine.rotation.set(mix(.01, .07, rn) * mv + br * .006 * idle, c * .08 * mv, -sway * .02); chest.rotation.set(br * .010 * idle - .01, c * mix(.10, .20, rn) * mv, -Math.sin(ph * Math.PI * 2) * .025 * mv);
    lookAt -= dt; if (lookAt < 0) { lookAt = 2.5 + Math.random() * 4; lookT = mv > .3 ? 0 : (Math.random() - .5) * 1.1; } if (mv > .3) lookT = 0; look += ((lookT + Math.max(-.5, Math.min(.5, turn * .12))) - look) * Math.min(1, dt * 3);
    neck.rotation.set(-mix(0, .06, rn) * mv, look * .45 - c * .05 * mv, 0); head.rotation.set(-mix(0, .07, rn) * mv + .02 + c2 * .012 * mv, look * .55, 0);
    const sL2 = -c * mix(24, 40, rn) * mv, sR2 = c * mix(24, 40, rn) * mv, low = mix(13, 11, rn), el = mix(mix(9, 18, mv), 88, rn * mv);
    arm(aL, sL2 + 3 + br * .5 * idle - 8 * rn, low, 1); arm(aR, sR2 + 3 + br * .5 * idle - 8 * rn, low, -1);
    fL.rotation.set(-(el + Math.max(0, sL2) * .45) * D2R, 0, -.10 * rn); fR.rotation.set(-(el + Math.max(0, sR2) * .45) * D2R, 0, .10 * rn); hL.rotation.set(-.08, 0, -.07); hR.rotation.set(-.08, 0, .07);
    if (pet && pet.push) { for (const [b, f, sd] of [[aL, fL, 1], [aR, fR, -1]]) { arm(b, 34 + br * .4, 9, sd); f.rotation.set(-52 * D2R, 0, 0); } spine.rotation.x += .06; } /* 유모차 손잡이를 두 손으로 */
    else if (pet) { arm(aR, sR2 * .22 + mix(10, 20, mv) + br * .5, 12, -1); fR.rotation.set(-(mix(30, 46, mv) + sR2 * .12) * D2R, 0, -.16); }
    if (api.rk) { /* 12-15 배드민턴: 라켓을 든 오른팔 — 준비 자세, 치면 뒤로 젖혔다가 앞으로 휘두름(api.swing 0→1) */ const R0 = [48, 28, -62], R1 = ar > .3 ? [188, 14, -118] : [165, 32, -105], R2 = ar > .3 ? [70, 2, -8] : [62, 6, -10], s = api.swing, e = s == null ? null : s < .3 ? s / .3 : (s - .3) / .7, ez = e == null ? 0 : e * e * (3 - 2 * e), A2 = s == null ? R0 : s < .3 ? R0.map((v, i) => mix(v, R1[i], ez)) : s < .65 ? R1.map((v, i) => mix(v, R2[i], Math.min(1, (s - .3) / .35))) : R2.map((v, i) => mix(v, R0[i], (s - .65) / .35)); arm(aR, A2[0], A2[1], -1); fR.rotation.set(A2[2] * D2R, 0, 0); chest.rotation.y += s == null ? 0 : (s < .3 ? -.35 * ez : -.35 + .6 * Math.min(1, (s - .3) / .35)); if (ar > .003 && s != null) { const bk = s < .3 ? ez : s < .65 ? 1 - Math.min(1, (s - .3) / .35) * 1.6 : -.6 * (1 - (s - .65) / .35); spine.rotation.x -= .32 * ar * bk; } } /* 12-16 사용자(점프하면 스윙이 안 보임): 점프 스매시 — 공중에서는 라켓 팔을 머리 위로 더 높이 젖혔다 내리치고 허리를 뒤로 젖혔다 앞으로 숙임 */
    if (ar > .003) { const k = ar; for (const [b, f, sw, sd] of api.rk ? [[aL, fL, 118, 1]] : [[aL, fL, 10, 1], [aR, fR, 38, -1]]) { /* 12-16: 라켓을 들었으면 오른팔(스윙)은 그대로 두고 왼팔만 위로 들어 균형 */ q3.copy(b.quaternion); arm(b, sw, 40, sd); b.quaternion.slerpQuaternions(q3, q4.copy(b.quaternion), k); f.rotation.x = mix(f.rotation.x, -38 * D2R, k); } } if (land > .003) { hips.rotation.x += .22 * land; spine.rotation.x += .12 * land; }
    hips.position.y = hy0; hips.position.x = (sway * .012 + Math.sin(ph * Math.PI * 2) * .014 * mv) * K; group.updateMatrixWorld(true);
    let lo = 9; const gy = group.matrixWorld.elements[13]; for (const f of [oL, oR]) for (const p of SOLE) lo = Math.min(lo, v.fromArray(p).applyMatrix4(f.matrixWorld).y - gy);
    hips.position.y = hy0 - lo + .004 + Math.max(0, Math.cos((ph * 2 - .9) * Math.PI * 2)) * .055 * rn * mv * (1 - ar); if (ar > .003) hips.position.y = mix(hips.position.y, hy0, ar); group.updateMatrixWorld(true); if (pet) pet.update(dt, speed, air); }

  /* 바닥 그림자: 해 쪽에서 본 윤곽을 작은 그림에 찍어 발밑 땅 모양에 맞춘 판에 비춤. 건물 그늘 안에서는 나오지 않음 */
  let sh = null;
  if (o.renderer && o.sun && o.ground) {
    const N = 11, S = 3.6, RT = new T.WebGLRenderTarget(o.small ? 128 : 256, o.small ? 128 : 256, { depthBuffer: false, generateMipmaps: false }), sc = new T.Scene(), cam = new T.OrthographicCamera(-1.25, 1.25, 1.25, -1.25, .1, 20), M = new T.Matrix4(), B = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    const m2 = new T.SkinnedMesh(geo, new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, depthTest: false, side: T.DoubleSide })); m2.bind(sk, new T.Matrix4()); m2.frustumCulled = false; sc.add(m2); if (pet) pet.shade(sc, m2.material); sc.background = new T.Color(0, 0, 0);
    const g = new T.PlaneGeometry(S, S, N - 1, N - 1).rotateX(-Math.PI / 2), gp = g.attributes.position, base = gp.array.slice(); g.userData.live = true;
    const u = { pT: { value: RT.texture }, pM: { value: M }, pC: { value: new T.Vector3() }, pK: { value: 1 }, pA: { value: 1 } }, sm = new T.ShadowMaterial({ color: '#0b1424', opacity: 1, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
    sm.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vPW;\nvoid main() {').replace(/}\s*$/, ' vPW = (modelMatrix * vec4(position, 1.)).xyz; }');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vPW; uniform sampler2D pT; uniform mat4 pM; uniform vec3 pC; uniform float pK, pA;\nvoid main() {').replace(/gl_FragColor = [^;]+;/, `vec2 q = (pM * vec4(vPW, 1.)).xy; float d = length(vPW.xz - pC.xz), r = .0035 + .006 * clamp(d, 0., 2.), a = 0.;
 for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) a += texture2D(pT, q + vec2(float(i), float(j)) * r).r; a /= 9.; if (q.x < .01 || q.y < .01 || q.x > .99 || q.y > .99) a = 0.;
 float ct = .42 * pA * (1. - smoothstep(.06, .42, d)); gl_FragColor = vec4(color, max(a * .58 * pK * getShadowMask(), ct));`); }; sm.customProgramCacheKey = () => 'personShadow2';
    const pl = new T.Mesh(g, sm); pl.receiveShadow = true; pl.castShadow = false; pl.frustumCulled = false; pl.renderOrder = 7; pl.userData.noWall = true; pl.userData.live = true; const dir = new T.Vector3(), old = new T.Color(); let px = 1e9, pz = 1e9, py = 1e9, fk = 0, pk = 1e9, pq = 1e9;
    sh = { mesh: pl, draw(eve, gnd) { const p = group.position, y0 = gnd === undefined ? p.y : gnd, up = Math.max(0, p.y - y0); dir.subVectors(o.sun.position, o.sun.target.position).normalize(); const len = Math.min(1.5, 1.7 * Math.hypot(dir.x, dir.z) / Math.max(.2, dir.y)), hl = Math.hypot(dir.x, dir.z) || 1, off = Math.min(4, up * hl / Math.max(.2, dir.y)), cx = p.x - dir.x / hl * (len * .5 + off), cz = p.z - dir.z / hl * (len * .5 + off);
      if (Math.hypot(cx - px, cz - pz) > .015 || Math.abs(y0 - py) > .05) { px = cx; pz = cz; py = y0; for (let i = 0; i < gp.count; i++) { const x = cx + base[i * 3], z = cz + base[i * 3 + 2]; let y = o.ground(x, z); if (Math.abs(y - y0) > .9) y = y0; gp.setXYZ(i, x, y + .025, z); } gp.needsUpdate = true; }
      if (o.small && (++fk & 1) && !(Math.abs(cx - pk) > .6 || Math.abs(cz - pq) > .6)) return; pk = cx; pq = cz; /* 12-18 최적화(휴대폰): 발밑 그림자 판(캐릭터 4만 면을 한 번 더 그림)은 두 프레임에 한 번만 — 순간이동 땐 바로 */
      cam.position.set(p.x, p.y + .85, p.z).addScaledVector(dir, 8); cam.lookAt(p.x, p.y + .85, p.z); cam.updateMatrixWorld(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).premultiply(B); u.pC.value.set(p.x, y0, p.z); u.pA.value = Math.max(0, 1 - up * 1.1); u.pK.value = eve ? .25 : 1;
      const R = o.renderer, rt = R.getRenderTarget(); R.setRenderTarget(RT); R.render(sc, cam); R.setRenderTarget(rt); }, dispose() { RT.dispose(); g.dispose(); sm.dispose(); m2.material.dispose(); } }; }
  const api = { group, mesh, pet, shadow: sh, update, hand: hR, rk: false, swing: null, height: 1.71 * K, ride: null, pose: null, dispose() { if (pet) pet.dispose(); mat.dispose(); sk.dispose(); if (sh) sh.dispose(); }, get moving() { return mv; } }; return api;
}
