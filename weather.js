/* 12-19 사용자 '오늘의 단지 날씨': 단지 걷기에서 지금 실제 성남 날씨(무료 Open-Meteo, 15분마다)대로 비·눈·안개가 내림.
   비: 카메라 둘레에 빗줄기(선), 하늘·안개를 잿빛으로, 해를 어둡게, 뇌우면 가끔 번개. 눈: 흩날리는 눈송이, 걸으면 발자국이 남음(최근 260개).
   왼쪽 위 날씨 칩을 누르면 실제 → 맑음 → 비 → 눈 → 안개 순서로 미리 볼 수 있음. 걷기를 끝내면(매 프레임 tick이 안 오면) 모두 원래대로 */
const LAT = 37.46, LON = 127.13;
const API = 'https:' + '/' + '/api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON + '&current=temperature_2m,weather_code,precipitation,snowfall,cloud_cover,wind_speed_10m&timezone=Asia%2FSeoul';
const NAME = { clear: '맑음', cloud: '구름 조금', over: '흐림', fog: '안개', drizzle: '이슬비', rain: '비', shower: '소나기', snow: '눈', storm: '뇌우' };
const ICON = { clear: '☀️', cloud: '⛅', over: '☁️', fog: '🌫️', drizzle: '🌦️', rain: '🌧️', shower: '🌧️', snow: '❄️', storm: '⛈️' };
function kindOf(c) { if (c === 0) return 'clear'; if (c <= 2) return 'cloud'; if (c === 3) return 'over'; if (c === 45 || c === 48) return 'fog'; if (c >= 51 && c <= 57) return 'drizzle'; if ((c >= 61 && c <= 67)) return 'rain'; if (c >= 71 && c <= 77) return 'snow'; if (c >= 80 && c <= 82) return 'shower'; if (c === 85 || c === 86) return 'snow'; if (c >= 95) return 'storm'; return 'cloud'; }

export function initWeather(o) {
  /* o: { T, D, P, camera, isTouch, ground(x,z) } */
  const T = o.T, scene = o.D.scene, cam = o.camera, LO = o.isTouch || innerWidth < 760;
  const sky = o.D.sky && o.D.sky.material && o.D.sky.material.uniforms, sun = scene.children.find(q => q.isDirectionalLight && q.castShadow), renderer = o.D.renderer;
  let real = null, mode = 'real', cur = null, applied = null, last = 0, orig = null, flashT = 0, flashK = 0;

  /* 실제 날씨: 15분 캐시 */
  async function fetchReal() { try { const c = JSON.parse(localStorage.getItem('bjWx') || 'null'); if (c && Date.now() - c.at < 15 * 60e3) { real = c.w; return; } } catch (e) { }
    try { const r = await fetch(API), j = await r.json(), c = j.current; real = { k: kindOf(c.weather_code), t: Math.round(c.temperature_2m), p: c.precipitation || 0, s: c.snowfall || 0, w: c.wind_speed_10m || 0, cc: c.cloud_cover || 0 }; localStorage.setItem('bjWx', JSON.stringify({ at: Date.now(), w: real })); } catch (e) { console.warn('weather', e); if (!real) real = { k: 'clear', t: null, p: 0, w: 0, off: 1 }; } label(); }
  fetchReal(); setInterval(fetchReal, 15 * 60e3);

  /* 빗줄기 */
  const RN = LO ? 1300 : 4200, RB = 22, RH = 16, rp = new Float32Array(RN * 6), rv = new Float32Array(RN);
  for (let i = 0; i < RN; i++) { const x = (Math.random() * 2 - 1) * RB, y = Math.random() * RH, z = (Math.random() * 2 - 1) * RB; rp.set([x, y, z, x, y - .5, z], i * 6); rv[i] = 13 + Math.random() * 5; }
  const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
  const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: '#c9d4de', transparent: true, opacity: .42, depthWrite: false, fog: false })); rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 20; scene.add(rain);
  /* 눈송이 */
  const SN = LO ? 1500 : 4500, SB = 15, SH = 12, sp = new Float32Array(SN * 3), sv = new Float32Array(SN * 2);
  for (let i = 0; i < SN; i++) { sp.set([(Math.random() * 2 - 1) * SB, Math.random() * SH, (Math.random() * 2 - 1) * SB], i * 3); sv[i * 2] = .7 + Math.random() * .8; sv[i * 2 + 1] = Math.random() * 6.3; }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
  const fl = document.createElement('canvas'); fl.width = fl.height = 32; { const g = fl.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
  const ft = new T.CanvasTexture(fl); const snow = new T.Points(sg, new T.PointsMaterial({ map: ft, size: LO ? .2 : .17, sizeAttenuation: true, transparent: true, depthWrite: false, color: '#ffffff', fog: false })); snow.frustumCulled = false; snow.visible = false; snow.renderOrder = 20; scene.add(snow);
  /* 눈 발자국 */
  const FN = 260, fc = document.createElement('canvas'); fc.width = 32; fc.height = 64; { const g = fc.getContext('2d'); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(16, 22, 10, 17, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(16, 51, 8, 10, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(205,215,228,.9)'; g.beginPath(); g.ellipse(16, 22, 6, 12, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(16, 51, 5, 6, 0, 0, 7); g.fill(); }
  const fpg = new T.PlaneGeometry(.13, .27); fpg.rotateX(-Math.PI / 2);
  const feet = new T.InstancedMesh(fpg, new T.MeshBasicMaterial({ map: new T.CanvasTexture(fc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: '#e9eef5' }), FN); feet.count = 0; feet.frustumCulled = false; feet.visible = false; feet.renderOrder = 4; scene.add(feet);
  let fi = 0, fx = null, fz = null, side = 1; const fm = new T.Matrix4(), fq = new T.Quaternion(), fs = new T.Vector3(1, 1, 1), fv = new T.Vector3(), up = new T.Vector3(0, 1, 0);

  /* 날씨 칩 */
  const chip = document.createElement('button'); chip.type = 'button'; chip.id = 'wxChip'; chip.setAttribute('aria-label', '오늘의 단지 날씨 — 눌러서 다른 날씨 미리 보기');
  chip.style.cssText = 'position:fixed;left:12px;z-index:31;display:none;border:0;border-radius:999px;padding:7px 14px;background:rgba(255,255,255,.93);color:#223;font:600 13px "Noto Sans KR",system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.18);cursor:pointer;white-space:nowrap';
  document.body.append(chip);
  const ORDER = ['real', 'clear', 'rain', 'snow', 'fog'];
  chip.addEventListener('click', () => { mode = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length]; label(); });
  const want = () => mode === 'real' ? (real || { k: 'clear', t: null, p: 0, w: 0 }) : { k: mode, t: real ? real.t : null, p: mode === 'rain' ? 3 : 0, s: mode === 'snow' ? 1 : 0, w: real ? real.w : 2, pv: 1 };
  function label() { const w = want(); chip.textContent = (ICON[w.k] || '') + ' ' + (mode === 'real' ? (real && !real.off ? '지금 단지 날씨: ' : '단지 날씨: ') : '미리 보기: ') + NAME[w.k] + (w.t != null && mode === 'real' ? ' ' + w.t + '°C' : '') + '  ▸'; }
  label();

  /* 하늘·안개·햇빛 */
  const GREY = new T.Color('#a9b0b7'), SNOWC = new T.Color('#c9d0d8'), FOGC = new T.Color('#bfc5ca');
  function setLook(k) {
    if (!orig) orig = { top: sky && sky.top.value.clone(), mid: sky && sky.mid.value.clone(), bot: sky && sky.bot.value.clone(), fc: scene.fog && scene.fog.color.clone(), fd: scene.fog && scene.fog.density, si: sun ? sun.intensity : 0, ex: renderer.toneMappingExposure };
    const g = { clear: [0, 0, 1, 1], cloud: [.15, 0, .9, 1], over: [.55, .002, .62, .97], fog: [.75, .035, .55, .98], drizzle: [.6, .004, .55, .95], rain: [.72, .007, .45, .93], shower: [.65, .006, .5, .94], snow: [.62, .009, .6, 1.0], storm: [.85, .009, .35, .88] }[k] || [0, 0, 1, 1];
    const c = k === 'snow' ? SNOWC : k === 'fog' ? FOGC : GREY;
    if (sky) { sky.top.value.copy(orig.top).lerp(c, g[0]); sky.mid.value.copy(orig.mid).lerp(c, g[0]); sky.bot.value.copy(orig.bot).lerp(c, g[0] * .9); }
    if (scene.fog) { scene.fog.color.copy(orig.fc).lerp(c, Math.min(1, g[0] * 1.2)); if (scene.fog.density !== undefined) scene.fog.density = Math.max(orig.fd, g[1]); }
    if (sun) sun.intensity = orig.si * g[2]; renderer.toneMappingExposure = orig.ex * g[3]; }
  function unLook() { if (!orig) return; if (sky) { sky.top.value.copy(orig.top); sky.mid.value.copy(orig.mid); sky.bot.value.copy(orig.bot); } if (scene.fog) { scene.fog.color.copy(orig.fc); if (scene.fog.density !== undefined) scene.fog.density = orig.fd; } if (sun) sun.intensity = orig.si; renderer.toneMappingExposure = orig.ex; orig = null; }

  /* 걷기가 끝나면(tick이 안 오면) 모두 되돌림 */
  setInterval(() => { if (applied && performance.now() - last > 600) { unLook(); applied = null; rain.visible = snow.visible = feet.visible = false; chip.style.display = 'none'; } }, 300);

  function tick(dt) {
    last = performance.now(); dt = Math.min(dt || .016, .1);
    const w = want(), k = w.k, key = k + mode; if (applied !== key) { unLook(); setLook(k); applied = key; feet.visible = k === 'snow'; if (k !== 'snow') { feet.count = 0; fi = 0; } }
    chip.style.display = 'block'; chip.style.top = (LO ? 'calc(env(safe-area-inset-top, 0px) + 84px)' : '12px');
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, wind = Math.min(6, (w.w || 0) / 3.6) * .35;
    const isRain = k === 'rain' || k === 'drizzle' || k === 'shower' || k === 'storm', isSnow = k === 'snow';
    rain.visible = isRain; snow.visible = isSnow;
    if (isRain) { const dens = k === 'drizzle' ? .35 : w.p >= 4 || k === 'storm' ? 1 : w.p >= 1 ? .8 : .6, n = Math.floor(RN * dens); rg.setDrawRange(0, n * 2); rain.material.opacity = k === 'drizzle' ? .28 : .42;
      for (let i = 0; i < n; i++) { const j = i * 6; let y = rp[j + 1] - rv[i] * dt, x = rp[j] + wind * dt * 3, z = rp[j + 2];
        let rx = x - (cx - rain.position.x), rz = z - (cz - rain.position.z); if (y < -1 || rx > RB || rx < -RB || rz > RB || rz < -RB) { y = RH * (.7 + Math.random() * .3); x = (Math.random() * 2 - 1) * RB + cx - rain.position.x; z = (Math.random() * 2 - 1) * RB + cz - rain.position.z; }
        rp[j] = x; rp[j + 1] = y; rp[j + 2] = z; rp[j + 3] = x - wind * .06; rp[j + 4] = y - .55; rp[j + 5] = z; }
      rain.position.set(0, cy - 4, 0); rg.attributes.position.needsUpdate = true;
      if (k === 'storm') { flashT -= dt; if (flashT <= 0) { flashT = 7 + Math.random() * 14; flashK = 1; } if (flashK > 0) { flashK = Math.max(0, flashK - dt * 3.2); renderer.toneMappingExposure = orig.ex * (.88 + flashK * (Math.random() < .5 ? 1.4 : .5)); } } }
    if (isSnow) { const t = performance.now() / 1000; snow.position.set(0, cy - 4, 0);
      for (let i = 0; i < SN; i++) { const j = i * 3; let x = sp[j] + (Math.sin(t * .9 + sv[i * 2 + 1]) * .35 + wind) * dt, y = sp[j + 1] - sv[i * 2] * dt, z = sp[j + 2] + Math.cos(t * .7 + sv[i * 2 + 1]) * .3 * dt;
        const rx = x - cx, rz = z - cz; if (y < -1) { y = SH; x = (Math.random() * 2 - 1) * SB + cx; z = (Math.random() * 2 - 1) * SB + cz; } else if (rx > SB) x -= SB * 2; else if (rx < -SB) x += SB * 2; else if (rz > SB) z -= SB * 2; else if (rz < -SB) z += SB * 2;
        sp[j] = x; sp[j + 1] = y; sp[j + 2] = z; } sg.attributes.position.needsUpdate = true;
      /* 발자국: 캐릭터 발 자리(걷기 위치)를 0.55m 갈 때마다 왼발·오른발 번갈아 */
      const P = o.P, px = P.x, pz = P.z; if (fx === null) { fx = px; fz = pz; } const dx = px - fx, dz = pz - fz, d = Math.hypot(dx, dz);
      if (d > 3) { fx = px; fz = pz; } else if (d > .55) { const a = Math.atan2(dx, dz), sx = Math.cos(a) * .1 * side, sz = -Math.sin(a) * .1 * side, gx = px + sx, gz = pz + sz, gyv = o.ground(gx, gz);
        if (isFinite(gyv) && Math.abs(gyv - (P.y - 1.6)) < 1.2) { fq.setFromAxisAngle(up, a); fv.set(gx, gyv + .015, gz); fm.compose(fv, fq, fs); feet.setMatrixAt(fi, fm); fi = (fi + 1) % FN; feet.count = Math.max(feet.count, fi === 0 ? FN : fi); feet.instanceMatrix.needsUpdate = true; }
        side = -side; fx = px; fz = pz; } }
  }
  return { tick, get kind() { return want().k; }, set mode(v) { mode = v; label(); }, get mode() { return mode; }, get real() { return real; } };
}
