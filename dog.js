/* 산책하는 강아지(갈색 푸들) — danji/people/dog.bin(tools/dog.py로 직접 만든 모양·관절 14개). person.js의 21번 캐릭터가 데리고 다님.
   주인 오른쪽 앞에서(왼쪽 아래는 지도·조이스틱이 가림) 같은 빠르기로 걷고 뛰며, 주인이 멈추면 서서 두리번거리다 앉음. 담·건물 속으로 들어갈 자리면 반대쪽이나 바로 뒤로 옮겨 섬. */
const PAR = [-1, 0, 1, 0, 2, 2, 0, 6, 0, 8, 0, 10, 0, 12];
const PAWS = [[7, [.001, -.101, .012]], [9, [-.001, -.101, .012]], [11, [.001, -.101, .026]], [13, [-.001, -.101, .026]]];
const ease = (dt, k) => 1 - Math.exp(-dt * k), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turn = d => Math.atan2(Math.sin(d), Math.cos(d)), mix = (a, b, t) => a + (b - a) * t;

export function makeDog(T, { geo, J, nj }, { mat, owner, hand, ground }) {
  const hold = new T.Group(); hold.matrixAutoUpdate = false; owner.add(hold); /* 주인 묶음 안에 두어 함께 보이고 숨고 지워지되, 좌표는 단지 좌표 그대로 */
  const dog = new T.Group(), B = []; hold.add(dog); for (let i = 0; i < nj; i++) { const b = new T.Bone(), p = PAR[i]; b.position.set(...[0, 1, 2].map(k => J[i * 3 + k] - (p < 0 ? 0 : J[p * 3 + k]))); B.push(b); (p < 0 ? dog : B[p]).add(b); } dog.updateMatrixWorld(true);
  const sk = new T.Skeleton(B), mesh = new T.SkinnedMesh(geo, mat); mesh.bind(sk, new T.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.noWall = mesh.userData.live = true; dog.add(mesh);
  const bh = B[0].position.y;

  /* 목줄: 손에서 목까지 늘어지는 가는 관 하나 */
  const SEG = 16, RD = 5, N = (SEG + 1) * RD, lg = new T.BufferGeometry(), lp = new Float32Array(N * 3), ln = new Float32Array(N * 3), ix = []; for (let i = 0; i < SEG; i++) for (let j = 0; j < RD; j++) { const a = i * RD + j, b = i * RD + (j + 1) % RD; ix.push(a, b, a + RD, b, b + RD, a + RD); }
  lg.setAttribute('position', new T.BufferAttribute(lp, 3).setUsage(T.DynamicDrawUsage)); lg.setAttribute('normal', new T.BufferAttribute(ln, 3).setUsage(T.DynamicDrawUsage)); lg.setIndex(ix); lg.userData.live = true;
  const lm = new T.MeshStandardMaterial({ color: '#b52a33', roughness: .7, envMapIntensity: .6 }), leash = new T.Mesh(lg, lm); leash.frustumCulled = false; leash.userData.noWall = leash.userData.live = true; hold.add(leash);

  /* 발밑 옅은 그늘 */
  const bc = document.createElement('canvas'); bc.width = bc.height = 64; { const g = bc.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(11,20,36,.42)'); r.addColorStop(.5, 'rgba(11,20,36,.24)'); r.addColorStop(1, 'rgba(11,20,36,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const bt = new T.CanvasTexture(bc), bm = new T.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), bg = new T.PlaneGeometry(.30, .50).rotateX(-Math.PI / 2); bg.userData.live = true; const blob = new T.Mesh(bg, bm); blob.renderOrder = 7; blob.userData.noWall = blob.userData.live = true; hold.add(blob);

  const s = { x: 0, z: 0, y: 0, a: 0, v: 0, on: false, side: 0 }, v = new T.Vector3(), h = new T.Vector3(), c = new T.Vector3(), A = new T.Vector3(), M = new T.Vector3(), Q = new T.Vector3(), tmp = { x: 0, z: 0 };
  const SPOT = [[-.46, .50], [.46, .50], [-.05, -.62], [-.30, -.12]]; let ph = 0, t = 0, mv = 0, rn = 0, idle = 0, sit = 0, air = 0, pit = 0, lookY = 0, lookT = 0, lookX = 0, lookXT = 0, lookN = 0, mode = 0;
  const gnd = (x, z, d) => ground ? ground(x, z) : d;
  const free = (x, z, px, pz, fy) => { if (Math.abs(gnd(x, z, fy) - fy) > .42) return false; const W = window.__wallCol; if (!W) return true; for (const k of [.5, 1]) { tmp.x = px + (x - px) * k; tmp.z = pz + (z - pz) * k; if (W.push(tmp, fy, .13, px, pz)) return false; } return true; };

  function update(dt, speed, up) {
    const px = owner.position.x, fy = owner.position.y, pz = owner.position.z, a = owner.rotation.y, fx = Math.sin(a), fz = Math.cos(a), far = Math.hypot(s.x - px, s.z - pz); t += dt;
    hold.matrix.copy(owner.matrixWorld).invert(); const go = speed > .25 || up;
    /* 설 자리 */
    const at = i => [px + fz * SPOT[i][0] + fx * SPOT[i][1], pz - fx * SPOT[i][0] + fz * SPOT[i][1]]; if (!s.on || go || far > 1.25 || far < .3) { if (!up) { let k = -1; for (const i of [s.side, 0, 1, 2, 3]) if (free(...at(i), px, pz, fy)) { k = i; break; } if (k < 0) k = 3; if (k && s.side === k && k !== 0 && free(...at(0), px, pz, fy)) k = 0; s.side = k; } s.go = true; }
    const [tx, tz] = at(s.side), jump = !s.on || far > 5; let dx = tx - s.x, dz = tz - s.z; const ox = s.x, oz = s.z;
    if (jump) { s.x = tx; s.z = tz; s.a = a; s.on = true; s.v = 0; s.y = fy; } else if (s.go) { const ld = speed / 9, k = ease(dt, 9); dx += fx * ld; dz += fz * ld; const m = Math.hypot(dx, dz) * k, mx = Math.max(1.6, speed * 1.6 + .6) * dt, q = m > mx ? mx / m : 1; s.x += dx * k * q; s.z += dz * k * q; if (!go && Math.hypot(tx - s.x, tz - s.z) < .06) s.go = false; }
    { const ex = s.x - px, ez = s.z - pz, d = Math.hypot(ex, ez); if (d < .3 && d > 1e-4) { s.x = px + ex / d * .3; s.z = pz + ez / d * .3; } }
    if (go && !up && !jump && window.__wallCol) { tmp.x = s.x; tmp.z = s.z; if (window.__wallCol.push(tmp, fy, .10, ox, oz) && Math.hypot(tmp.x - px, tmp.z - pz) < 1.3) { s.x = tmp.x; s.z = tmp.z; } }
    const mx = s.x - ox, mz = s.z - oz, vd = jump ? 0 : Math.hypot(mx, mz) / Math.max(dt, .004); s.v += (Math.min(vd, 9) - s.v) * ease(dt, 10); if (vd > .3) { const w = Math.atan2(mx, mz); s.a += clamp(turn(w - s.a), -2.6, 2.6) * ease(dt, 9); }
    mv += (Math.min(1, s.v / .8) - mv) * ease(dt, 10); rn += (clamp((s.v - 2.2) / 1.6, 0, 1) - rn) * ease(dt, 7); idle = s.v < .15 ? idle + dt : 0; air += ((up ? 1 : 0) - air) * ease(dt, 14); sit += ((idle > 3.2 ? 1 : 0) - sit) * ease(dt, idle > 3.2 ? 4.5 : 10);
    const sx = Math.sin(s.a), cz = Math.cos(s.a), g0 = gnd(s.x, s.z, fy), off = Math.abs(g0 - fy) > .6 && !up, gy = up ? Math.max(g0, fy - .06) : off ? fy : g0; s.y += (gy - s.y) * ease(dt, up ? 22 : 16);
    { const f = gnd(s.x + sx * .12, s.z + cz * .12, fy), b = gnd(s.x - sx * .12, s.z - cz * .12, fy), p = up || off || Math.abs(f - b) > .3 ? 0 : -Math.atan2(f - b, .24); pit += (p - pit) * ease(dt, 10); }

    /* 걸음: 대각선 두 발씩 총총, 빨라지면 앞뒤로 모아 뜀 */
    ph += dt * Math.min(4.6, Math.max(s.v, mv * .4) / mix(.36, .95, rn)); const W = ph * Math.PI * 2, amp = mix(.46, .78, rn) * mv, br = Math.sin(t * 2.6) * (1 - mv);
    const L = [[6, 7, 0, 0], [8, 9, mix(Math.PI, .5, rn), 0], [10, 11, mix(Math.PI, Math.PI + .3, rn), 1], [12, 13, mix(0, Math.PI - .2, rn), 1]];
    B[0].position.y = 0; B[0].rotation.set(pit + (rn * mv * Math.sin(W) * .10) - sit * .72 - air * .18, 0, Math.sin(W) * .03 * mv * (1 - rn)); 
    for (const [u, l, o, back] of L) { const c0 = Math.sin(W + o), lift = Math.max(0, Math.cos(W + o)); let r = -c0 * amp, k = lift * mix(.75, 1.15, rn) * mv * (back ? .8 : 1);
      r = mix(r, back ? .75 : -.85, air); k = mix(k, back ? .35 : .55, air); B[u].rotation.x = r + (back ? -.95 * sit : .72 * sit) - lift * .22 * mv; B[l].rotation.x = k + (back ? .62 * sit : 0); }
    B[1].rotation.x = sit * .40 + br * .012 - .05 * mv; B[3].rotation.set(sit * .5, Math.sin(t * (mv > .5 ? 9 : 13)) * (mv > .5 ? .22 : .5), Math.sin(t * (mv > .5 ? 9 : 13)) * (mv > .5 ? .18 : .4));
    /* 머리: 걷는 동안은 앞, 멈추면 주인을 올려다보거나 둘러보거나 냄새를 맡음 */
    lookN -= dt; if (lookN < 0) { lookN = 1.6 + Math.random() * 2.6; const r = Math.random(); mode = mv > .4 ? 0 : r < .5 ? 1 : r < .8 || sit > .5 ? 2 : 3; lookT = mode === 2 ? (Math.random() - .5) * 1.9 : 0; lookXT = mode === 3 ? .95 : 0; } if (mv > .4) { mode = 0; lookT = lookXT = 0; }
    if (mode === 1) { lookT = clamp(turn(Math.atan2(px - s.x, pz - s.z) - s.a), -1.25, 1.25); lookXT = -.42; } lookY += (lookT - lookY) * ease(dt, 5); lookX += (lookXT - lookX) * ease(dt, 5); if (mode === 3) lookY = Math.sin(t * 3) * .12;
    B[1].rotation.y = lookY * .4; B[1].rotation.x += Math.max(0, lookX) * .75; B[2].rotation.set(lookX * .55 + sit * .25 + Math.sin(W * 2) * .035 * mv + (mode === 3 ? Math.sin(t * 17) * .03 : 0), lookY * .6, mode === 1 ? lookY * .12 : 0, 'YXZ');
    const flap = Math.cos(W * 2) * mix(.07, .25, rn) * mv + air * .5; B[4].rotation.z = flap; B[5].rotation.z = -flap;

    dog.position.set(s.x, 0, s.z); dog.rotation.y = s.a; hold.updateMatrixWorld(true); let lo = 9; for (const [i, p] of PAWS) lo = Math.min(lo, v.fromArray(p).applyMatrix4(B[i].matrixWorld).y); if (sit > .02) lo = Math.min(lo, v.set(0, -.07, -.135).applyMatrix4(B[0].matrixWorld).y * sit + lo * (1 - sit));
    dog.position.y = s.y - lo + Math.max(0, Math.sin(W * (2 - rn))) * mix(.006, .045, rn) * mv; blob.position.set(s.x, Math.min(g0, s.y) + .022, s.z); blob.rotation.y = s.a; blob.visible = !off && s.y - g0 < .5; hold.updateMatrixWorld(true);

    /* 목줄 */
    h.set(-.024, -.062, .006).applyMatrix4(hand.matrixWorld); c.set(0, .050, -.045).applyMatrix4(B[1].matrixWorld); const D = h.distanceTo(c), sag = Math.min(.34, .42 * Math.sqrt(Math.max(.003, 1.22 - D * D))); A.subVectors(c, h); M.set(A.z, 0, -A.x).normalize();
    for (let i = 0; i <= SEG; i++) { const u = i / SEG, dy = -sag * 4 * u * (1 - u), x = h.x + A.x * u, z = h.z + A.z * u, y = Math.max(h.y + A.y * u + dy, s.y + .012), sl = A.y - sag * 4 * (1 - 2 * u), hl = Math.hypot(A.x, A.z) || 1e-3; Q.set(-A.x / hl * sl, hl, -A.z / hl * sl).normalize();
      for (let j = 0; j < RD; j++) { const w = j / RD * Math.PI * 2, n = Math.cos(w), q = Math.sin(w), k = (i * RD + j) * 3, nx = M.x * n + Q.x * q, ny = Q.y * q, nz = M.z * n + Q.z * q; ln[k] = nx; ln[k + 1] = ny; ln[k + 2] = nz; lp[k] = x + nx * .0055; lp[k + 1] = y + ny * .0055; lp[k + 2] = z + nz * .0055; } }
    lg.attributes.position.needsUpdate = lg.attributes.normal.needsUpdate = true; }

  /* 주인 그림자 그림에 같이 찍을 윤곽 */
  const shade = (sc, m) => { const k = new T.SkinnedMesh(geo, m); k.bind(sk, new T.Matrix4()); k.frustumCulled = false; sc.add(k); const l = new T.Mesh(lg, m); l.frustumCulled = false; sc.add(l); };
  return { hold, dog, B, s, update, shade, dispose() { sk.dispose(); lg.dispose(); lm.dispose(); bg.dispose(); bm.dispose(); bt.dispose(); } };
}
