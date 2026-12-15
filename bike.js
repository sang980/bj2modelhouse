/* 단지 걷기의 자전거 — 세워 둔 자전거와 같은 크기·모양(앞 +z, 뒷바퀴 z -0.53, 앞바퀴 z 0.5, 안장 높이 0.94m)으로 만든 탈 수 있는 자전거.
   바퀴·페달이 돌고, 세워 둘 때는 받침대 쪽으로 조금 기욺. 같은 모양은 한 번만 만들어 모든 자전거가 나눠 씀 */
const PAL = ['#2d5d8a', '#b0362f', '#e6e4de', '#2a2c2f', '#4d7a46', '#c9b25a'];
let G = null;

function merge(T, list) { /* 여러 모양을 한 모양으로(면 번호 없이) */
  let n = 0; const L = list.map(g => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return q; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for (const q of L) { P.set(q.attributes.position.array, o * 3); N.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; q.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.computeBoundingSphere(); return g; }

function geos(T, lite) {
  if (G) return G; const V = (x, y, z) => new T.Vector3(x, y, z), up = V(0, 1, 0), S = lite ? 6 : 8, R = lite ? 20 : 28;
  const cyl = (a, b, r, n) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), n || S, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  /* 바퀴(중심 0,0,0): 타이어·테·바큇살 8개·허브 — 바퀴마다 돌림 */
  const spokes = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; spokes.push(cyl(V(0, 0, 0), V(0, Math.cos(a) * .3, Math.sin(a) * .3), .0035, 3)); }
  const tire = new T.TorusGeometry(.33, .021, lite ? 6 : 8, R).rotateY(Math.PI / 2), rim = merge(T, [new T.TorusGeometry(.305, .008, 4, R).rotateY(Math.PI / 2), ...spokes, cyl(V(-.05, 0, 0), V(.05, 0, 0), .015)]);
  const W1 = V(0, .34, -.53), W2 = V(0, .34, .5), BB = V(0, .3, -.06), ST = V(0, .8, -.2), HT = V(0, .8, .36), HB = V(0, .64, .4), HD = V(0, .9, .34);
  const frame = merge(T, [cyl(BB, ST, .016), cyl(ST, HT, .014), cyl(BB, HB, .018), cyl(BB, W1, .011), cyl(W1.clone().setX(.04), V(.04, .78, -.19), .009), cyl(W1.clone().setX(-.04), V(-.04, .78, -.19), .009), cyl(HB, HT, .02), cyl(V(.045, .64, .4), W2.clone().setX(.045), .011), cyl(V(-.045, .64, .4), W2.clone().setX(-.045), .011), cyl(HT, HD, .013)]);
  const dark = merge(T, [cyl(V(-.25, .9, .34), V(.25, .9, .34), .012), cyl(ST, V(0, .92, -.23), .013), new T.BoxGeometry(.13, .045, .26).translate(0, .94, -.25), new T.TorusGeometry(.09, .012, 6, 20).rotateY(Math.PI / 2).translate(.04, .3, -.06)]);
  /* 페달(중심 BB): 크랭크 두 개·페달 두 개 — 함께 돎 */
  const crank = merge(T, [cyl(V(.07, 0, 0), V(.07, -.17, 0), .009, 4), cyl(V(-.07, 0, 0), V(-.07, .17, 0), .009, 4), new T.BoxGeometry(.1, .02, .07).translate(.12, -.17, 0), new T.BoxGeometry(.1, .02, .07).translate(-.12, .17, 0), cyl(V(-.07, 0, 0), V(.07, 0, 0), .012, 6)]);
  const stand = cyl(V(.05, .28, -.12), V(.2, 0, -.2), .007, 4); /* 받침대(세워 둘 때만) */
  G = { tire, rim, frame, dark, crank, stand, W1, W2, BB }; return G; }

/* color: 차대 색(없으면 무작위), lite: 휴대폰 */
export function makeBike(T, o = {}) {
  const g = geos(T, o.lite), col = o.color || PAL[Math.floor(Math.random() * PAL.length)];
  const mBlk = new T.MeshStandardMaterial({ color: '#1e1f21', roughness: .75, envMapIntensity: .3 }), mFr = new T.MeshStandardMaterial({ color: col, roughness: .35, metalness: .3, envMapIntensity: .6 }), mMet = new T.MeshStandardMaterial({ color: '#b9bcbf', roughness: .3, metalness: .8, envMapIntensity: .7 });
  const group = new T.Group(), body = new T.Group(); group.add(body); const ms = [];
  const add = (geo, m, par) => { const q = new T.Mesh(geo, m); q.castShadow = true; q.receiveShadow = true; q.userData.noWall = true; q.userData.live = true; (par || body).add(q); ms.push(q); return q; };
  add(g.frame, mFr); add(g.dark, mBlk);
  const wheels = [g.W1, g.W2].map(p => { const w = new T.Group(); w.position.copy(p); body.add(w); add(g.tire, mBlk, w); add(g.rim, mMet, w); return w; });
  const cr = new T.Group(); cr.position.copy(g.BB); body.add(cr); add(g.crank, mBlk, cr);
  const st = add(g.stand, mMet); st.visible = false;
  let wa = 0, ca = 0;
  return { group, color: col,
    /* speed m/s, crank = 페달 돈 각(라디안, 사람 다리와 맞춤) */
    update(dt, speed, crank) { wa += speed * dt / .351; for (const w of wheels) w.rotation.x = wa; ca = crank === undefined ? ca + speed * dt / .351 / 2.6 : crank; cr.rotation.x = ca; },
    park(on) { st.visible = !!on; body.rotation.z = on ? .1 : 0; body.position.x = on ? -.03 : 0; },
    dispose() { for (const m of [mBlk, mFr, mMet]) m.dispose(); group.removeFromParent(); } };
}
