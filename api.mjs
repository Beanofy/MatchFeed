import {formats,settings,start,score,check,label} from './engine.mjs';
export async function api(req,db){
 const respond=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 try{
 const path=new URL(req.url).pathname.slice(5);
 if(req.method==='POST'&&path==='create'){
 const p=await req.json(),id=crypto.randomUUID(),key=crypto.randomUUID(),t={teams:[],matches:[],phase:'Registration',pools:[]};settings(t,p);
 await db.prepare('INSERT INTO rooms (id,secret,data,rev) VALUES (?,?,?,0)').bind(id,key,JSON.stringify(t)).run();return respond({id,key})
 }
 const row=await db.prepare('SELECT * FROM rooms WHERE id=?').bind(path).first();if(!row)return respond({error:'Tournament not found. Check the invite link.'},404);
 const t=JSON.parse(row.data);if(req.method==='GET')return respond({...t,rev:row.rev});
 check(req.method==='POST','Unsupported request.');const p=await req.json();
 if(p.op!=='join'&&req.headers.get('Authorization')!=='Bearer '+row.secret)return respond({error:'Only the host can make this change.'},403);
 if(p.rev!==row.rev)return respond({error:'Tournament updated. Review the latest details and try again.'},409);
 if(p.op==='join'||p.op==='team'){
 const team=label(p.team),player=label(p.player);const existing=p.op==='team'?t.teams.find(x=>x.id===p.id):null;
 check(p.op==='join'||existing,'Unknown team.');check(existing||t.phase==='Registration','Registration is closed.');
 check(!t.teams.some(x=>x!==existing&&x.team.toLowerCase()===team.toLowerCase()),'This team name is already registered.');
 if(existing)Object.assign(existing,{team,player});else{check(t.teams.length<64,'Tournament is full.');t.teams.push({id:t.teams.length+1,team,player})}
 }else if(p.op==='settings'){if(t.phase==='Registration')settings(t,p);else t.name=label(p.name)}
 else if(p.op==='start'){check(t.phase==='Registration','Tournament already started.');start(t)}
 else if(p.op==='score'){check(t.phase!=='Registration','Start the tournament first.');score(t,p)}
 else throw Error('Unknown action.');
 const result=await db.prepare('UPDATE rooms SET data=?,rev=rev+1 WHERE id=? AND rev=?').bind(JSON.stringify(t),path,row.rev).run();
 if(!result.meta.changes)return respond({error:'Another player just updated the tournament. Please try again.'},409);
 return respond({...t,rev:row.rev+1})
 }catch(e){return respond({error:e.message},400)}
}
