/* 12-20 입주민 요청(115동): 겨울맞이 — 우리 단지 어린이놀이터마다 크리스마스트리, 정문 문주 지붕 아래 전구 줄 장식(둘 다 24시간 반짝).
   + 단지 안 나무마다 반짝 전구(저녁 6시 ~ 아침 9시에만 켜짐, 30초마다 시계 확인). 촬영(?cap) 화면에는 넣지 않음. 휴대폰은 전구 수를 줄임. */
export function initXmas({ THREE: T, D }) {
  const PHONE = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 560;
  const wait = (f, n = 240) => new Promise(r => { const k = () => { if (f() || --n < 0) r(); else setTimeout(k, 500); }; k(); });
  const hs = s => () => (s = (s * 16807) % 2147483647) / 2147483647, rnd = hs(9173);
  const WARM = [1, .72, .32], PAL = [[1, .2, .15], [1, .75, .2], [.25, .55, 1], [.2, 1, .35], [1, .4, .8], WARM, WARM, WARM];
  const mats = [];
  const bulbMat = (sz, off) => { const m = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, sz: { value: sz }, px: { value: 500 }, off: { value: off } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'attribute vec3 c; attribute float ph; uniform float t, sz, px, off; varying vec3 vc; varying float va; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); mv.xyz -= normalize(mv.xyz) * min(off, -mv.z * .5); gl_Position = projectionMatrix * mv; float w = sin(t * 2.3 + ph * 6.283) * .5 + sin(t * .83 + ph * 19.7) * .5; va = .35 + .65 * clamp(w * .5 + .6, 0., 1.); vc = c; gl_PointSize = clamp(sz * px / max(-mv.z, .1), 2., 30.); }',
    fragmentShader: 'varying vec3 vc; varying float va; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float a = pow(1. - d, 2.); vec3 col = vc * 2.2 + vec3(1.) * smoothstep(.45, .0, d) * 1.2; gl_FragColor = vec4(col * a * va, a * va); }' });
    mats.push(m); return m; };
  const bulbs = (P, C, sz, off = .12) => { const g = new T.BufferGeometry(), ph = new Float32Array(P.length / 3); for (let i = 0; i < ph.length; i++) ph[i] = rnd(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('c', new T.Float32BufferAttribute(C, 3)); g.setAttribute('ph', new T.BufferAttribute(ph, 1));
    const p = new T.Points(g, bulbMat(sz, off)); /* off: 보는 쪽으로 당겨 그림(화면 위치는 그대로) — 수관 잎 카드에 묻히지 않게 */ p.frustumCulled = false; p.renderOrder = 5;
    p.onBeforeRender = (r, s, cam) => { const u = p.material.uniforms; u.t.value = performance.now() / 1000; const v = r.getDrawingBufferSize(new T.Vector2()); u.px.value = v.y * .5 * cam.projectionMatrix.elements[5]; }; return p; };

  /* 크리스마스트리(높이 약 5.6m) — 12-20 사용자 퀄리티업: 매끈한 원뿔 4단 → 가지 층 7단(단마다 아래 끝이 들쭉날쭉 처지는 울퉁불퉁한 원뿔) + 단 가장자리·겉면에 바깥·아래로 뻗은 잔가지 끝(작은 원뿔, 초록 색조 여러 가지) + 금색 반짝이 줄 나선 + 공 장식(금속·유광) + 나선 전구 + 금색 별 + 빨간 받침 치마 + 선물 상자 */
  const xtree = (x, y, z, s = 1) => { const G = new T.Group(); G.position.set(x, y, z); G.scale.setScalar(s); G.rotation.y = rnd() * 6.28;
    const gm = new T.MeshStandardMaterial({ color: 0x1f5230, roughness: .9 }), H = 4.9, R0 = 2.05, rAt = h => R0 * (1 - h / H) * .97 + .04, NT = PHONE ? 5 : 7, seg = PHONE ? 14 : 30;
    for (let k = 0; k < NT; k++) { const yb = .45 + k * (H - .9) / NT, yt = yb + (H - .45) / NT * 1.55, rb = rAt(yb - .45) * 1.02, geo = new T.ConeGeometry(rb, yt - yb, seg, 3, true), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), a = Math.atan2(vz, vx), t = .5 - vy / (yt - yb), w = 1 + .1 * Math.sin(a * 7 + k * 2.1) + .06 * Math.sin(a * 13 + k); p.setXYZ(i, vx * w, vy - (t > .9 ? .09 * (1 + Math.sin(a * 9 + k)) : 0), vz * w); }
      geo.computeVertexNormals(); const c = new T.Mesh(geo, gm); c.position.y = (yb + yt) / 2; c.castShadow = true; G.add(c); const b = new T.Mesh(new T.CircleGeometry(rb * .98, seg), gm); b.rotation.x = Math.PI / 2; b.position.y = yb + .02; G.add(b); }
    { const n = PHONE ? 160 : 620, im = new T.InstancedMesh(new T.ConeGeometry(.07, .42, 5), new T.MeshStandardMaterial({ roughness: .9 }), n), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), col = new T.Color();
      for (let i = 0; i < n; i++) { const h = .5 + rnd() * (H - .7), a = rnd() * 6.283, rr = rAt(h) * (.92 + rnd() * .12); e.set(0, -a, Math.PI / 2 + .35 + rnd() * .35, 'YZX'); q.setFromEuler(e); v.set(Math.cos(a) * rr, h - .1, Math.sin(a) * rr); const s2 = .7 + rnd() * .6; sc.set(s2, s2, s2); m4.compose(v, q, sc); im.setMatrixAt(i, m4); col.setHSL(.36 + rnd() * .05, .45 + rnd() * .2, .16 + rnd() * .1); im.setColorAt(i, col); }
      im.castShadow = true; G.add(im); }
    if (!PHONE) { const pts = []; for (let i = 0; i <= 160; i++) { const t = i / 160, h = .6 + t * (H - 1.1), a = t * 6.283 * 4.5; pts.push(new T.Vector3(Math.cos(a) * (rAt(h) + .07), h, Math.sin(a) * (rAt(h) + .07))); } G.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 400, .028, 6), new T.MeshStandardMaterial({ color: 0xffcf4a, metalness: .9, roughness: .25, emissive: 0x5a3a00, emissiveIntensity: .4 }))); }
    const tr = new T.Mesh(new T.CylinderGeometry(.16, .2, .55, 10), new T.MeshStandardMaterial({ color: 0x5a3b22, roughness: .9 })); tr.position.y = .27; G.add(tr);
    const sk = new T.Mesh(new T.CylinderGeometry(.6, .8, .34, 24), new T.MeshStandardMaterial({ color: 0xa31621, roughness: .55 })); sk.position.y = .17; G.add(sk);
    { const rim = new T.Mesh(new T.TorusGeometry(.6, .035, 6, 32), new T.MeshStandardMaterial({ color: 0xf4f1ea, roughness: .8 })); rim.rotation.x = Math.PI / 2; rim.position.y = .34; G.add(rim); }
    { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? .16 : .38; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      const st = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }), new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb81f, emissiveIntensity: 1.6, metalness: .5, roughness: .3 })); st.position.set(0, H + .3, -.04); G.add(st); }
    { const n = PHONE ? 30 : 80, im = new T.InstancedMesh(new T.SphereGeometry(.1, 16, 10), new T.MeshStandardMaterial({ metalness: .75, roughness: .16 }), n), m4 = new T.Matrix4(), cs = [0xc81d25, 0xe8b730, 0xd9dde3, 0x1f3f9e, 0xc81d25, 0xe8b730];
      for (let i = 0; i < n; i++) { const h = .7 + rnd() * (H - 1.3), rr = rAt(h) + .03, a = rnd() * 6.28, s2 = (.75 + rnd() * .6) * (1.1 - h / H * .4); m4.makeScale(s2, s2, s2).setPosition(Math.cos(a) * rr, h - .12, Math.sin(a) * rr); im.setMatrixAt(i, m4); im.setColorAt(i, new T.Color(cs[i % cs.length])); } G.add(im); }
    { const P = [], C = [], n = PHONE ? 110 : 300; for (let i = 0; i < n; i++) { const t = i / n, h = .5 + t * (H - .7), rr = rAt(h) + .06, a = t * Math.PI * 2 * 8.5 + rnd() * .2; P.push(Math.cos(a) * rr, h - .05, Math.sin(a) * rr); C.push(...PAL[i % PAL.length]); } G.add(bulbs(P, C, .13, .15)); }
    { const gc = [0xc81d25, 0x1f3f9e, 0xe8b730, 0xf2f2f2, 0x2a7a3d]; for (let i = 0; i < 5; i++) { const w = .32 + rnd() * .22, b = new T.Mesh(new T.BoxGeometry(w, w * .8, w), new T.MeshStandardMaterial({ color: gc[i], roughness: .45 })), a = i / 5 * 6.28 + .4; b.position.set(Math.cos(a) * 1.2, w * .4, Math.sin(a) * 1.2); b.rotation.y = rnd() * 3; G.add(b);
      const rm = new T.MeshStandardMaterial({ color: i === 2 ? 0xc81d25 : 0xffe28a, roughness: .35, metalness: .3 }); for (const ry of [0, Math.PI / 2]) { const rb = new T.Mesh(new T.BoxGeometry(w + .012, w * .8 + .012, .05), rm); rb.position.copy(b.position); rb.rotation.y = b.rotation.y + ry; G.add(rb); } } }
    D.scene.add(G); return G; };

  const go = async () => {
    await wait(() => window.__loaded && window.__play && D.scene && D.SITE);
    const S = D.SITE, inS = (x, z) => D.inPoly(S, x, z), PLAY = window.__play.filter(p => inS(p.x, p.z)), KID = PLAY.filter(p => /^(slide|swing|gym|horse)$/.test(p.k)), TC = D.TREEC || [];
    /* 놀이터: 우리 단지 놀이기구를 15m 안끼리 묶고, 묶음 가운데 둘레에서 놀이기구(2.6m)·나무(1.8m)와 안 겹치는 빈자리에 트리 */
    const cl = []; for (const p of KID) { let c = cl.find(c => Math.hypot(c.x - p.x, c.z - p.z) < 15); if (!c) cl.push(c = { x: p.x, z: p.z, n: 0, sx: 0, sz: 0, y: p.y, L: [] }); c.n++; c.sx += p.x; c.sz += p.z; c.x = c.sx / c.n; c.z = c.sz / c.n; c.y = Math.min(c.y, p.y); c.L.push(p); }
    const spots = [], trees = [];
    /* 12-20 사용자: 트리가 벽(단 옹벽·건물)에 파묻힘 → 둘레 2.8m 8곳이 가운데와 같은 높이(단 경계 없음)이고 건물 벽에서 4m 넘게 떨어진 평평한 빈자리만 */
    const BP = Object.values(D.BLD || {}).flatMap(b => b.pieces || []), DP = (D.DEP || 12) / 2, nearB = (x, z) => BP.some(q => { const dx = x - q.cx, dz = z - q.cz; return Math.abs(dx * q.ux + dz * q.uz) < q.L / 2 + 4 && Math.abs(-dx * q.uz + dz * q.ux) < DP + 4; }), flat = (x, z) => { const y0 = D.levelAt(x, z); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; for (const rr of [1.4, 2.8]) if (Math.abs(D.levelAt(x + Math.cos(a) * rr, z + Math.sin(a) * rr) - y0) > .12) return false; } return true; };
    for (const c of cl) { let best = null; for (let r = 0; r < 18 && !best; r += .5) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; /* 놀이터 가운데에서 가까운 빈자리부터(놀이터 바닥 = 건물·벽에서 떨어진 열린 곳) */
        if (!inS(x, z) || PLAY.some(p => Math.hypot(p.x - x, p.z - z) < (p.k === 'swing' ? 4.2 : 3.2)) || TC.some(t => Math.hypot(t[0] - x, t[1] - z) < 2.4) || nearB(x, z) || !flat(x, z)) continue; best = [x, z]; break; }
      if (best) { spots.push(best); const G = xtree(best[0], D.levelAt(best[0], best[1]) + .1, best[1], .85); G.userData.cl = c; trees.push(G); } }
    window.__xmasSpots = spots;
    /* 걷기를 시작해 벽·옹벽 충돌 상자(walk.js)가 생기면: 상자에서 2.6m 안에 든 트리는 같은 놀이터의 다른 빈자리(상자에서 2.6m 밖)로 옮김 */
    const boxD = (b, x, z) => { const rx = x - b.cx, rz = z - b.cz, lx = rx * b.ux + rz * b.uz, lz = -rx * b.uz + rz * b.ux; return Math.hypot(Math.max(0, Math.abs(lx) - b.hx), Math.max(0, Math.abs(lz) - b.hz)); };
    const fix = () => { const W = window.__walk, AL = W && W.wallBoxes && W.wallBoxes(); if (!AL || !AL.length) return false; const nb = (x, z) => AL.some(b => Math.hypot(b.cx - x, b.cz - z) < Math.max(b.hx, b.hz) + 4 && boxD(b, x, z) < 2.6);
      for (const G of trees) { if (!nb(G.position.x, G.position.z)) continue; const c = G.userData.cl; let best = null; for (let r = 1; r < 18 && !best; r += 1) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
          if (!inS(x, z) || PLAY.some(p => Math.hypot(p.x - x, p.z - z) < 4.2) || TC.some(t => Math.hypot(t[0] - x, t[1] - z) < 2.2) || nearB(x, z) || !flat(x, z) || nb(x, z)) continue; best = [x, z]; break; }
        if (best) { G.position.set(best[0], D.levelAt(best[0], best[1]) + .1, best[1]); spots[trees.indexOf(G)] = best; } } return true; };
    { const iv = setInterval(() => { if (fix()) clearInterval(iv); }, 2000); }
    /* 정문 문주: 지붕 아래 앞·뒤 가장자리에 처지는 전구 줄(초록 가랜드 + 전구) — 문주 지붕 중심 = 회전교차로에서 진입로 따라 22m + 2.67m 옆 */
    { const Rr = [-92.8, 47.1], d = [.867, -.498], A = [.498, .867], g = [Rr[0] - d[0] * 22 + A[0] * 2.67, Rr[1] - d[1] * 22 + A[1] * 2.67], gy = 110 - 121, yb = gy + 4.98, P = [], C = [], gm = new T.MeshStandardMaterial({ color: 0x23502f, roughness: .9 }), sw = 10, half = 11.2;
      for (const sd of [-1, 1]) { const o = [g[0] + d[0] * 2.25 * sd, g[1] + d[1] * 2.25 * sd];
        for (let k = 0; k < sw; k++) { const pts = []; for (let j = 0; j <= 16; j++) { const u = j / 16, t = -half + (k + u) * 2 * half / sw, dr = Math.sin(u * Math.PI) * .42; pts.push(new T.Vector3(o[0] + A[0] * t, yb - dr, o[1] + A[1] * t)); }
          if (!PHONE) D.scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .055, 6), gm));
          for (let j = 0; j < 12; j++) { const q = pts[Math.round(j / 12 * 16)]; P.push(q.x, q.y - .05, q.z); C.push(...PAL[(j + k) % PAL.length]); } } }
      D.scene.add(bulbs(P, C, .16)); window.__xmasGate = g; }
    /* 단지 나무 전구: 우리 단지 안 나무마다 나선으로 감은 작은 전구(침엽수 원뿔 / 활엽수 둥근 수관) — 저녁 6시~아침 9시만 */
    { await wait(() => window.__treePts, 60); const TP = (window.__treePts || []).filter(t => inS(t[0], t[2])), per = PHONE ? 16 : 44, P = [], C = [];
      for (const t of TP) { const [x, y, z, r, ty] = t, c = (rnd() * 3) | 0, cc = c === 0 ? WARM : c === 1 ? [1, .85, .55] : null, turns = 4 + rnd() * 2, a0 = rnd() * 6.28;
        for (let i = 0; i < per; i++) { const u = i / per; let px, py, pz;
          if (ty === 2) { const h0 = y + .7, h1 = y + 1.5 + r * .62 * 3.3, rr = r * .62 * (1 - u * .95) + .07, a = a0 + u * turns * 6.283; px = x + Math.cos(a) * rr; py = h0 + (h1 - h0) * u; pz = z + Math.sin(a) * rr; }
          else { const th = (ty ? r * 1.1 : r * .9 + .8) + (PHONE ? 0 : Math.min(1.1, Math.max(0, 2.1 - (ty ? r * .95 : r * .75 + .8)))), cy = y + th + r * .95, ph = Math.acos(1 - 2 * (u * .84 + .08)), a = a0 + u * turns * 6.283, rr = r * 1.08 + .06; px = x + Math.cos(a) * Math.sin(ph) * rr; py = cy + Math.cos(ph) * rr * 1.15; /* 수관 자리·크기는 danji.html 활엽수 수관(중심 = 땅 + 줄기 th + 0.95r, 반지름 r, 높이 1.2r)과 같게 */ pz = z + Math.sin(a) * Math.sin(ph) * rr; }
          P.push(px, py, pz); C.push(...(cc || PAL[(i + c) % PAL.length])); } }
      const night = bulbs(P, C, .2, .55); D.scene.add(night); window.__xmasTrees = { n: TP.length, pts: night };
      const on = () => { const h = new Date().getHours(); night.visible = window.__xmasForce != null ? !!window.__xmasForce : (h >= 18 || h < 9); }; on(); setInterval(on, 30000); window.__xmasOn = on; }
  };
  go().catch(e => console.warn('xmas', e));
}
