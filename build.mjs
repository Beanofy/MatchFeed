import {readFile as read,writeFile as write,mkdir} from 'node:fs/promises';
await mkdir('dist/server',{recursive:true});
const engine=await read('engine.mjs','utf8'),api=(await read('api.mjs','utf8')).split('\n').slice(1).join('\n');
const css=await read('style.css','utf8'),js=engine+'\n'+await read('client.js','utf8');
const html=(await read('index.html','utf8')).replace('/*APP_CSS*/',()=>css).replace('/*APP_JS*/',()=>js);
await write('dist/server/index.js',engine+'\n'+api+'\nconst html='+JSON.stringify(html)+';\nexport default {fetch(req,env){return new URL(req.url).pathname.startsWith("/api/")?api(req,env.DB):new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8"}})}}');

