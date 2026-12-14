/* 별명·채팅 거르기: 욕설은 ***로, 개인정보(전화·주민번호·계좌·이메일·링크·동호수)는 ●●●로 가림 */
const SEP = '[.,_\\-~!@*^0-9ㅡ]{0,2}';
const W = (s, not = '') => [...s].join(SEP) + not;
const BAD = new RegExp([
  W('시발', '(?![점표행생자역택매])'), W('씨발'), W('씨팔'), W('시팔'), W('쓰발'), W('ㅅㅂ'), W('ㅆㅂ'), W('병신'), W('븅신'), W('ㅂㅅ'), W('지랄'), W('ㅈㄹ'), W('개새끼'),
  W('새끼', '(?!\\s?(?:손|발|줄|고양|강아|오리|돼지|새))'), W('좆'), W('존나'), W('닥쳐'), W('엿먹어'), W('미친놈'), W('미친년'), W('썅'), W('니애미'), W('느금마'), W('섹스'), W('창녀'), W('걸레년'), W('강간'), W('fuck'), W('bitch'),
].join('|'), 'giu');
const PII = [
  /\d{6}\s?-?\s?[1-8]\d{6}/g, /* 주민등록번호 */
  /(?:\+?82|0)[\s.\-)]*1?\d{1,2}[\s.\-)]*\d{3,4}[\s.\-]*\d{4}/g, /* 전화번호 */
  /\d[\d\s\-]{8,}\d/g, /* 계좌·카드처럼 긴 숫자 */
  /[\w.+\-]+@[\w\-]+\.[\w.]+/g,
  /(?:https?:\/\/|www\.)\S+/gi, /\b[a-z0-9\-]+(?:\.[a-z0-9\-]+)*\.(?:com|net|org|kr|io|me|gg|ly|xyz|shop|site|link|app|co|tv)\b\S*/gi,
  /\d{3}\s*동\s*T?(?:\d{1,4}\s*호|\d{3,4}(?!\d))/gi, /\b1[0-2]\d\s*-\s*T?\d{3,4}\b/gi, /T?\d{3,4}\s*호(?![선점차])/gi, /* 동·호수 */
];
/* 보이지 않는 글자·글자 방향을 뒤집는 글자를 지움 */
const HIDE = [[0, 31], [127, 159], [173, 173], [8203, 8207], [8232, 8238], [8288, 8303], [12644, 12644], [65279, 65279]], seen = c => { const n = c.codePointAt(0); return !HIDE.some(([a, b]) => n >= a && n <= b); };
const plain = s => [...String(s).slice(0, 600).normalize('NFC')].filter(seen).join('').replace(/\p{M}{3,}/gu, '').replace(/\s+/g, ' ').trim();

export function cleanChat(raw) {
  const a = [...plain(raw)].slice(0, 100).join(''); let b = a;
  for (const r of PII) b = b.replace(r, '●●●');
  b = b.replace(BAD, '***');
  return { text: b, masked: a !== b };
}
const RESERVED = /관리자|운영자|관리소|관리사무소|경비실|분양사무|입주자대표|시스템|admin/i;
/* 쓸 수 있으면 별명, 아니면 null */
export function cleanName(raw) {
  const n = plain(raw).replace(/\s/g, '');
  if (!/^[가-힣a-zA-Z0-9]{2,8}$/.test(n) || /\d{4,}/.test(n) || /\d{3}동/.test(n) || /\d{3}호/.test(n) || RESERVED.test(n)) return null;
  BAD.lastIndex = 0; if (BAD.test(n)) { BAD.lastIndex = 0; return null; }
  return n;
}
