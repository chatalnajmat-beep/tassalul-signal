const R=/^[A-Z0-9]{5}$/,C={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS','cache-control':'no-store'};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json; charset=utf-8',...C}});
export default{async fetch(q,e){const u=new URL(q.url);if(q.method==='OPTIONS')return new Response(null,{headers:C});
if(u.pathname==='/health')return J({ok:true,ts:Date.now()});
if(u.pathname==='/ice'){const s=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];
const k=e.TURN_KEY_ID,t=e.TURN_KEY_API_TOKEN;
if(k&&t){try{const r=await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${k}/credentials/generate`,{method:'POST',headers:{authorization:`Bearer ${t}`,'content-type':'application/json'},body:JSON.stringify({ttl:86400})});
if(r.ok){const j=await r.json(),x=j&&j.iceServers;if(x&&x.urls)s.unshift({urls:x.urls,username:x.username,credential:x.credential})}}catch(_){}}return J({iceServers:s,turn:!!(k&&t)})}
const m=u.pathname.match(/^\/room\/([A-Za-z0-9]{5})$/);if(!m)return J({t:'error',msg:'unknown path'},404);
const code=m[1].toUpperCase();if(!R.test(code))return J({t:'error',msg:'bad code'},400);
return e.ROOM.get(e.ROOM.idFromName(code)).fetch(q)}}
export class Room{constructor(s,e){this.state=s;this.env=e}
async fetch(q){const u=new URL(q.url);
if(q.headers.get('Upgrade')!=='websocket')return J({t:'ready',code:u.pathname.slice(6),peers:this.state.getWebSockets().length});
const role=u.searchParams.get('role')==='host'?'host':'guest',live=this.state.getWebSockets();
const taken=live.some(w=>{try{return(w.deserializeAttachment()||{}).role===role}catch(_){return false}});
const[cv,sv]=Object.values(new WebSocketPair());this.state.acceptWebSocket(sv);
if(taken||live.length>=2){try{sv.send(JSON.stringify({t:'full'}));sv.close(4001,'full')}catch(_){ }return new Response(null,{status:101,webSocket:cv})}
sv.serializeAttachment({role,at:Date.now()});sv.send(JSON.stringify({t:'ready',code:u.pathname.slice(6),role,peers:live.length}));
for(const w of live){try{w.send(JSON.stringify({t:'peer',role}))}catch(_){}}
if(live.length){try{sv.send(JSON.stringify({t:'peer',role:'existing'}))}catch(_){}}
return new Response(null,{status:101,webSocket:cv})}
async webSocketMessage(ws,msg){for(const o of this.state.getWebSockets()){if(o===ws)continue;try{o.send(msg)}catch(_){}}}
async webSocketClose(ws,c,r){for(const o of this.state.getWebSockets()){if(o===ws)continue;try{o.send(JSON.stringify({t:'bye'}))}catch(_){}}try{ws.close(c===1006?1000:c,r||'bye')}catch(_){}}
async webSocketError(ws){await this.webSocketClose(ws,1011,'error')}}
