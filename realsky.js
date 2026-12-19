/* 12-19 사용자: 단지 조감도에 실제 시간과 실제 날씨 — 지금 성남 시각의 해 높이·방향으로 햇빛과 그림자를 돌리고, 하늘을 낮·노을·밤으로 바꿈.
   날씨는 무료 Open-Meteo(걷기의 '오늘의 단지 날씨'와 같은 15분 저장값)로 흐림·비·눈·안개면 하늘을 잿빛으로, 구름을 늘림.
   밤에는 데스크톱의 '저녁' 보기(불 켜진 창·가로등·별)를 함께 켬. 아래 보기 줄의 시계 단추로 끄면 원래의 맑은 낮.
   걷는 동안에는 바꾸지 않음(걷기의 날씨·저녁 단추가 그대로 이어받음). 창밖 촬영(?cap)·다른 화면 안(iframe)에서는 쓰지 않음 */
const LAT = 37.4514, LNG = 127.1432, RAD = Math.PI / 180, OB = RAD * 23.4397;
const API = 'https:' + '/' + '/api.open-meteo.com/v1/forecast?latitude=37.46&longitude=127.13&current=temperature_2m,weather_code,precipitation,snowfall,cloud_cover,wind_speed_10m&timezone=Asia%2FSeoul';
const NAME = { clear: '맑음', cloud: '구름 조금', over: '흐림', fog: '안개', drizzle: '이슬비', rain: '비', shower: '소나기', snow: '눈', storm: '뇌우' };
const ICON = { clear: '☀️', cloud: '⛅', over: '☁️', fog: '🌫️', drizzle: '🌦️', rain: '🌧️', shower: '🌧️', snow: '❄️', storm: '⛈️' };
function kindOf(c) { if (c === 0) return 'clear'; if (c <= 2) return 'cloud'; if (c === 3) return 'over'; if (c === 45 || c === 48) return 'fog'; if (c >= 51 && c <= 57) return 'drizzle'; if (c >= 61 && c <= 67) return 'rain'; if (c >= 71 && c <= 77) return 'snow'; if (c >= 80 && c <= 82) return 'shower'; if (c === 85 || c === 86) return 'snow'; if (c >= 95) return 'storm'; return 'cloud'; }

/* 해 위치(고도·방위, 도) */
function sunNow(ms) { const d = ms / 864e5 - .5 + 2440588 - 2451545, M = RAD * (357.5291 + .98560028 * d), C = RAD * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)), L = M + C + RAD * 102.9372 + Math.PI;
  const ra = Math.atan2(Math.sin(L) * Math.cos(OB), Math.cos(L)), dec = Math.asin(Math.sin(OB) * Math.sin(L)), phi = RAD * LAT, H = RAD * (280.16 + 360.9856235 * d) + RAD * LNG - ra;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  return { alt: alt / RAD, brg: ((az / RAD + 180) % 360 + 360) % 360 }; }
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const kst = ms => { const t = new Date(ms + 9 * 3600e3), h = t.getUTCHours(), m = t.getUTCMinutes(); return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + String(m).padStart(2, '0'); };

export function initRealSky() {
  const D = window.__danji, Lg = window.__lights; if (!D || !Lg || window.__realSky) return window.__realSky;
  const T = D.sky.material.uniforms.top.value.constructor, { scene, renderer, sky } = D, { sun, hemi, fill, SUN } = Lg, U = sky.material.uniforms;
  const C = v => new T(v);
  const DEF = { top: U.top.value.clone(), mid: U.mid.value.clone(), bot: U.bot.value.clone(), fog: scene.fog.color.clone(), hc: hemi.color.clone(), hg: hemi.groundColor.clone(), hi: hemi.intensity, sc: sun.color.clone(), si: sun.intensity, fi: fill.intensity, ex: renderer.toneMappingExposure, dir: SUN.clone() };
  const GOLD = { top: C('#3d5d9e'), mid: C('#e3b58e'), bot: C('#f0b27e'), sc: C('#ffb57a'), hc: C('#d9c2b4') };
  const NIGHT = { top: C('#050915'), mid: C('#0e1530'), bot: C('#1f2541'), hc: C('#55658f'), hg: C('#1e1d22'), sc: C('#aebfe6') };
  const GREY = C('#a9b0b7'), SNOWC = C('#c9d0d8'), FOGC = C('#bfc5ca');
  const WXG = { clear: [0, 0, 1, 1], cloud: [.15, 0, .9, 1], over: [.55, .002, .62, .97], fog: [.75, .035, .55, .98], drizzle: [.6, .004, .55, .95], rain: [.72, .007, .45, .93], shower: [.65, .006, .5, .94], snow: [.62, .009, .6, 1], storm: [.85, .009, .35, .88] };
  /* 구름 양: 하늘 셰이더의 구름 문턱을 날씨에 따라 낮춤(맑음 0 → 흐림·비 1) */
  U.wxc = { value: 0 }; U.wxd = { value: 0 };
  sky.material.fragmentShader = 'uniform float wxc, wxd;\n' + sky.material.fragmentShader.replace('float cov = .55', 'float cov = .55 - wxc * .42').replace('c = mix(c, cc, cl * .96);', 'cc = mix(cc, cc * .62, wxd); c = mix(c, cc, cl * .96);'); sky.material.needsUpdate = true;

  let on = true, wx = null, auto = false, last = null, walk = false;
  try { if (localStorage.getItem('bjRealSky') === '0') on = false; } catch (e) { }
  async function fetchWx() { try { const c = JSON.parse(localStorage.getItem('bjWx') || 'null'); if (c && Date.now() - c.at < 15 * 60e3) { wx = c.w; label(); return; } } catch (e) { }
    try { const r = await fetch(API), j = await r.json(), c = j.current; wx = { k: kindOf(c.weather_code), t: Math.round(c.temperature_2m), p: c.precipitation || 0, s: c.snowfall || 0, w: c.wind_speed_10m || 0, cc: c.cloud_cover || 0 }; localStorage.setItem('bjWx', JSON.stringify({ at: Date.now(), w: wx })); } catch (e) { console.warn('realsky weather', e); } label(); }

  /* 보기 줄 단추 */
  const b = document.createElement('button'); b.type = 'button'; b.id = 'rtSky'; b.title = '실제 시간·날씨 하늘 켜기/끄기';
  const env = document.getElementById('eve') || document.getElementById('env'); if (env) env.after(b); else { b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:30'; document.body.append(b); }
  function label() { const k = wx && wx.k; b.textContent = on ? '🕒 ' + kst(Date.now()) + (k ? ' · ' + ICON[k] + ' ' + NAME[k] + (wx.t != null ? ' ' + wx.t + '°' : '') : '') : '🕒 실제 시간'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  const eveBtn = () => document.getElementById('eve');
  const setEve = v => { const e = eveBtn(); if (e && !!window.__eve !== v && (e.getAttribute('aria-pressed') === 'true') !== v) e.click(); };
  function restore() { U.top.value.copy(DEF.top); U.mid.value.copy(DEF.mid); U.bot.value.copy(DEF.bot); scene.fog.color.copy(DEF.fog); scene.background = DEF.fog.clone(); hemi.color.copy(DEF.hc); hemi.groundColor.copy(DEF.hg); hemi.intensity = DEF.hi; sun.color.copy(DEF.sc); sun.intensity = DEF.si; fill.intensity = DEF.fi; renderer.toneMappingExposure = DEF.ex; U.wxc.value = U.wxd.value = 0; aim(DEF.dir); }
  let lastDir = null;
  function aim(dir) { if (lastDir && lastDir.angleTo(dir) < .003) return; SUN.copy(dir); sun.position.copy(sun.target.position).addScaledVector(SUN, 700); sun.updateMatrixWorld(); sun.shadow.needsUpdate = true; lastDir = dir.clone(); }
  b.addEventListener('click', () => { on = !on; try { localStorage.setItem('bjRealSky', on ? '1' : '0'); } catch (e) { } if (!on) { if (auto) setEve(false); auto = false; restore(); } label(); b.blur(); });
  /* 사용자가 '저녁'을 직접 누르면 그 순간 원래 낮빛으로 되돌려 저녁 보기가 깨끗한 값을 기억하게 하고, 실제 시간은 끔 */
  addEventListener('click', e => { const t = e.target; if (on && t && t.id === 'eve' && !setEve.busy) { on = false; auto = false; restore(); label(); } }, true);

  function apply() {
    const now = Date.now(), s = sunNow(now), alt = s.alt, d = sm(-7, 7, alt), g = alt > -7 ? 1 - sm(3, 24, alt) : 0, night = alt < -4;
    const ea = Math.max(alt, 12) * RAD, br = s.brg * RAD, dir = (lastDir ? lastDir.clone() : DEF.dir.clone()).set(Math.sin(br) * Math.cos(ea), Math.sin(ea), -Math.cos(br) * Math.cos(ea)).normalize();
    if (night) { const mb = (s.brg + 180) * RAD, me = 35 * RAD; dir.set(Math.sin(mb) * Math.cos(me), Math.sin(me), -Math.cos(mb) * Math.cos(me)).normalize(); }
    if (night !== auto) { if (eveBtn()) { setEve.busy = 1; if (night && !window.__eve) restore(); setEve(night); setEve.busy = 0; } auto = night; return; }
    const K = (a, day, gold, nt) => a.copy(day).lerp(gold, g * d).lerp(nt, 1 - d);
    K(U.top.value, DEF.top, GOLD.top, NIGHT.top); K(U.mid.value, DEF.mid, GOLD.mid, NIGHT.mid); K(U.bot.value, DEF.bot, GOLD.bot, NIGHT.bot);
    hemi.color.copy(DEF.hc).lerp(GOLD.hc, g * d * .6).lerp(NIGHT.hc, 1 - d); hemi.groundColor.copy(DEF.hg).lerp(NIGHT.hg, 1 - d); hemi.intensity = DEF.hi * (.3 + .7 * d);
    sun.color.copy(DEF.sc).lerp(GOLD.sc, g).lerp(NIGHT.sc, 1 - d); sun.intensity = DEF.si * (d * (1 - .45 * g)) + (1 - d) * .32; fill.intensity = DEF.fi * (.15 + .85 * d); renderer.toneMappingExposure = DEF.ex * (.82 + .18 * d);
    /* 날씨 */
    const k = wx ? wx.k : 'clear', w = WXG[k] || WXG.clear, c = k === 'snow' ? SNOWC : k === 'fog' ? FOGC : GREY, gw = w[0] * (.35 + .65 * d);
    U.top.value.lerp(c.clone().multiplyScalar(.15 + .85 * d), gw); U.mid.value.lerp(c.clone().multiplyScalar(.15 + .85 * d), gw); U.bot.value.lerp(c.clone().multiplyScalar(.2 + .8 * d), gw * .9);
    sun.intensity *= w[2]; renderer.toneMappingExposure *= w[3]; U.wxc.value = k === 'clear' ? 0 : k === 'cloud' ? .35 : 1; U.wxd.value = ({ over: .3, fog: .2, drizzle: .45, rain: .6, shower: .55, snow: .2, storm: .8 })[k] || 0;
    scene.fog.color.copy(U.bot.value); scene.background = scene.fog.color.clone(); if (w[1]) scene.fog.density = Math.max(scene.fog.density, w[1] * .25);
    aim(dir); last = { alt, brg: s.brg, k, night };
  }
  let lab = 0; const loop = () => { requestAnimationFrame(loop); const wk = !!window.__walkOn; if (wk !== walk) { walk = wk; b.style.display = wk ? 'none' : ''; } if (!on || wk || !window.__loaded) return; if (!window.__eve || auto) apply(); if (performance.now() - lab > 30e3) { lab = performance.now(); label(); } };
  fetchWx(); setInterval(fetchWx, 15 * 60e3); label(); requestAnimationFrame(loop);
  return window.__realSky = { get on() { return on; }, get state() { return last; }, sunNow, set wx(v) { wx = v; label(); } };
}
