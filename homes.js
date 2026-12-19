/* 12-19 동·호 목록을 첫 화면과 로그인(우리 집 설정)이 함께 씀 */
/* 동·호배치도(분양 홈페이지) 기준: 라인별 [최저층, 최고층, 타입], 테라스층 T{층}: 라인 목록(모두 56T). 필로티·PIT층은 세대 없음 */
const A = '55A', B = '55B', C = '55C';
const L4 = (lo, hi, t = A) => ({ 1: [lo, hi, t], 2: [lo, hi, t], 3: [lo, hi, t], 4: [lo, hi, t] }), L2 = (lo, hi, t = A) => ({ 1: [lo, hi, t], 2: [lo, hi, t] });
export const UNITS = {
  101: { L: L4(1, 11) }, 102: { L: L4(1, 11) }, 103: { L: L2(1, 12) },
  104: { L: L4(1, 10), T: { 1: [1, 2, 3, 4] } }, 105: { L: L4(1, 10), T: { 1: [1, 2, 3, 4] } },
  106: { L: L2(1, 10) }, 107: { L: L2(1, 10) }, 108: { L: L2(1, 8), T: { 1: [1, 2] } },
  109: { L: { 1: [1, 10, A], 2: [1, 10, A], 3: [1, 10, B], 4: [2, 10, A] }, T: { 1: [1, 2] } },
  110: { L: { 1: [1, 9, A], 2: [1, 9, A], 3: [1, 13, B], 4: [2, 13, A] }, T: { 1: [1, 2] } },
  111: { L: { 1: [1, 10, C], 2: [1, 10, A], 3: [1, 13, B], 4: [2, 13, A] }, T: { 1: [2] } },
  112: { L: { 1: [1, 10, C], 2: [1, 10, A], 3: [1, 13, B], 4: [2, 13, A] }, T: { 1: [2], 2: [2] } },
  113: { L: { 1: [1, 12, C], 2: [2, 12, B], 3: [2, 14, A], 4: [1, 14, A] }, T: { 1: [1] } },
  114: { L: { 1: [2, 17, A], 2: [1, 17, A] } }, 115: { L: L4(1, 18) },
  116: { L: { 1: [4, 17, A], 2: [4, 17, A], 3: [3, 16, A], 4: [3, 16, A] } },
  117: { L: { 1: [2, 15, A], 2: [1, 15, A] } }, 118: { L: L2(1, 11) }, 119: { L: L4(1, 11) },
  120: { L: L2(1, 15), T: { 1: [1, 2] } }, 121: { L: L4(1, 15), T: { 1: [1, 2, 3, 4], 2: [1, 2, 3, 4] } },
  122: { L: L4(1, 10), T: { 1: [1, 2, 3, 4], 2: [1, 2, 3, 4] } },
};
export const PAGE = { '55A': '55a.html', '55B': '55b.html', '55C': '55c.html', '56T': '56t.html' };
const pad2 = n => String(n).padStart(2, '0');
/* 층 목록 [값, 이름] (위층부터, 테라스층은 아래) */
export function floorsOf(d) { const U = UNITS[d]; if (!U) return []; const ls = Object.values(U.L), mx = Math.max(...ls.map(v => v[1])), out = [];
  for (let f = mx; f >= 1; f--) if (ls.some(([lo, hi]) => f >= lo && f <= hi)) out.push([String(f), f + '층']);
  if (U.T) for (const k of Object.keys(U.T).sort((x, y) => y - x)) out.push(['T' + k, 'T' + k + '층(테라스)']); return out; }
/* 호 목록 [값, 이름, 타입] */
export function hosOf(d, f) { const U = UNITS[d], out = []; if (!U || !f) return out;
  if (f[0] === 'T') { for (const ln of U.T[f.slice(1)] || []) out.push([f + pad2(ln), f + pad2(ln) + '호', '56T']); }
  else for (const [ln, [lo, hi, t]] of Object.entries(U.L)) if (+f >= lo && +f <= hi) out.push([f + pad2(ln), f + pad2(ln) + '호', t]);
  return out; }
/* '101-301' → { d, ho, t, url } 또는 null */
export function homeInfo(v) { const m = String(v || '').match(/^(1\d\d)-(T?\d{3,4})$/); if (!m || !UNITS[m[1]]) return null;
  const h = hosOf(m[1], m[2].slice(0, -2)).find(x => x[0] === m[2]); return h ? { d: m[1], ho: m[2], t: h[2], url: PAGE[h[2]] + '?home=' + v } : null; }
