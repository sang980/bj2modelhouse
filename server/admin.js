/* 관리 화면: 신고 확인, 내보내기·정지 풀기, 입장 코드. 글자는 모두 textContent로만 넣음 */
export const ADMIN = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>단지 걷기 관리</title>
<style>body{font:15px/1.5 system-ui,'Malgun Gothic',sans-serif;background:#f7f6f2;color:#22262d;max-width:820px;margin:0 auto;padding:20px}h1{font-size:21px}h2{font-size:16px;margin:26px 0 8px}.c{background:#fff;border:1px solid #dfddd6;border-radius:10px;padding:10px 14px;margin:8px 0}.r{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.r>b{flex:1;min-width:140px}button{font:600 13px/1 inherit;border:0;border-radius:8px;padding:9px 12px;background:#e4e3de;cursor:pointer}button.x{background:#a5392f;color:#fff}button.p{background:#35577d;color:#fff}input{font:inherit;padding:8px 10px;border:1px solid #b9b7b0;border-radius:8px}small{color:#5c626c}ul{margin:6px 0 0;padding-left:18px}</style>
<h1>단지 걷기 관리</h1><form id="f" class="r"><input id="k" type="password" placeholder="관리자 비밀번호" aria-label="관리자 비밀번호" autocomplete="current-password"><button class="p">들어가기</button><span id="s" role="status"></span></form><div id="v"></div>
<script>
const $=i=>document.getElementById(i),el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e},day=t=>new Date(t).toLocaleString('ko-KR');
const ERR={off:'관리 비밀번호(ADMIN_KEY)가 아직 없습니다. Cloudflare 설정에서 넣어 주세요.',key:'비밀번호가 맞지 않습니다.',wait:'여러 번 틀려 잠겼습니다. 1시간 뒤에 다시 해 주세요.'};
async function go(d){$('s').textContent='불러오는 중';let r;try{r=await(await fetch('/admin/api',{method:'POST',headers:{'X-Key':encodeURIComponent($('k').value)},body:JSON.stringify(d||{})})).json()}catch(e){$('s').textContent='연결하지 못했습니다.';return}if(r.err){$('s').textContent=(ERR[r.err]||r.err)+(r.left>0?' '+r.left+'번 더 틀리면 잠깁니다.':'');$('v').replaceChildren();return}$('s').textContent='지금 '+r.n+'명 / '+r.max+'명';draw(r)}
const btn=(t,c,f)=>{const b=el('button',t,c);b.type='button';b.onclick=f;return b};
const kick=q=>[btn('7일 내보내기','x',()=>confirm(q.n+' 님을 7일 동안 내보낼까요?')&&go({op:'ban',id:q.id,n:q.n,days:7})),btn('접속 주소까지 막기','x',()=>confirm('같은 인터넷을 쓰는 다른 주민도 막힐 수 있습니다. 막을까요?')&&go({op:'ban',id:q.id,n:q.n,days:7,ip:1}))];
function draw(r){const v=$('v');v.replaceChildren();const sec=(t,L,f,none)=>{v.append(el('h2',t));if(!L.length)v.append(el('small',none));L.forEach(q=>v.append(f(q)))};
const c=el('div',null,'c r'),i=el('input');i.value=r.code;i.placeholder='비우면 누구나 입장';c.append(el('b','입장 코드'),i,btn('저장','p',()=>go({op:'code',code:i.value})));v.append(el('h2','입장'),c);
sec('신고',r.rep,q=>{const d=el('div',null,'c'),h=el('div',null,'r');h.append(el('b',q.n+' · '+q.why),...kick(q),btn('확인 끝','',()=>go({op:'done',id:q.id})));d.append(h,el('small',day(q.at)));const u=el('ul');q.log.forEach(m=>u.append(el('li',m)));d.append(u);return d},'신고가 없습니다.');
sec('정지 중',r.off,q=>{const d=el('div',null,'c r');d.append(el('b',(q.n||'이름 없음')+' · '+(q.k.startsWith('mute')?'채팅 정지':q.k.startsWith('ban:ip')?'접속 주소 막음':'내보냄')+' · '+day(q.until)+'까지'),btn('풀기','',()=>go({op:'free',k:q.k})));return d},'정지된 사람이 없습니다.');
sec('지금 걷는 사람',r.now,q=>{const d=el('div',null,'c r');d.append(el('b',q.n),...kick(q));return d},'아무도 없습니다.');
sec('최근 채팅(하루만 보관)',r.chat,q=>el('div',day(q.at)+'  '+q.n+': '+q.m),'채팅이 없습니다.')}
$('f').onsubmit=e=>{e.preventDefault();go()};
</script></html>`;
