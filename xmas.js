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

  /* 크리스마스트리(높이 약 5.6m): 4단 짙은 초록 원뿔 + 줄기 + 빨간 받침 치마 + 금색 별 + 반짝 공 장식 + 나선 전구 + 선물 상자 */
  const xtree = (x, y, z, s = 1) => { const G = new T.Group(); G.position.set(x, y, z); G.scale.setScalar(s); G.rotation.y = rnd() * 6.28;
    const gm = new T.MeshStandardMaterial({ color: 0x1d4a2a, roughness: .85 }), tiers = [[2.0, 1.9, .95], [1.62, 1.7, 1.95], [1.22, 1.5, 2.85], [.8, 1.3, 3.65], [.42, 1.0, 4.35]];
    for (const [r, h, yc] of tiers) { const c = new T.Mesh(new T.ConeGeometry(r, h, PHONE ? 12 : 24, 1, true), gm); c.position.y = yc; c.castShadow = true; G.add(c); const b = new T.Mesh(new T.CircleGeometry(r, PHONE ? 12 : 24), gm); b.rotation.x = Math.PI / 2; b.position.y = yc - h / 2; G.add(b); }
    const tr = new T.Mesh(new T.CylinderGeometry(.16, .2, .5, 10), new T.MeshStandardMaterial({ color: 0x5a3b22, roughness: .9 })); tr.position.y = .25; G.add(tr);
    const sk = new T.Mesh(new T.CylinderGeometry(.55, .75, .32, 20), new T.MeshStandardMaterial({ color: 0xa31621, roughness: .6 })); sk.position.y = .16; G.add(sk);
    { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? .16 : .38; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
      const st = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 }), new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb81f, emissiveIntensity: 1.6, metalness: .5, roughness: .3 })); st.position.set(0, 5.18, -.04); G.add(st); }
    { const n = PHONE ? 26 : 60, im = new T.InstancedMesh(new T.SphereGeometry(.1, 12, 8), new T.MeshStandardMaterial({ metalness: .55, roughness: .22 }), n), m4 = new T.Matrix4(), cs = [0xc81d25, 0xe8b730, 0xd9dde3, 0x2856c8, 0xc81d25];
      for (let i = 0; i < n; i++) { const t = rnd(), yy = .35 + t * 4.3, rr = 2.0 * (1 - t * .86) * .93, a = rnd() * 6.28, s2 = .8 + rnd() * .5; m4.makeScale(s2, s2, s2).setPosition(Math.cos(a) * rr, yy - .45, Math.sin(a) * rr); im.setMatrixAt(i, m4); im.setColorAt(i, new T.Color(cs[i % cs.length])); } G.add(im); }
    { const P = [], C = [], n = PHONE ? 90 : 220; for (let i = 0; i < n; i++) { const t = i / n, yy = .2 + t * 4.55, rr = 2.0 * (1 - t * .88) + .04, a = t * Math.PI * 2 * 7.5; P.push(Math.cos(a) * rr, yy - .2, Math.sin(a) * rr); C.push(...PAL[i % PAL.length]); } G.add(bulbs(P, C, .12)); }
    { const gc = [0xc81d25, 0x2856c8, 0xe8b730, 0xf2f2f2]; for (let i = 0; i < 4; i++) { const w = .35 + rnd() * .2, b = new T.Mesh(new T.BoxGeometry(w, w * .8, w), new T.MeshStandardMaterial({ color: gc[i], roughness: .5 })), a = i / 4 * 6.28 + .4; b.position.set(Math.cos(a) * 1.15, w * .4, Math.sin(a) * 1.15); b.rotation.y = rnd() * 3; G.add(b);
      const rb = new T.Mesh(new T.BoxGeometry(w + .01, w * .8 + .01, .06), new T.MeshStandardMaterial({ color: i === 3 ? 0xc81d25 : 0xffe9a8, roughness: .4 })); rb.position.copy(b.position); rb.rotation.y = b.rotation.y; G.add(rb); } }
    D.scene.add(G); return G; };

  const go = async () => {
    await wait(() => window.__loaded && window.__play && D.scene && D.SITE);
    const S = D.SITE, inS = (x, z) => D.inPoly(S, x, z), PLAY = window.__play.filter(p => inS(p.x, p.z)), KID = PLAY.filter(p => /^(slide|swing|gym|horse)$/.test(p.k)), TC = D.TREEC || [];
    /* 놀이터: 우리 단지 놀이기구를 15m 안끼리 묶고, 묶음 가운데 둘레에서 놀이기구(2.6m)·나무(1.8m)와 안 겹치는 빈자리에 트리 */
    const cl = []; for (const p of KID) { let c = cl.find(c => Math.hypot(c.x - p.x, c.z - p.z) < 15); if (!c) cl.push(c = { x: p.x, z: p.z, n: 0, sx: 0, sz: 0, y: p.y, L: [] }); c.n++; c.sx += p.x; c.sz += p.z; c.x = c.sx / c.n; c.z = c.sz / c.n; c.y = Math.min(c.y, p.y); c.L.push(p); }
    const spots = [];
    for (const c of cl) { let best = null; for (let r = 3; r < 16 && !best; r += 1) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
        if (!inS(x, z) || PLAY.some(p => Math.hypot(p.x - x, p.z - z) < 4.6) || TC.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.8)) continue; best = [x, z]; break; }
      if (best) { spots.push(best); xtree(best[0], c.y, best[1], .85); } }
    window.__xmasSpots = spots;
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
