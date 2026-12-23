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
    const gm = new T.MeshStandardMaterial({ color: 0x10301a, roughness: .95 }), H = 4.9, R0 = 2.05, rAt = h => R0 * (1 - h / H) * .97 + .04, NT = PHONE ? 5 : 7, seg = PHONE ? 14 : 30;
    for (let k = 0; k < NT; k++) { const yb = .45 + k * (H - .9) / NT, yt = yb + (H - .45) / NT * 1.55, rb = rAt(yb - .45) * .82, geo = new T.ConeGeometry(rb, yt - yb, seg, 3, true), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), a = Math.atan2(vz, vx), t = .5 - vy / (yt - yb), w = 1 + .1 * Math.sin(a * 7 + k * 2.1) + .06 * Math.sin(a * 13 + k); p.setXYZ(i, vx * w, vy - (t > .9 ? .09 * (1 + Math.sin(a * 9 + k)) : 0), vz * w); }
      geo.computeVertexNormals(); const c = new T.Mesh(geo, gm); c.position.y = (yb + yt) / 2; c.castShadow = true; G.add(c); const b = new T.Mesh(new T.CircleGeometry(rb * .98, seg), gm); b.rotation.x = Math.PI / 2; b.position.y = yb + .02; G.add(b); }
    /* 12-21 사용자 '트리 퀄리티 업': 바깥 잔가지 끝이 옅은 민트색 다각형 조각(수정 같은)으로 보이던 것 → 침엽수 가지 그림(가는 줄기 + 양옆 바늘잎, 끝으로 갈수록 짧고 밝게)을 붙인 가지 판을 단마다 바깥·아래로 처지게 겹겹이(한 가지 = 십자 두 판), 안쪽 원뿔은 짙게 해 가지 사이가 깊어 보이게 */
    { const n = PHONE ? 450 : 1300, BT = xtree.bt || (xtree.bt = (() => { const W = PHONE ? 256 : 512, Hh = W / 2, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d'), r2 = hs(4411), my = Hh / 2;
        const ndl = (x, y, ang, len, t) => { const L2 = Math.floor(30 + 40 * t), G2 = Math.floor(70 + 70 * t), B2 = Math.floor(38 + 34 * t); g.strokeStyle = 'rgb(' + L2 + ',' + G2 + ',' + B2 + ')'; g.lineWidth = W / 300 + r2() * W / 500; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke(); };
        const twig = (x0, y0, x1, y1, w0, nl, sc) => { g.strokeStyle = '#4a3a22'; g.lineWidth = w0; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, ba = Math.atan2(uy, ux);
          for (let i = 0; i < nl; i++) { const u = i / nl, x = x0 + dx * u, y = y0 + dy * u, len = sc * (1 - u * .55) * (.8 + r2() * .4), t = .25 + .75 * u * u; for (const sd of [-1, 1]) ndl(x, y, ba + sd * (.85 + r2() * .35), len, Math.min(1, t + r2() * .15)); if (r2() < .5) ndl(x, y, ba + (r2() - .5) * .6, len * .7, t); } };
        g.lineCap = 'round'; for (let k = 0; k < 7; k++) { const x0 = W * (.12 + k * .11), sd = k % 2 ? 1 : -1, x1 = Math.min(W * .97, x0 + W * (.22 - k * .015)), y1 = my + sd * Hh * (.32 - k * .03); twig(x0, my, x1, y1, W / 260, 26, Hh * (.17 - k * .012)); }
        twig(W * .02, my, W * .99, my, W / 140, 90, Hh * .2);
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })());
      const geo = new T.PlaneGeometry(1, 1); geo.translate(.5, 0, 0); geo.rotateX(-Math.PI / 2);
      const im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ map: BT, alphaTest: .42, side: T.DoubleSide, roughness: .85 }), n * 2), m4 = new T.Matrix4(), q = new T.Quaternion(), qa = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), col = new T.Color(), YA = new T.Vector3(0, 1, 0), ZA = new T.Vector3(0, 0, 1), XA = new T.Vector3(1, 0, 0);
      for (let i = 0; i < n; i++) { const u = rnd(), h = .42 + (H - .5) * (1 - Math.sqrt(1 - u * .985)), a = rnd() * 6.283, R = rAt(h), L = R * (.7 + rnd() * .38) + .18, r0 = R * .22, dr = .18 + rnd() * .28 + .22 * (1 - h / H), wd = Math.min(.75, .28 + L * .32) * (.85 + rnd() * .3), roll = (rnd() - .5) * .5;
        col.setHSL(.33 + rnd() * .06, .35 + rnd() * .25, .42 + rnd() * .2);
        for (let j = 0; j < 2; j++) { q.setFromAxisAngle(YA, -a); qa.setFromAxisAngle(ZA, -dr); q.multiply(qa); qa.setFromAxisAngle(XA, roll + (j ? Math.PI / 2 : 0)); q.multiply(qa); v.set(Math.cos(a) * r0, h, Math.sin(a) * r0); sc.set(L, 1, j ? wd * .62 : wd); m4.compose(v, q, sc); im.setMatrixAt(i * 2 + j, m4); im.setColorAt(i * 2 + j, col); } }
      im.receiveShadow = true; G.add(im); }
    if (!PHONE) { const pts = []; for (let i = 0; i <= 160; i++) { const t = i / 160, h = .6 + t * (H - 1.1), a = t * 6.283 * 4.5; pts.push(new T.Vector3(Math.cos(a) * (rAt(h) + .07), h, Math.sin(a) * (rAt(h) + .07))); } G.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 400, .028, 6), new T.MeshStandardMaterial({ color: 0xffcf4a, metalness: .9, roughness: .25, emissive: 0x5a3a00, emissiveIntensity: .4 })));
      { const nb = 260, im = new T.InstancedMesh(new T.SphereGeometry(.026, 8, 6), new T.MeshStandardMaterial({ color: 0xb3121c, metalness: .3, roughness: .2 }), nb), m4 = new T.Matrix4(); for (let i = 0; i < nb; i++) { const t = i / nb, h = .9 + t * (H - 1.6), a = t * 6.283 * 3.5 + 1.9, rr = rAt(h) + .1; m4.makeTranslation(Math.cos(a) * rr, h - .04 - Math.abs(Math.sin(t * 6.283 * 3.5 * 2)) * .06, Math.sin(a) * rr); im.setMatrixAt(i, m4); } G.add(im); } /* 12-21: 빨간 구슬 줄(금색 반짝이 줄과 엇갈린 나선, 조금씩 처짐) */ }
    const tr = new T.Mesh(new T.CylinderGeometry(.16, .2, .55, 10), new T.MeshStandardMaterial({ color: 0x5a3b22, roughness: .9 })); tr.position.y = .27; G.add(tr);
    const sk = new T.Mesh(new T.CylinderGeometry(.6, .8, .34, 24), new T.MeshStandardMaterial({ color: 0xa31621, roughness: .55 })); sk.position.y = .17; G.add(sk);
    { const rim = new T.Mesh(new T.TorusGeometry(.6, .035, 6, 32), new T.MeshStandardMaterial({ color: 0xf4f1ea, roughness: .8 })); rim.rotation.x = Math.PI / 2; rim.position.y = .34; G.add(rim); }
    { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? .16 : .38; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      const st = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }), new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb81f, emissiveIntensity: 1.6, metalness: .5, roughness: .3 })); st.position.set(0, H + .3, -.04); G.add(st);
      const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,110,.9)'); gr.addColorStop(.3, 'rgba(255,200,90,.35)'); gr.addColorStop(1, 'rgba(255,200,90,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
      const sg = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(gc), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); sg.position.set(0, H + .3, 0); sg.scale.set(1.5, 1.5, 1); G.add(sg); } /* 12-21: 별 둘레 따뜻한 빛 번짐 */
    { const CP = [], n = PHONE ? 30 : 80, im = new T.InstancedMesh(new T.SphereGeometry(.1, 16, 10), new T.MeshStandardMaterial({ metalness: .75, roughness: .16 }), n), m4 = new T.Matrix4(), cs = [0xc81d25, 0xe8b730, 0xd9dde3, 0x1f3f9e, 0xc81d25, 0xe8b730];
      for (let i = 0; i < n; i++) { const h = .7 + rnd() * (H - 1.3), rr = rAt(h) + .03, a = rnd() * 6.28, s2 = (.75 + rnd() * .6) * (1.1 - h / H * .4); m4.makeScale(s2, s2, s2).setPosition(Math.cos(a) * rr, h - .12, Math.sin(a) * rr); im.setMatrixAt(i, m4); im.setColorAt(i, new T.Color(cs[i % cs.length])); CP.push([Math.cos(a) * rr, h - .12 + .1 * s2, Math.sin(a) * rr, s2]); } G.add(im);
      const cm = new T.InstancedMesh(new T.CylinderGeometry(.028, .03, .045, 10), new T.MeshStandardMaterial({ color: 0xd9b45a, metalness: 1, roughness: .3 }), n); CP.forEach(([x, y, z, s2], i) => { m4.makeScale(s2, s2, s2).setPosition(x, y + .01, z); cm.setMatrixAt(i, m4); }); G.add(cm); } /* 12-21: 공 장식 위 금속 꼭지 */
    { const P = [], C = [], n = PHONE ? 110 : 300; for (let i = 0; i < n; i++) { const t = i / n, h = .5 + t * (H - .7), rr = rAt(h) + .06, a = t * Math.PI * 2 * 8.5 + rnd() * .2; P.push(Math.cos(a) * rr, h - .05, Math.sin(a) * rr); C.push(...PAL[i % PAL.length]); } G.add(bulbs(P, C, .13, .15));
      const bm = new T.InstancedMesh(new T.SphereGeometry(.032, 8, 6), new T.MeshBasicMaterial({ toneMapped: false }), n), m4 = new T.Matrix4(), c3 = new T.Color(); for (let i = 0; i < n; i++) { m4.makeTranslation(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); bm.setMatrixAt(i, m4); c3.setRGB(C[i * 3] * 1.6, C[i * 3 + 1] * 1.6, C[i * 3 + 2] * 1.6); bm.setColorAt(i, c3); } G.add(bm); } /* 12-21: 낮에도 보이는 작은 전구 알 */
    { const gc = [0xc81d25, 0x1f3f9e, 0xe8b730, 0xf2f2f2, 0x2a7a3d]; for (let i = 0; i < 5; i++) { const w = .32 + rnd() * .22, b = new T.Mesh(new T.BoxGeometry(w, w * .8, w), new T.MeshStandardMaterial({ color: gc[i], roughness: .45 })), a = i / 5 * 6.28 + .4; b.position.set(Math.cos(a) * 1.2, w * .4, Math.sin(a) * 1.2); b.rotation.y = rnd() * 3; G.add(b);
      const rm = new T.MeshStandardMaterial({ color: i === 2 ? 0xc81d25 : 0xffe28a, roughness: .35, metalness: .3 }); for (const ry of [0, Math.PI / 2]) { const rb = new T.Mesh(new T.BoxGeometry(w + .012, w * .8 + .012, .05), rm); rb.position.copy(b.position); rb.rotation.y = b.rotation.y + ry; G.add(rb); } } }
    { /* 12-23 루프 R4 perf: 트리 한 그루가 가지 원뿔 7·바닥 원 7·선물 상자 5·리본 10·줄기·받침 등 따로따로 약 40번 그려지던 것 → 같은 재질 원뿔·원은 한 덩어리, 나머지 무광 부품(줄기·받침·테·상자·리본)은 꼭짓점 색으로 한 덩어리(그리기 약 30번↓/그루). 별(빛남)·금속 줄은 그대로 */
      const by = new Map(); for (const o of [...G.children]) { const m = o.material; if (!o.isMesh || o.isInstancedMesh || !m || !m.isMeshStandardMaterial || m.map || m.metalness >= .5 || (m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0)) continue; const k = m === gm ? 'g' : 'p'; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
      for (const [k, A] of by) { if (A.length < 2) continue; const P = [], N = [], C = [], v = new T.Vector3(), nm = new T.Matrix3(); let sh = false;
        for (const o of A) { o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, n = g.attributes.normal, c = o.material.color; nm.getNormalMatrix(o.matrix); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } if (o.castShadow) sh = true; G.remove(o); o.geometry.dispose(); }
        const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); mg.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (k === 'p') mg.setAttribute('color', new T.Float32BufferAttribute(C, 3));
        const me = new T.Mesh(mg, k === 'g' ? gm : new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); me.castShadow = sh; G.add(me); } }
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
    { const Rr = [-92.8, 47.1], d = [.867, -.498], A = [.498, .867], g = [Rr[0] - d[0] * 22 + A[0] * 2.67, Rr[1] - d[1] * 22 + A[1] * 2.67], gy = 110 - 121, yb = gy + 4.98, P = [], C = [], gm = new T.MeshStandardMaterial({ color: 0x23502f, roughness: .9 }), sw = 10, half = 11.2, TB = []; /* 12-23 루프 R6 perf: 처지는 가랜드 관 20개를 따로 그리던 것 → 한 덩어리 */
      for (const sd of [-1, 1]) { const o = [g[0] + d[0] * 2.25 * sd, g[1] + d[1] * 2.25 * sd];
        for (let k = 0; k < sw; k++) { const pts = []; for (let j = 0; j <= 16; j++) { const u = j / 16, t = -half + (k + u) * 2 * half / sw, dr = Math.sin(u * Math.PI) * .42; pts.push(new T.Vector3(o[0] + A[0] * t, yb - dr, o[1] + A[1] * t)); }
          if (!PHONE) TB.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, .055, 6));
          for (let j = 0; j < 12; j++) { const q = pts[Math.round(j / 12 * 16)]; P.push(q.x, q.y - .05, q.z); C.push(...PAL[(j + k) % PAL.length]); } } }
      if (TB.length) { const P2 = [], N2 = [], I2 = []; let o2 = 0; for (const t of TB) { const p = t.attributes.position.array, n = t.attributes.normal.array, ix = t.index.array; for (let i = 0; i < p.length; i++) { P2.push(p[i]); N2.push(n[i]); } for (let i = 0; i < ix.length; i++) I2.push(ix[i] + o2); o2 += p.length / 3; t.dispose(); }
        const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.Float32BufferAttribute(P2, 3)); mg.setAttribute('normal', new T.Float32BufferAttribute(N2, 3)); mg.setIndex(I2); D.scene.add(new T.Mesh(mg, gm)); }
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
