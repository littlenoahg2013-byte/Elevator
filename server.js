// No dependencies: actions arrive by POST, state streams out over Server-Sent Events.
const http=require('http'), fs=require('fs'), path=require('path');
const game=require('./game'), C=require('./characters');
const root=__dirname;
const files={'/':'index.html','/client.js':'client.js','/models.js':'models.js'};
const port=process.env.PORT||3000;
http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x');
  if(u.pathname==='/events'){
    const token=u.searchParams.get('token')||'';
    if(!/^[\w-]{16,64}$/.test(token)) return res.writeHead(400).end();
    const p=game.join(token,u.searchParams.get('name'));
    if(p.res)p.res.end(); p.res=res;
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});
    req.on('close',()=>{if(p.res===res){p.res=null;p.gone=Date.now()/1000;p.input={};p.check=null}});
  } else if(u.pathname==='/action'&&req.method==='POST'){
    let body='';
    req.on('data',d=>{body+=d;if(body.length>500)req.destroy()});
    req.on('end',()=>{try{const a=JSON.parse(body),p=game.players.get(a.token);if(p)game.action(p,a)}catch{} res.writeHead(204).end()});
  } else if(u.pathname==='/characters'){res.end(JSON.stringify(C))}
  else if(Object.hasOwn(files,u.pathname)){
    res.setHeader('Content-Type',(u.pathname.endsWith('.js')?'text/javascript':'text/html')+'; charset=utf-8');
    fs.createReadStream(path.join(root,files[u.pathname])).pipe(res);
  } else res.writeHead(404).end();
}).listen(port,()=>console.log('ELEVATOR on http://localhost:'+port));
setInterval(()=>{game.tick(.05);for(const p of game.players.values())if(p.res)p.res.write(`data: ${JSON.stringify(game.view(p))}\n\n`)},50);
