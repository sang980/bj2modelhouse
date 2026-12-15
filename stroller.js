/* 유모차(22번 캐릭터가 밀고 다님) — 주인 묶음 안에 붙어 함께 움직임. 앞 = +z, 손잡이는 주인 손 높이(약 1m) 앞 0.42m.
   바퀴 넷(앞 작은 바퀴는 도는 쪽으로 살짝 꺾임), 짙은 회색 틀, 크림색 바구니·접이 덮개, 아래 장바구니, 안에 잠든 아기 */
export function makeStroller(T, { K = 1 } = {}) {
  const G = new T.Group(), body = new T.Group(); G.add(body); G.userData.noWall = true;
  const M = (c, r = .6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const frame = M('#3b3f45', .4, .6), cloth = M('#e8dcc6', .9), hood = M('#6f8fa8', .85), tire = M('#1d1e20', .9), hub = M('#c9ccd0', .35, .7), skin = M('#f1c9a8', .7), blanket = M('#f3e6ea', .95), grip = M('#2a2a2a', .8);
  const L = [], add = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; o.userData.noWall = true; body.add(o); L.push(g); return o; };
  const tube = (a, b, r, m = frame) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), g = new T.CylinderGeometry(r, r, A.distanceTo(B), 10), o = add(g, m, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return o; };
  const hz = .4 * K, hy = 1.04 * K;
  /* 손잡이 + 뒤 다리 + 앞 다리 */
  add(new T.CylinderGeometry(.018, .018, .5, 12), grip, 0, hy, hz, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) { tube([s * .24, hy, hz], [s * .24, .2, hz + .18], .014); tube([s * .24, .62, hz + .08], [s * .22, .1, hz + .68], .013); tube([s * .24, .55, hz + .1], [s * .22, .45, hz + .62], .011); }
  tube([-.24, .2, hz + .18], [.24, .2, hz + .18], .011); tube([-.22, .1, hz + .68], [.22, .1, hz + .68], .01);
  /* 장바구니 */
  { const b = add(new T.BoxGeometry(.4, .1, .4), M('#2f3236', .95), 0, .18, hz + .42); b.material.transparent = false; }
  /* 바구니(아기 자리) */
  { const g = new T.CylinderGeometry(.25, .25, .68, 20, 1, true, -Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); g.scale(1, .7, 1); add(g, cloth, 0, .76, hz + .4).material.side = T.DoubleSide; for (const e of [-.34, .34]) { const c = new T.CircleGeometry(.25, 16, Math.PI, Math.PI); c.scale(1, .7, 1); add(c, cloth, 0, .76, hz + .4 + e).material.side = T.DoubleSide; } add(new T.TorusGeometry(.25, .014, 6, 20, Math.PI), M('#cbbfa8', .8), 0, .76, hz + .74, 0, 0, Math.PI).scale.set(1, .7, 1); } /* 위가 열린 반원 바구니 + 양 끝 막음 + 앞 테 */
  /* 덮개(손잡이 쪽 머리 위) */
  { const g = new T.SphereGeometry(.27, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, .9, 1.1); const o = add(g, hood, 0, .76, hz + .16, -.45); o.material.side = T.DoubleSide; }
  /* 아기 + 이불 */
  add(new T.SphereGeometry(.075, 16, 12), skin, 0, .75, hz + .24); add(new T.SphereGeometry(.078, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), M('#f6d7e2', .95), 0, .765, hz + .23, -.5);
  { const g = new T.BoxGeometry(.38, .07, .42); add(g, blanket, 0, .73, hz + .5); }
  /* 바퀴: 뒤 2(지름 .26), 앞 2(지름 .18) */
  const W = [];
  const wheel = (x, z, r, front) => { const p = new T.Group(); p.position.set(x, r, z); body.add(p); const w = new T.Group(); p.add(w); const t = new T.Mesh(new T.TorusGeometry(r - .02, .022, 8, 24), tire); t.rotation.y = Math.PI / 2; t.castShadow = true; w.add(t); L.push(t.geometry); const h = new T.Mesh(new T.CylinderGeometry(.03, .03, .05, 10), hub); h.rotation.z = Math.PI / 2; w.add(h); L.push(h.geometry); for (let k = 0; k < 6; k++) { const sp = new T.Mesh(new T.BoxGeometry(.006, (r - .03) * 2, .008), hub); sp.rotation.x = k * Math.PI / 6; w.add(sp); L.push(sp.geometry); } W.push({ p, w, r, front }); };
  for (const s of [-1, 1]) { wheel(s * .25, hz + .18, .13, false); wheel(s * .23, hz + .7, .09, true); }
  let rot = 0, steer = 0, py = 0;
  return {
    group: G, push: true,
    update(dt, speed, air = 0, busy = false) { G.visible = !busy; if (busy) return; const yw = G.parent ? G.parent.rotation.y : 0; let turn = dt > 0 ? Math.atan2(Math.sin(yw - py), Math.cos(yw - py)) / dt : 0; py = yw; rot += speed * dt; steer += (Math.max(-.5, Math.min(.5, turn * .25)) - steer) * Math.min(1, dt * 6); for (const e of W) { e.w.rotation.x = rot / e.r; if (e.front) e.p.rotation.y = steer; } body.position.y = Math.sin(rot * 9) * .004 * Math.min(1, speed); },
    shade() {},
    dispose() { for (const g of L) g.dispose(); }
  };
}
