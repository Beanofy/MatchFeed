export const formats = ['World Cup','Champions League','Classic Champions League','League','Knockout','Custom'];
export function check(ok,message){if(!ok)throw Error(message)}
export function label(s){check(typeof s==='string'&&s.trim().length>0&&s.trim().length<=60,'Enter a name between 1 and 60 characters.');return s.trim()}
export function settings(t,p){
 t.name=label(p.name);check(formats.includes(p.format),'Choose a format.');t.format=p.format;
 t.double=p.double===true;t.groups=Number(p.groups||2);t.qualify=Number(p.qualify||2);
 check([1,2,4,8].includes(t.groups)&&[1,2,4].includes(t.qualify),'Invalid custom rules.');
}
export function table(t,ids=t.teams.map(x=>x.id)){
 const rows=new Map(ids.map(id=>[id,{id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}]));
 for(const m of t.matches.filter(x=>!x.cup&&x.score&&rows.has(x.a)&&rows.has(x.b))){
 const [a,b]=[rows.get(m.a),rows.get(m.b)], [x,y]=m.score;
 for(const [r,g,f] of [[a,x,y],[b,y,x]]){r.p++;r.gf+=g;r.ga+=f;r.w+=+(g>f);r.d+=+(g===f);r.l+=+(g<f);r.pts+=g>f?3:g===f?1:0}
 }return [...rows.values()].sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.id-b.id)
}
function games(t,ids,group,twice,limit=Infinity){
 const ring=[...ids];if(ring.length%2)ring.push(null);
 const rounds=ring.length-1;
 for(let r=0;r<Math.min(rounds,limit);r++){for(let i=0;i<ring.length/2;i++){
 const a=ring[i],b=ring[ring.length-1-i];if(a===null||b===null)continue;
 add(t,a,b,group+' · MD '+(r+1),false);if(twice)add(t,b,a,group+' · MD '+(rounds+r+1),false)
 }ring.splice(1,0,ring.pop())}
}
function add(t,a,b,stage,cup,leg=1){const m={id:t.matches.length+1,a,b,stage,cup,leg,score:null};t.matches.push(m);return m}
function knockout(t,ids,title,legs){
 t.phase=title;t.ties=[];
 for(let i=0;i<ids.length;i+=2){const a=ids[i],b=ids[i+1];const pair={a,b,ids:[]};if(a!=null&&b!=null){pair.ids.push(add(t,a,b,title,true).id);if(legs)pair.ids.push(add(t,b,a,title,true,2).id)}t.ties.push(pair)}
}
function bracket(t,ids){
 if(ids.length===1){t.champion=ids[0];t.phase='Complete';return}
 let size=2;while(size<ids.length)size*=2;
 const padded=[];let j=0;for(let i=0;i<size/2;i++){padded.push(ids[j++]);padded.push(i<size-ids.length?null:ids[j++])}
 knockout(t,padded,size===2?'Final':size===4?'Semifinals':size===8?'Quarterfinals':'Round of '+size,size>2&&['Classic Champions League','Champions League'].includes(t.format))
}
export function start(t){
 const ids=t.teams.map(x=>x.id), n=ids.length;check(n>=2,'Register at least two teams.');
 t.matches=[];t.pools=[];t.ties=[];t.champion=null;t.phase='League stage';
 if(t.format==='Knockout'){bracket(t,ids);return}
 if(t.format==='Champions League'){check(n>=4&&n%2===0,'Champions League needs an even number of teams, at least four.');games(t,ids,'League',false,Math.min(8,n-1));return}
 if(t.format==='League'){games(t,ids,'League',t.double);return}
 const g=t.format==='Custom'?t.groups:Math.max(1,2**Math.floor(Math.log2(Math.max(1,n/4))));
 const q=t.format==='Custom'?t.qualify:2;check(n>=g*q&&Math.floor(n/g)>=2,'Register more teams or reduce the groups and qualifying places.');
 t.pools=Array.from({length:g},(_,i)=>ids.filter((_,j)=>j%g===i));
 t.phase='Group stage';t.pools.forEach((pool,i)=>games(t,pool,'Group '+String.fromCharCode(65+i),t.format==='Classic Champions League'||(t.format==='Custom'&&t.double)))
}
function advance(t){
 if(t.matches.some(m=>!m.score))return;
 if(t.ties.length){
 const winners=t.ties.map(z=>{if(!z.ids.length)return z.a??z.b;
 let diff=0;for(const id of z.ids){const m=t.matches[id-1];diff+=(m.score[0]-m.score[1])*(m.a===z.a?1:-1)}
 if(diff)return diff>0?z.a:z.b;const m=t.matches[z.ids.at(-1)-1];check(m.winner===z.a||m.winner===z.b,'Select the shootout winner for this tied knockout matchup.');return m.winner});
 if(t.phase==='Playoffs'){bracket(t,t.direct.flatMap((id,i)=>[id,winners[winners.length-1-i]]))}else bracket(t,winners);return}
 const rank=table(t).map(x=>x.id);
 if(t.format==='League'){t.champion=rank[0];t.phase='Complete';return}
 if(t.format==='Champions League'){let d=1;while(d*2<=rank.length/3)d*=2;t.direct=rank.slice(0,d);knockout(t,rank.slice(d,3*d),'Playoffs',true);return}
 const q=t.format==='Custom'?t.qualify:2;
 const seeds=t.pools.map(pool=>table(t,pool).slice(0,q).map(x=>x.id));
 const order=[];if(seeds.length===1)order.push(...seeds[0]);else for(let j=0;j<seeds.length;j+=2)for(let k=0;k<q;k++)order.push(seeds[j][k],seeds[j+1][q-1-k]);bracket(t,order)
}
export function score(t,p){
 const old=t.matches.map(m=>({...m}));check(old.some(m=>m.id===p.id),'Unknown fixture.');
 const input=old[p.id-1];check(Array.isArray(p.score)&&p.score.length===2&&p.score.every(x=>Number.isInteger(x)&&x>=0&&x<=99),'Enter two scores from 0 to 99.');
 input.score=p.score;input.winner=p.winner;
 start(t);
 for(let i=0;i<t.matches.length;i++){
 const m=t.matches[i],prev=old[i];if(!prev||m.a!==prev.a||m.b!==prev.b||m.stage!==prev.stage||!prev.score)continue;
 m.score=prev.score;m.winner=prev.winner;
 const tie=t.ties.find(z=>z.ids.at(-1)===m.id);
 if(tie&&tie.ids.every(id=>t.matches[id-1].score)){const diff=tie.ids.reduce((total,id)=>{const f=t.matches[id-1];return total+(f.score[0]-f.score[1])*(f.a===tie.a?1:-1)},0);check(diff!==0||[m.a,m.b].includes(m.winner),'Select a shootout winner when the knockout score is level.')}
 advance(t)
 }
}


/** Project the draw from the same seeds and round rules used to schedule fixtures. */
export function bracketView(room) {
  if (room.phase === 'Registration' || room.format === 'League') return [];
  const draw = { ...room };
  start(draw);
  function restoreScores() {
    for (const match of draw.matches) {
      const saved = room.matches[match.id - 1];
      if (saved) Object.assign(match, { score: saved.score, winner: saved.winner });
    }
  }
  restoreScores();
  if (!draw.ties.length) advance(draw);
  if (!draw.ties.length) return [];
  const rounds = [];
  function cards(ties) {
    return ties.map(({a,b,ids}) => {
      const games = ids.map(id => room.matches[id-1]).filter(Boolean);
      const played = games.filter(m => m.score);
      const goals = [0,0];
      for (const m of played) {
        const home = m.a === a ? 0 : 1;
        goals[home] += m.score[0];
        goals[1-home] += m.score[1];
      }
      const bye = !ids.length;
      const done = played.length === ids.length;
      const shootout = !bye && done && goals[0] === goals[1];
      const winner = bye ? a ?? b : !done ? null : shootout ? games.at(-1).winner : goals[0]>goals[1] ? a : b;
      return {a,b,goals:played.length ? goals : null,winner,bye,shootout,legs:ids.length,played:played.length};
    });
  }
  let first = cards(draw.ties);
  if (draw.phase === 'Playoffs') {
    rounds.push({title:'Playoffs',cards:first});
    first = draw.direct.map((a,i)=>({a,b:first[first.length-1-i].winner}));
  }
  let slots = first;
  while (slots.length) {
    const title = slots.length===1?'Final':slots.length===2?'Semifinals':slots.length===4?'Quarterfinals':'Round of '+slots.length*2;
    const matches = room.matches.filter(m=>m.cup && m.stage===title);
    const resolved = slots.map(slot=>{
      const ids = matches.filter(m=>(m.a===slot.a && m.b===slot.b)||(m.a===slot.b && m.b===slot.a)).map(m=>m.id);
      return ids.length ? cards([{...slot,ids}])[0] : slot;
    });
    rounds.push({title,cards:resolved});
    if(slots.length===1) break;
    slots=[];
    for(let i=0;i<resolved.length;i+=2) slots.push({a:resolved[i].winner,b:resolved[i+1].winner});
  }
  return rounds;
}
