const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,html=fs.readFileSync(path.join(__dirname,'index.html'));
const server=http.createServer((req,res)=>{if(req.url.startsWith('/healthz')){res.end('ok');return}
res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)});
const wss=new WebSocketServer({server,path:'/ws',maxPayload:512}),rooms=new Map();
const full=r=>!!(r.seats.w&&r.seats.b);
const push=r=>{for(const c of r.conns)if(c.readyState==1)c.send(JSON.stringify({t:'state',you:c.color,moves:r.moves,full:full(r)}))};
wss.on('connection',(ws,req)=>{const u=new URL(req.url,'http://x'),id=u.searchParams.get('room')||'',tok=u.searchParams.get('tok')||'',pref=u.searchParams.get('c');
if(!/^[a-z0-9]{3,12}$/.test(id)||tok.length<8||tok.length>40||(!rooms.has(id)&&rooms.size>5000))return ws.close();
let r=rooms.get(id);if(!r){r={seats:{w:null,b:null},conns:new Set(),moves:[],t:Date.now()};rooms.set(id,r)}
let c=r.seats.w===tok?'w':r.seats.b===tok?'b':null;
if(!c)for(const k of pref=='b'?['b','w']:['w','b'])if(!r.seats[k]){r.seats[k]=tok;c=k;break}
ws.color=c||'s';r.conns.add(ws);r.t=Date.now();push(r);
ws.on('message',d=>{try{const m=JSON.parse(d);if(m.t!='mv'||ws.color=='s'||!full(r)||r.moves.length>600)return;
if(!/^\d{1,2}-\d{1,2}$/.test(m.m))return;if(ws.color!=(r.moves.length%2?'b':'w'))return;r.moves.push(m.m);r.t=Date.now();push(r)}catch(e){}});
ws.on('close',()=>r.conns.delete(ws))});
setInterval(()=>{for(const[k,r]of rooms)if(!r.conns.size&&Date.now()-r.t>6*36e5)rooms.delete(k)},6e4);
server.listen(PORT,()=>console.log('Satranç sitesi: http://localhost:'+PORT));
