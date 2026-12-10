import http from 'node:http';
import {networkInterfaces} from 'node:os';
import {spawn} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from './dist/server/index.js';
export function database(path){
 const sql=new DatabaseSync(path);if(!sql.prepare("SELECT name FROM sqlite_master WHERE name='rooms'").get())sql.exec(readFileSync(new URL('./drizzle/0000_rooms.sql',import.meta.url),'utf8'));
 return {prepare(query){return {bind(...args){const s=sql.prepare(query);return {first:()=>s.get(...args),run:()=>({meta:s.run(...args)})}}}}}
}
if(process.argv[1]&&import.meta.url===(await import('node:url')).pathToFileURL(process.argv[1]).href){
 const DB=database('matchfeed.sqlite'),port=Number(process.env.PORT||4248);
 http.createServer(async(req,res)=>{try{const chunks=[];for await(const c of req)chunks.push(c);const r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined}),{DB});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}catch{res.writeHead(500);res.end('Server error')}}).listen(port,'0.0.0.0',()=>{
 const addresses=Object.values(networkInterfaces()).flat().filter(n=>n&&n.family==='IPv4'&&!n.internal).map(n=>n.address);
 const urls=(addresses.length?addresses:['127.0.0.1']).map(a=>'http://'+a+':'+port+'/');
 console.log('Open MatchFeed on this computer or the same Wi-Fi:',urls.join(' or '));
 if(process.env.MATCHFEED_OPEN==='1'&&process.platform==='win32')spawn('explorer.exe',[urls[0]],{windowsHide:true});
 });
}
