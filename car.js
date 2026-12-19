/* 12-19 사용자 '자동차 타기': 걷다가 길의 차 옆에서 F(휴대폰은 단추)를 누르면 그 차에 올라타 직접 운전. 앞은 +z(자전거와 같음), 운전석은 왼쪽(+x).
   makeCar(T, { color, lite }) → { group, color, update(dt, 속도, 핸들), park(), dispose() }. 차체는 옆모습을 밀어 만든 둥근 차체·유리 실내·바퀴 4개(굴러가고 앞바퀴는 꺾임)·전조등·후미등(멈추면 밝게) */
export function makeCar(T, o = {}) {
  const lite = !!o.lite, col = o.color || ['#f2f2ef', '#c9ccd0', '#2a2c30', '#a8342c', '#2f4f7a', '#8d9196'][Math.random() * 6 | 0];
  const group = new T.Group(), list = [];
  const keep = x => { list.push(x); return x; };
  const prof = (pts, d) => { const sh = new T.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); sh.closePath();
    return keep(new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: !lite, bevelThickness: .06, bevelSize: .06, bevelSegments: 2, curveSegments: 1 })).translate(0, 0, -d / 2).rotateY(-Math.PI / 2); };
  const paint = keep(new T.MeshStandardMaterial({ color: col, roughness: .32, metalness: .35 }));
  const glass = keep(new T.MeshStandardMaterial({ color: '#1c2329', roughness: .08, metalness: .4, transparent: true, opacity: .82 }));
  const black = keep(new T.MeshStandardMaterial({ color: '#17181a', roughness: .8 }));
  const rimM = keep(new T.MeshStandardMaterial({ color: '#b9bcc0', roughness: .3, metalness: .8 }));
  const headM = keep(new T.MeshStandardMaterial({ color: '#f6f3e6', emissive: '#fff3d0', emissiveIntensity: .4 }));
  const tailM = keep(new T.MeshStandardMaterial({ color: '#7a130f', emissive: '#ff2a1a', emissiveIntensity: .25 }));
  const mesh = (g, m, sh = true) => { const x = new T.Mesh(g, m); x.castShadow = sh; x.receiveShadow = true; group.add(x); return x; };
  /* 차체: 옆모습(앞 +z) — 길이 4.5, 폭 1.8 */
  mesh(prof([[-2.25, .32], [2.25, .32], [2.3, .62], [2.15, .82], [1.1, .95], [-1.9, .98], [-2.28, .86], [-2.3, .5]], 1.7), paint);
  mesh(prof([[1.05, .95], [.25, 1.42], [-1.35, 1.44], [-1.95, .98]], 1.5), glass);
  mesh(prof([[.3, 1.4], [-1.3, 1.42], [-1.32, 1.48], [.25, 1.47]], 1.46), paint);
  mesh(keep(new T.BoxGeometry(1.72, .14, 4.4)).translate(0, .3, 0), black, false);
  for (const z of [2.31, -2.31]) mesh(keep(new T.BoxGeometry(.5, .12, .02)).translate(0, .45, z), keep(new T.MeshStandardMaterial({ color: '#f2f2ee', roughness: .5 })), false);
  for (const x of [-.62, .62]) { mesh(keep(new T.BoxGeometry(.34, .12, .04)).translate(x, .66, 2.29), headM, false); mesh(keep(new T.BoxGeometry(.36, .12, .04)).translate(x, .7, -2.3), tailM, false); }
  for (const x of [-.95, .95]) mesh(keep(new T.BoxGeometry(.16, .1, .08)).translate(x, 1.0, .85), black, false);
  /* 바퀴 */
  const seg = lite ? 10 : 20, tire = keep(new T.CylinderGeometry(.34, .34, .24, seg)).rotateZ(Math.PI / 2), rim = keep(new T.CylinderGeometry(.21, .21, .26, seg)).rotateZ(Math.PI / 2);
  const W = []; for (const [x, z] of [[.8, 1.38], [-.8, 1.38], [.8, -1.38], [-.8, -1.38]]) { const piv = new T.Group(); piv.position.set(x, .34, z); const spin = new T.Group(); piv.add(spin); spin.add(new T.Mesh(tire, black), new T.Mesh(rim, rimM)); spin.children[0].castShadow = true; group.add(piv); W.push({ piv, spin, front: z > 0 }); }
  /* 바닥 그늘 */
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; { const g = cv.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const st = keep(new T.CanvasTexture(cv)), sm = keep(new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })), sg = keep(new T.PlaneGeometry(2.4, 5.2)).rotateX(-Math.PI / 2);
  const shade = new T.Mesh(sg, sm); shade.position.y = .03; shade.renderOrder = 3; group.add(shade);
  let roll = 0, steer = 0;
  return { group, color: col,
    update(dt, v, s) { roll += v * dt / .34; steer += ((s || 0) * .45 - steer) * Math.min(1, dt * 8); for (const w of W) { w.spin.rotation.x = roll; w.piv.rotation.y = w.front ? steer : 0; } tailM.emissiveIntensity = Math.abs(v) < .4 ? 1.6 : .25; headM.emissiveIntensity = window.__eve ? 2.2 : .4; },
    park() { tailM.emissiveIntensity = .15; for (const w of W) w.piv.rotation.y = 0; },
    dispose() { if (group.parent) group.parent.remove(group); for (const x of list) x.dispose(); } };
}
