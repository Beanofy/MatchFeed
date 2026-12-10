import {readFile as read,writeFile as write,mkdir} from 'node:fs/promises';
await mkdir('dist/server',{recursive:true});
const engine=await read('engine.mjs','utf8'),api=(await read('api.mjs','utf8')).split('\n').slice(1).join('\n');
const css=await read('style.css','utf8'),js=engine+'\nconst onlineRequest=null;\n'+(await read('client.js','utf8')).replace(/^import .*;$/gm,'');
const html=(await read('index.html','utf8')).replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="./client.js"></script>',()=>'<script type="module">'+js+'</script>');
const manifest = {
  id: '/', name: 'MatchFeed', short_name: 'MatchFeed', start_url: '/', scope: '/',
  display: 'standalone', background_color: '#f4f6f1', theme_color: '#111e19',
  icons: [192,512].map(size => ({
    src: '/icon-'+size+'.png', sizes: size+'x'+size, type: 'image/png', purpose: 'any maskable'
  }))
};
const icons = JSON.parse(await read('icons.json','utf8'));
function fetchPage(req,env) {
  const path=new URL(req.url).pathname;
  if(path.startsWith('/api/')) return api(req,env.DB);
  if(path==='/manifest.webmanifest') return new Response(JSON.stringify(manifest),{headers:{'Content-Type':'application/manifest+json'}});
  if(Object.hasOwn(icons,path)) return new Response(Uint8Array.from(atob(icons[path]),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/png'}});
  return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
}
await write('dist/server/index.js', [
  engine, api, 'const html='+JSON.stringify(html)+';',
  'const manifest='+JSON.stringify(manifest)+';', 'const icons='+JSON.stringify(icons)+';',
  'export default {fetch:'+fetchPage.toString()+'};'
].join('\n'));

