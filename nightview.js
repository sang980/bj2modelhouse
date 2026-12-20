/* 12-20 사용자 '거실 뷰도 시간을 반영해줘. 밖에가 어두우면 야경으로':
   ① 집 화면을 열 때 한국 시각으로 해가 진 뒤(해 높이 -4도 아래)면 저녁으로 시작하고, 해가 지거나 뜨면 저절로 바꿈(낮·저녁 단추를 직접 누르면 그 뒤로는 손대지 않음)
   ② 저녁의 창밖 = 낮에 찍은 창밖 사진을 밤 사진으로 바꿈: 하늘은 별이 있는 밤하늘, 건물·나무·땅은 어둡게, 사진 속 건물 창(밝은 벽 위 어두운 네모)은 집마다 불을 켜거나 끔(약 45%) — 예전에는 낮 사진을 푸르게 어둡게만 했음 */
const LAT = 37.45, LNG = 127.13, RAD = Math.PI / 180, OB = RAD * 23.4397;
function sunAlt(ms) { const d = ms / 864e5 - .5 + 2440588 - 2451545, M = RAD * (357.5291 + .98560028 * d), C = RAD * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)), L = M + C + RAD * 102.9372 + Math.PI;
  const ra = Math.atan2(Math.sin(L) * Math.cos(OB), Math.cos(L)), dec = Math.asin(Math.sin(OB) * Math.sin(L)), phi = RAD * LAT, H = RAD * (280.16 + 360.9856235 * d) + RAD * LNG - ra;
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / RAD; }
export const isDark = (ms = Date.now()) => sunAlt(ms) < -4;

const FACES = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1]];
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const tick = () => new Promise(r => setTimeout(r, 0));

/* 낮 사진 한 면(img) → 밤 사진 캔버스(N×N). fi = 면 번호(FACES 순서) */
export async function nightFace(img, fi, N) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, N, N);
  const id = g.getImageData(0, 0, N, N), p = id.data, NN = N * N, F = FACES[fi], d = [F[0], F[1], F[2]], u = [F[3], F[4], F[5]], r = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const L = new Float32Array(NN), sky = new Uint8Array(NN), lm = new Uint8Array(NN);
  for (let i = 0, j = 0; i < NN; i++, j += 4) { const R = p[j], G = p[j + 1], B = p[j + 2]; L[i] = .3 * R + .59 * G + .11 * B; sky[i] = B > R + 18 && B > G + 2 && B > 105 ? 1 : 0; }
  /* 둘레 평균 밝기(적분 영상) — 밝은 벽 위 어두운 칸 = 창 */
  const W = N + 1, S = new Float64Array(W * W), K = Math.max(3, Math.round(N / 150));
  for (let y = 0; y < N; y++) { let row = 0; for (let x = 0; x < N; x++) { row += sky[y * N + x] ? 235 : L[y * N + x]; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + row; } }
  const mean = (x, y) => { const x0 = Math.max(0, x - K), x1 = Math.min(N, x + K + 1), y0 = Math.max(0, y - K), y1 = Math.min(N, y + K + 1); return (S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0]) / ((x1 - x0) * (y1 - y0)); };
  const win = new Int32Array(NN).fill(-1), M0 = new Uint8Array(NN), elv = y => { const yn = 1 - (y + .5) / N * 2; return (d[1] + u[1] * yn) / Math.hypot(1, yn); }; /* 면 가운데 줄 기준 대략의 높이각(창 걸러 내기용) */
  for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) { const i = y * N + x; if (sky[i]) continue; const j = i * 4, R = p[j], G = p[j + 1], B = p[j + 2], m = mean(x, y); const mx = Math.max(R, G, B), mn = Math.min(R, G, B); if ((m > 118 && L[i] < m * .74 && L[i] < 150 && R - B < 22 && !(G > R + 10 && G > B + 4)) || (mx - mn < 26 && B >= R - 4 && G <= Math.max(R, B) + 4 && L[i] > 45 && L[i] < 200)) if (fi !== 5 && elv(y) > -.5) M0[i] = 1; } /* 어두운 창(밝은 벽 위) 또는 회색·푸른 유리판(붉은·베이지 벽 위) */ if ((y & 127) === 127) await tick(); }
  /* 유리 속 커튼·반사 무늬로 한 창이 여러 조각으로 갈라지던 것 → 2~3칸 넓혀 이어 붙인 뒤 한 창 = 한 덩어리 */
  { const DL = Math.max(1, Math.round(N / 1024)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (sky[i]) continue; let hit = 0; for (let dy = -DL; dy <= DL && !hit; dy++) { const yy = y + dy; if (yy < 0 || yy >= N) continue; for (let dx = -DL; dx <= DL; dx++) { const xx = x + dx; if (xx >= 0 && xx < N && M0[yy * N + xx]) { hit = 1; break; } } } if (hit) win[i] = i; } }
  /* 붙은 창 칸끼리 한 덩어리(합치기·찾기) */
  const find = i => { while (win[i] !== i) { win[i] = win[win[i]]; i = win[i]; } return i; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (win[i] < 0) continue; if (x && win[i - 1] >= 0) { const a = find(i), b = find(i - 1); if (a !== b) win[a < b ? b : a] = a < b ? a : b; } if (y && win[i - N] >= 0) { const a = find(i), b = find(i - N); if (a !== b) win[a < b ? b : a] = a < b ? a : b; } }
  const cnt = new Map(); for (let i = 0; i < NN; i++) if (win[i] >= 0) { const k = find(i), x = i % N, y = i / N | 0, b = cnt.get(k); if (b) { b[0]++; if (x < b[1]) b[1] = x; if (x > b[2]) b[2] = x; if (y < b[3]) b[3] = y; if (y > b[4]) b[4] = y; } else cnt.set(k, [1, x, x, y, y]); }
  const big = NN / 400, lit = new Map(); for (const [k, [n, x0, x1, y0, y1]] of cnt) { const w = x1 - x0 + 1, h = y1 - y0 + 1; if (n < Math.max(4, (N / 300) ** 2) || n > big || w > N / 12 || h > N / 12 || n < w * h * .5 || Math.max(w / h, h / w) > 7) continue; /* 길·보도·지붕처럼 크거나 길쭉한 덩어리는 창이 아님 */ const hx = k % N, hy = k / N | 0, hr = hash(fi * 7919 + (hx * 64 / N | 0), hy * 64 / N | 0), h2 = hash(k, fi); if (hr < .45) lit.set(k, h2 < .2 ? [.95, .96, 1] : [1, .74 + .12 * h2, .46 + .14 * h2]); else lit.set(k, null); }
  /* 창은 네모 — 덩어리가 들쭉날쭉해도 그 덩어리를 감싼 네모 전체를 켜거나 끔 */
  const own = new Int32Array(NN).fill(-1); for (const [k] of lit) { const [, x0, x1, y0, y1] = cnt.get(k); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * N + x; if (!sky[i]) own[i] = k; } }
  const glowC = document.createElement('canvas'); glowC.width = glowC.height = N; const gg = glowC.getContext('2d'), gl = gg.createImageData(N, N), q = gl.data;
  for (let y = 0; y < N; y++) { const yn = 1 - (y + .5) / N * 2; for (let x = 0; x < N; x++) { const i = y * N + x, j = i * 4, xn = (x + .5) / N * 2 - 1, dx = d[0] + r[0] * xn + u[0] * yn, dy = d[1] + r[1] * xn + u[1] * yn, dz = d[2] + r[2] * xn + u[2] * yn, el = dy / Math.hypot(dx, dy, dz);
      let R, G, B; if (sky[i]) { const t = Math.min(1, Math.max(0, el / .55)), s = t * t * (3 - 2 * t); R = 38 + (6 - 38) * s; G = 36 + (10 - 36) * s; B = 62 + (30 - 62) * s; /* 지평선 쪽은 도시 불빛에 옅게 밝은 보랏빛, 위로 갈수록 짙은 남색 */ if (el > .12) { const az = Math.atan2(dz, dx), sx = Math.floor(az * 260), sy = Math.floor(Math.asin(el) * 260), hs = hash(sx, sy); if (hs > .9965) { const k2 = (.5 + .5 * hash(sy, sx)) * Math.min(1, (el - .12) * 4) * 150; R += k2; G += k2; B += k2 * 1.05; } } }
      else if (L[i] > 150 && p[j + 2] >= p[j] + 3 && el > .01) { const t = Math.min(1, Math.max(0, el / .55)), s = t * t * (3 - 2 * t), a = Math.min(1, (L[i] - 150) / 90); R = 38 + (6 - 38) * s + 10 * a; G = 36 + (10 - 36) * s + 10 * a; B = 62 + (30 - 62) * s + 13 * a; } /* 구름: 낮의 흰 구름 모양이 회색 종이처럼 떠 보이던 것 → 밤하늘 빛에 아주 옅게만 */
      else { const k = own[i], lc = k >= 0 ? lit.get(k) : undefined; if (lc) { const b = (.62 + .38 * hash(k, 77)) * (.8 + .2 * Math.min(1, L[i] / 150)); R = 255 * lc[0] * b; G = 255 * lc[1] * b; B = 255 * lc[2] * b; q[j] = R * .9; q[j + 1] = G * .75; q[j + 2] = B * .5; q[j + 3] = 255; lm[i] = 1; }
        else if (lc === null) { R = 10 + p[j] * .03; G = 13 + p[j + 1] * .03; B = 22 + p[j + 2] * .05; }
        else { const v = el < -.05 ? .1 : .13; R = p[j] * v * .8 + 4; G = p[j + 1] * v * .92 + 5; B = p[j + 2] * v * 1.25 + 10; } }
      p[j] = R; p[j + 1] = G; p[j + 2] = B; p[j + 3] = 255; } if ((y & 127) === 127) await tick(); }
  /* 불 켜진 창은 사진의 유리 반사 때문에 가는 줄로만 잡혀 작아 보임 → 둘레 한 칸(해상도에 맞춰)까지 넓힘 */
  for (let pass = 0, PS = Math.max(1, Math.round(N / 1024)); pass < PS; pass++) { const nm = lm.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (lm[i] || sky[i]) continue; const n = lm[i - 1] ? i - 1 : lm[i + 1] ? i + 1 : lm[i - N] ? i - N : lm[i + N] ? i + N : -1; if (n < 0) continue; const j = i * 4, k2 = n * 4; p[j] = p[k2] * .92; p[j + 1] = p[k2 + 1] * .92; p[j + 2] = p[k2 + 2] * .92; q[j] = q[k2]; q[j + 1] = q[k2 + 1]; q[j + 2] = q[k2 + 2]; q[j + 3] = 255; nm[i] = 1; } lm.set(nm); }
  g.putImageData(id, 0, 0);
  /* 불 켜진 창 둘레 은은한 빛 번짐(블러를 더해 그림) — 블러를 못 쓰는 브라우저는 번짐 없이 */
  if ('filter' in g) { gg.putImageData(gl, 0, 0); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.filter = 'blur(' + Math.max(1.5, N / 700) + 'px)'; g.drawImage(glowC, 0, 0); g.filter = 'blur(' + Math.max(4, N / 220) + 'px)'; g.globalAlpha = .35; g.drawImage(glowC, 0, 0); g.restore(); }
  return c; }

/* 집 화면에 붙임: o = { THREE, isTouch, eve: () => 지금 저녁인지, setTime: 'day'|'eve' => 바꿈 } */
export function initNight(o) {
  const { THREE } = o, made = new Map(); let on = false, busy = false, manual = false, lastDark = null;
  const seg = document.getElementById('timeSeg'); if (seg) seg.addEventListener('click', e => { if (e.isTrusted) manual = true; }, true);
  const faces = () => { const HS = window.__homeSky; return HS && HS.userData.fm && HS.userData.tex ? HS : null; };
  const N = i => Math.min(o.isTouch ? 1024 : i < 4 ? 2048 : 1024, 4096);
  async function build() { if (busy) return; busy = true; try { for (let k = 0; k < 6; k++) { const HS = faces(); if (!HS || !on) break; const t = HS.userData.tex[k], im = t && t.image; if (!im || !(im.width > 8) || (made.get(k) || {}).src === im) continue; const cv = await nightFace(im, k, Math.min(N(k), im.width)); if (!on || faces() !== HS) break; const old = made.get(k); const nt = new THREE.CanvasTexture(cv); nt.colorSpace = THREE.SRGBColorSpace; nt.anisotropy = t.anisotropy; nt.onUpdate = () => { nt.onUpdate = null; const c1 = document.createElement('canvas'); c1.width = c1.height = 1; nt.image = c1; }; /* 올린 뒤 캔버스 메모리는 놓아 줌 */ made.set(k, { src: im, tex: nt }); show(); if (old) setTimeout(() => old.tex.dispose(), 500); await tick(); } } catch (e) { console.warn('night', e); } busy = false; }
  function show() { const HS = faces(); if (!HS) return; HS.userData.fm.forEach((m, k) => { const n = made.get(k), mat = m.material; if (on && n) { if (mat.userData.day === undefined) mat.userData.day = mat.map; if (mat.userData.vis === undefined) mat.userData.vis = mat.visible; mat.map = n.tex; mat.visible = true; mat.color.set(0xffffff); m.children.forEach(c => { c.visible = false; }); /* 고화질 조각(낮 사진)은 밤엔 숨김 */ }
      else { if (mat.userData.day !== undefined) { mat.map = mat.userData.day; delete mat.userData.day; } if (mat.userData.vis !== undefined) { mat.visible = (m.userData.tn || 0) >= 4 ? false : mat.userData.vis; delete mat.userData.vis; } m.children.forEach(c => { c.visible = true; }); mat.color.set(on ? 0x3a4560 : 0xffffff); /* 밤 사진이 아직 없으면 예전처럼 어둡게 */ }
      if (mat.userData.c0) mat.userData.c0.copy(mat.color); mat.needsUpdate = true; }); }
  const set = eve => { on = !!eve; show(); if (on) build(); };
  setInterval(() => { if (on && !busy) { const HS = faces(); if (HS && HS.userData.tex.some((t, k) => t.image && t.image.width > 8 && (made.get(k) || {}).src !== t.image)) build(); } /* 더 선명한 낮 사진이 들어오면 밤 사진도 다시 */
    const dk = isDark(); if (!manual && dk !== lastDark) { lastDark = dk; if (dk !== o.eve()) o.setTime(dk ? 'eve' : 'day'); } }, 3000);
  lastDark = isDark(); if (lastDark && !o.eve()) o.setTime('eve'); if (o.eve()) set(true); /* 처음엔 아직 window.__night가 없어 setTime이 밤 사진을 못 부르므로 여기서 직접 */
  return { set, isDark }; }
