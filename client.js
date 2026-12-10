import { formats, table, bracketView } from './engine.mjs';
import { onlineRequest } from './pages-api.js';
const $=id=>document.getElementById(id), app=$('app'), dialog=$('dialog'), form=$('form');
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const info=['Groups feed into a knockout bracket.','One table, seeded playoffs and knockout rounds.','Home-and-away groups, then two-legged ties.','Every team plays every opponent.','A knockout bracket with a single final.','Set group count, qualifiers and return fixtures.'];
const icons=['♜','✦','✧','▤','⑂','⚙'];
const roomsKey=onlineRequest ? "matchfeed.online.rooms" : "rooms";
const id=new URLSearchParams(location.search).get('t'),saved=JSON.parse(localStorage[roomsKey]||'{}'),host=id&&saved[id]?.key;
let t,tab='Teams',submit,toastTimer;
function msg(s){$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3200)}
const btn=(name,act,cls='',v='')=>'<button class="'+cls+'" data-act="'+act+'" data-v="'+e(v)+'">'+e(name)+'</button>';
const hero=(k,h,p,actions)=>'<section class="hero"><div class="pitch"></div><span class="eyebrow">'+e(k)+'</span><h1>'+e(h)+'</h1><p>'+e(p)+'</p>'+actions+'</section>';
const title=s=>'<div class="section"><h2>'+e(s)+'</h2></div>';
function home(){app.innerHTML=hero('eFootball competition manager','Tournament hub','Create a competition, invite your squad and track every result.',btn('+ Create tournament','create','primary'))+title('Tournament formats')+'<div class="cards">'+formats.map((f,i)=>'<button class="card" data-act="create" data-v="'+i+'"><span class="glyph" aria-hidden="true">'+icons[i]+'</span><h3>'+e(f)+'</h3><p>'+info[i]+'</p></button>').join('')+'</div>'+title('Your tournaments')+'<div class="panel">'+(Object.entries(saved).reverse().map(([k,v])=>'<div class="row"><a class="name" href="?t='+encodeURIComponent(k)+'">'+e(v.name)+'</a></div>').join('')||'<p>Your hosted and recently opened tournaments will appear here.</p>')+'</div>'}
const teamName=n=>t.teams.find(x=>x.id===n)?.team||'Bye';
function standings(ids){return '<table><thead><tr>'+['#','Team','P','W','D','L','GF','GA','GD','Pts'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+table(t,ids).map((r,i)=>'<tr>'+[i+1,teamName(r.id),r.p,r.w,r.d,r.l,r.gf,r.ga,r.gf-r.ga,r.pts].map(x=>'<td>'+e(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
function renderBracket(){
  const rounds=bracketView(t);
  if(!rounds.length) return '<p>'+ (t.phase==='Registration'?'The draw opens when the knockout fixtures are set.':'The knockout draw opens once the qualifiers are decided.')+'</p>';
  function tie(card){
    const row=(id,i)=>'<div class="br-team'+(id!=null && id===card.winner?' advanced':'')+'"><span>'+e(id!=null?teamName(id):card.bye?'Bye':'To be decided')+'</span><b>'+(card.goals?.[i]??'–')+'</b></div>';
    const detail=card.bye?'Automatic advance':card.shootout?'Won on penalties':card.legs===2?'Aggregate · '+card.played+'/2 legs':'';
    return '<article class="tie">'+row(card.a,0)+row(card.b,1)+(detail?'<small>'+detail+'</small>':'')+'</article>';
  }
  return '<div class="draw" tabindex="0" aria-label="Knockout bracket">'+rounds.map((round,i)=>'<section class="round"><h3>'+e(round.title)+'</h3><div class="pairings">'+round.cards.map((card,j)=>'<div class="branch '+(i<rounds.length-1 && round.title!=='Playoffs'?(j%2?'lower':'upper'):'')+'">'+tie(card)+'</div>').join('')+'</div></section>').join('')+'</div>';
}
function room(){
 const previousDrawScroll=document.querySelector('.draw')?.scrollLeft || 0;
 const open=t.phase==='Registration', tabs=['Teams','Standings','Fixtures','Results'];
 if(t.format!=='League') tabs.push('Bracket');
 const acts=btn('Share invite link','invite','primary')+(open?btn('Register team','join'):'');
 let content='';
 if(tab==='Bracket') content=renderBracket();
 if(tab==='Teams')content=t.teams.map(x=>'<div class="line row"><div><strong>'+e(x.team)+'</strong><br><small>'+e(x.player)+'</small></div>'+(host?btn('Edit','team','',x.id):'')+'</div>').join('')||'<p>No teams yet. Register your team or share the invite link.</p>';
 if(tab==='Standings')content=open?'<p>The table opens when the host starts the tournament.</p>':t.format==='Knockout'?'<p>Follow the knockout rounds in Fixtures and Results.</p>':(t.pools.length?t.pools.map((p,i)=>'<h3>Group '+String.fromCharCode(65+i)+'</h3>'+standings(p)).join(''):standings())+'<small>Ranked by points, goal difference, goals scored, then registration order.</small>';
 if(['Fixtures','Results'].includes(tab))content=t.matches.filter(m=>Boolean(m.score)===(tab==='Results')).map(m=>'<article class="row"><span class="tag">'+e(m.stage)+(m.leg===2?' · Leg 2':'')+'</span><div class="fixture"><b>'+e(teamName(m.a))+'</b><span class="result">'+(m.score?m.score.join(' – '):'vs')+'</span><b>'+e(teamName(m.b))+'</b></div>'+(m.winner&&m.score?'<small>Shootout selection · '+e(teamName(m.winner))+'</small>':'')+'<div class="actions">'+(host?btn(m.score?'Edit score':'Enter score','score','',m.id):'')+(m.score?btn('Share scorecard','share','',m.id):'')+'</div></article>').join('')||'<p>'+(tab==='Results'?'Completed matches will appear here.':open?'Fixtures are generated when registration closes.':'All scheduled matches are complete.')+'</p>';
 app.innerHTML='<a class="crumb" href="./">Tournament hub</a>'+hero(t.format+' / '+t.phase,t.name,t.champion?'Champion · '+teamName(t.champion):t.teams.length+' registered teams',acts)+(host?'<div class="actions section">'+btn('Tournament settings','settings')+(open?btn('Start tournament','start'):'')+'</div>':'')+'<nav class="tabs">'+tabs.map(x=>btn(x,'tab',x===tab?'active':'',x)).join('')+'</nav><section class="panel">'+content+'</section>'
 const draw=document.querySelector('.draw'); if(draw) draw.scrollLeft=previousDrawScroll;
}
async function request(path,data){if(onlineRequest)return onlineRequest(path,data,host);const res=await fetch('/api/'+path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json','Authorization':host?'Bearer '+host:''},body:data?JSON.stringify(data):undefined,cache:'no-store'});const r=await res.json();if(!res.ok)throw Error(r.error||'Request failed');return r}
async function refresh(){const next=await request(id);if(!t||next.rev>t.rev){t=next;saved[id]={...saved[id],name:t.name};localStorage[roomsKey]=JSON.stringify(saved);room()}}
async function change(op,data){const rev=t.rev;try{t=await request(id,{...data,op,rev});room()}catch(err){await refresh();throw err}}
function modal(name,fields,action,fn){$('heading').textContent=name;$('fields').innerHTML=fields;$('error').textContent='';$('submit').textContent=action;submit=fn;dialog.showModal()}
function input(name,title,value='',type='text'){return '<label>'+e(title)+'<input required maxlength="60" '+(type==='number'?'inputmode="numeric" pattern="[0-9]*" min="0" max="99" ':'')+'type="'+type+'" name="'+name+'" value="'+e(value)+'"></label>'}
function select(name,title,values,value){return '<label>'+title+'<select name="'+name+'">'+values.map(([v,l])=>'<option value="'+e(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+e(l)+'</option>').join('')+'</select></label>'}
function setup(isEdit,initial){const v=isEdit?t:{name:'',format:formats[initial]||formats[0]};
 const rules=!isEdit||t.phase==='Registration';
 modal(isEdit?'Tournament settings':'Create tournament',input('name','Tournament name',v.name)+(rules?select('format','Format',formats.map(f=>[f,f]),v.format)+'<p class="muted" id="hint"></p><div id="custom">'+select('groups','Groups',[1,2,4,8].map(x=>[x,x]),v.groups||2)+select('qualify','Qualifiers per group',[1,2,4].map(x=>[x,x]),v.qualify||2)+'</div><div id="legs">'+select('double','League or group matches',[[0,'Play once'],[1,'Home and away']],+!!v.double)+'</div>':''),isEdit?'Save changes':'Create tournament',async p=>{p.double=p.double==='1';if(isEdit)return change('settings',p);const r=await request('create',p);saved[r.id]={key:r.key,name:p.name};localStorage[roomsKey]=JSON.stringify(saved);location.assign('?t='+r.id)});
 if(rules){const update=()=>{const f=form.elements.format.value;$('custom').hidden=f!=='Custom';$('legs').hidden=!['League','Custom'].includes(f);$('hint').textContent=info[formats.indexOf(f)]};form.elements.format.onchange=update;update()}
}
form.onsubmit=async ev=>{ev.preventDefault();$('submit').disabled=true;try{await submit(Object.fromEntries(new FormData(form)));dialog.close()}catch(err){$('error').textContent=err.message}finally{$('submit').disabled=false}};
async function share(m){
 const c=document.createElement('canvas');c.width=1080;c.height=1920;const g=c.getContext('2d');g.fillStyle='#123424';g.fillRect(0,0,1080,1920);g.strokeStyle='#315b3e';g.lineWidth=6;g.strokeRect(65,65,950,1790);g.beginPath();g.arc(540,960,265,0,Math.PI*2);g.stroke();g.textAlign='center';
 function line(s,y,size,color){g.font='bold '+size+'px Arial';g.fillStyle=color;g.fillText(s,540,y,920)}
 line('MATCHFEED',230,56,'#bffa70');line(t.name,475,75,'white');line(m.stage,575,45,'#bbcdbf');line(teamName(m.a),815,75,'white');line(m.score.join(' – '),1030,165,'#bffa70');line(teamName(m.b),1190,75,'white');line('FULL TIME',1550,48,'#bffa70');
 const blob=await new Promise(r=>c.toBlob(r)),file=new File([blob],'matchfeed-result.png',{type:'image/png'});if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
app.onclick=async ev=>{const b=ev.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,v=b.dataset.v;
 try{if(a==='create'||a==='settings')setup(a==='settings',Number(v));
 if(a==='invite'){
   if(navigator.share){
     try{await navigator.share({title:t.name+' · MatchFeed',url:location.href});return}
     catch(err){if(err.name==='AbortError')return}
   }
   try{await navigator.clipboard.writeText(location.href);msg('Invite link copied')}
   catch{modal('Tournament invite','<label>Copy this invite link<input readonly type="url" name="link" value="'+e(location.href)+'"></label>','Done',async()=>{});form.elements.link.select()}
 }
 if(a==='tab'){tab=v;room()}
 if(a==='team'||a==='join'){const x=t.teams.find(z=>z.id===+v)||{};modal(a==='team'?'Edit team':'Register your team',input('player','Player name',x.player)+input('team','Team name',x.team),a==='join'?'Register':'Save changes',p=>change(a,{...p,id:+v}))}
 if(a==='start')modal('Start tournament?','<p>Registration will close and fixtures will be generated for '+t.teams.length+' teams.</p>','Start tournament',async()=>{await change('start',{});tab='Fixtures';room()});
 if(a==='score'){const m=t.matches.find(z=>z.id===+v);modal('Match score','<p>'+e(m.stage)+'</p><div class="pair">'+input('a',teamName(m.a),m.score?.[0]??'','number')+input('b',teamName(m.b),m.score?.[1]??'','number')+'</div>'+(m.cup?select('winner','Shootout winner if tied on aggregate',[['','None'],[m.a,teamName(m.a)],[m.b,teamName(m.b)]],m.winner):'')+(m.score?'<small>Changing a qualifier clears results for any affected matchups.</small>':''),'Save score',p=>change('score',{id:m.id,score:[+p.a,+p.b],winner:p.winner?+p.winner:null}))}
 if(a==='share')await share(t.matches.find(z=>z.id===+v))
 }catch(err){if(err.name!=='AbortError')msg(err.message)}};
if(id){refresh().catch(err=>{app.textContent=err.message});setInterval(()=>{if(!dialog.open&&!document.hidden)refresh().catch(()=>{})},6000)}else home();

