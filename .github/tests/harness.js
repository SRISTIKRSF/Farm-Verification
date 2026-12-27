// Test harness: made-up data only. Real service worker, kept profile, one local proxy per device.
// The proxy itself ANSWERS firebasedatabase.app and api.cloudinary.com locally and refuses every other host;
// it only ever opens connections to 127.0.0.1. It is in place before a browser or page exists.
const {chromium}=require('playwright'),net=require('net'),tls=require('tls'),http=require('http'),fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
for(const k of Object.keys(process.env))if(/proxy/i.test(k))delete process.env[k];
const T=__dirname,R=process.env.QA_ROOT,P0=+process.env.P0||22300,EMU=P0,NS='prakrutik-kheti-e9194-default-rtdb',ROOT='prakrutik_kheti',SITE='http://localhost:'+(P0+1);
const DB_HOST=NS+'.asia-southeast1.firebasedatabase.app';
const S=require('./seed.js'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const T0=Date.now(),clock=()=>((Date.now()-T0)/1000).toFixed(1);
function rq(method,p,body,auth){return new Promise((res,rej)=>{const u=new URL('http://127.0.0.1:'+EMU+p);u.searchParams.set('ns',NS);
  const h={};if(auth!==false)h.Authorization='Bearer '+(auth||'owner');
  const r=http.request(u,{method,headers:h,agent:false},x=>{const c=[];x.on('data',d=>c.push(d));x.on('end',()=>res({s:x.statusCode,t:Buffer.concat(c).toString('utf8')}))});r.on('error',rej);if(body!==undefined&&body!==null)r.write(typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body));r.end()})}
const get=async p=>JSON.parse((await rq('GET',`/${ROOT}/${p}.json`)).t);
const put=async(p,v)=>{const r=await rq('PUT',`/${ROOT}/${p}.json`,v);if(r.s!==200)throw new Error('put '+p+' '+r.s+r.t.slice(0,200))};
const patch=async(p,v)=>{const r=await rq('PATCH',`/${ROOT}/${p}.json`,v);if(r.s!==200)throw new Error('patch '+p+' '+r.s)};
let emu;
async function startEmu(db){
  const lg=path.join(R,'emu-'+P0+'.log');emu=cp.spawn('nice',['-n','3','java','-Xmx1g','-jar',path.join(R,'db.jar'),'--host','127.0.0.1','--port',String(EMU)],{stdio:['ignore',fs.openSync(lg,'w'),fs.openSync(lg,'a')],env:{...process.env,JAVA_TOOL_OPTIONS:''}});
  for(let i=0;i<120;i++){try{await rq('GET','/.json?shallow=true');break}catch(e){await sleep(250)}}
  const r=await rq('PUT','/.settings/rules.json',fs.readFileSync(path.join(R,'next/database.rules.json'),'utf8'));if(r.s!==200)throw new Error('rules '+r.t);
  for(const k of Object.keys(db))await put(k,db[k]);
}
const TYPES={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const ctxTLS=tls.createSecureContext({key:fs.readFileSync(R+'/pki/k.pem'),cert:fs.readFileSync(R+'/pki/c.pem')});
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt(u){const t=Math.floor(Date.now()/1000);return b64({alg:'none',type:'JWT'})+'.'+b64({iss:'https://securetoken.google.com/prakrutik-kheti-e9194',aud:'prakrutik-kheti-e9194',iat:t-10,exp:t+360000,auth_time:t-10,sub:u.uid,user_id:u.uid,email:u.email||undefined,firebase:{sign_in_provider:u.email?'password':'anonymous',identities:{}}})+'.'}
const sdk=f=>fs.readFileSync(path.join(R,'sdk/package',f),'utf8');
const devs=[],refused=[];let shared;
const LAUNCH=['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1','--ignore-certificate-errors','--disable-background-networking','--disable-component-update'];
let nextPort=P0+10;
async function device(name,user,o={}){
  const d={name,user,app:o.app||'prev',port:nextPort++,online:true,block:{},cloud:'ok',cloudDelay:0,uploads:[],n:{},log:[],reqs:[],paths:{},pages:[],socks:new Set(),dir:path.join(R,'profiles',P0+'-'+process.pid+'-'+name)};
  const add=(k,n)=>{d.n[k]=(d.n[k]||0)+n};d.add=add;
  const tok=d.tok=jwt(user);
  const stub=`(function(){var U=${JSON.stringify({uid:user.uid,email:user.email||null,isAnonymous:!user.email})};U.getIdToken=function(){return Promise.resolve(${JSON.stringify(tok)})};
   var a={currentUser:U,onAuthStateChanged:function(cb){setTimeout(function(){cb(U)},5);return function(){}},signInAnonymously:function(){return Promise.resolve({user:U})},signOut:function(){return Promise.resolve()},setPersistence:function(){return Promise.resolve()}};
   firebase.auth=function(){return a};firebase.auth.Auth={Persistence:{NONE:'none',LOCAL:'local'}};
   var oi=firebase.initializeApp;firebase.initializeApp=function(c,n){var app=oi.call(firebase,c,n);if(!n||n==='[DEFAULT]'){firebase.database().useEmulator('127.0.0.1',${EMU},{mockUserToken:${JSON.stringify(tok)}});}return app};})();`;
  const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
  // ---- what the "internet" answers on this device
  const web=http.createServer(async(q,s)=>{const c=[];for await(const x of q)c.push(x);const body=Buffer.concat(c),host=q.headers.host.split(':')[0],u=new URL('https://'+host+q.url);
    const send=(st,ty,b,h={})=>{b=Buffer.isBuffer(b)?b:Buffer.from(b);s.writeHead(st,{...cors,'content-type':ty,'content-length':b.length,...h});s.end(b)};
    if(q.method==='OPTIONS')return send(200,'text/plain','');
    if(host==='www.gstatic.com'&&u.pathname.includes('/firebasejs/')){const f=u.pathname.split('/').pop();add('sdk',1);return send(200,'application/javascript',f.includes('auth-compat')?stub:(f.includes('app-check')?'':sdk(f)),{'cache-control':'public, max-age=31536000'})}
    if(host==='unpkg.com')return send(200,u.pathname.endsWith('.css')?'text/css':'application/javascript','/* stand-in */');
    if(host===DB_HOST){const tk=u.searchParams.get('auth');u.searchParams.delete('auth');const r=await rq(q.method,u.pathname+u.search,body.length?body:null,tk||false);add('restN',1);add('restB',Buffer.byteLength(r.t));d.reqs.push(clock()+' '+q.method+' '+u.pathname.replace('/'+ROOT,'')+(u.searchParams.has('shallow')?'?shallow':'')+' '+r.s+' '+Buffer.byteLength(r.t));return send(r.s,'application/json',r.t)}
    if(host==='api.cloudinary.com'){const txt=body.toString('latin1');const m=/name="file"\r\n\r\n([\s\S]*?)\r\n--/.exec(txt);const h=crypto.createHash('md5').update(m?m[1]:txt).digest('hex').slice(0,8);
      const mode=typeof d.cloud==='function'?d.cloud(d.uploads.length):d.cloud;const rec={t:clock(),photo:h,tag:m?Buffer.from(m[1].slice(-16),'base64').toString('latin1').replace(/[^\w]/g,'').replace(/^x+/,''):'',mode,ver:d.ver||'?'};d.uploads.push(rec);
      if(typeof mode==='number')return send(mode,'application/json','{"error":{"message":"test"}}');
      const id='p_'+h+'_'+d.uploads.length;rec.id=id;if(d.cloudDelay)await sleep(d.cloudDelay);rec.answered=!s.destroyed&&!q.socket.destroyed;return send(200,'application/json',JSON.stringify({secure_url:'https://res.cloudinary.com/testcloud/image/upload/v1/sristi/'+id+'.jpg',public_id:'sristi/'+id,width:800,height:600,bytes:1000}))}
    if(host==='res.cloudinary.com')return send(200,'image/png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64'));
    send(404,'text/plain','')});
  // ---- the app's own address: whatever version is "published" for this device now (GitHub Pages headers)
  const serveApp=(q,s,p)=>{const f=path.join(R,d.app,decodeURIComponent(p.split('?')[0]).replace(/\/$/,'/index.html'));
    const src=d.appFor?path.join(R,d.appFor(p)||d.app,path.relative(path.join(R,d.app),f)):f;
    fs.readFile(src,(e,b)=>{if(e){s.writeHead(404);return s.end()}const et='"'+crypto.createHash('md5').update(b).digest('hex').slice(0,16)+'"';const h={'content-type':TYPES[path.extname(f)]||'application/octet-stream','cache-control':'max-age=600','etag':et,'access-control-allow-origin':'*'};
      add('appN',1);d.reqs.push(clock()+' APP '+p.split('?')[0]+' '+(d.appFor?'mix':d.app)+(q.headers['if-none-match']===et?' 304':' 200'));
      if(q.headers['if-none-match']===et){s.writeHead(304,h);return s.end()}add('appB',b.length);s.writeHead(200,{...h,'content-length':b.length});s.end(b)})};
  const px=d.px=http.createServer((q,s)=>{ // plain http through the proxy
    if(!d.online){q.socket.destroy();return}
    const u=new URL(q.url,'http://x');
    if(u.origin===SITE){if(d.block.app){q.socket.destroy();return}if(d.appDelay)return setTimeout(()=>serveApp(q,s,u.pathname),d.appDelay);return serveApp(q,s,u.pathname)}
    if(u.hostname==='127.0.0.1'&&+u.port===EMU){if(d.block.db){q.socket.destroy();return}const r=http.request(u,{method:q.method,headers:q.headers,agent:false},x=>{s.writeHead(x.statusCode,x.headers);x.on('data',b=>{add('dbDown',b.length);if(d.hold)(d.held=d.held||[]).push([s,b]);else s.write(b)});x.on('end',()=>{if(d.hold||(d.held||[]).some(y=>y[0]===s))(d.ends=d.ends||[]).push(s);else s.end()})});r.on('error',()=>s.destroy());q.pipe(r);return}
    refused.push(name+' '+u.host);s.writeHead(403);s.end()});
  px.on('connect',(q,sock)=>{sock.on('error',()=>{});if(!d.online){sock.destroy();return}const[h,p]=q.url.split(':');d.socks.add(sock);sock.on('close',()=>d.socks.delete(sock));
    if(h==='127.0.0.1'&&+p===EMU){if(d.block.db){sock.destroy();return}const e=net.connect(EMU,'127.0.0.1');e.on('error',()=>sock.destroy());sock.write('HTTP/1.1 200 OK\r\n\r\n');
      sock.on('data',b=>{add('dbUp',b.length);e.write(b)});e.on('data',b=>{add('dbDown',b.length);if(d.hold)(d.held=d.held||[]).push([sock,b]);else sock.write(b)});sock.on('close',()=>e.destroy());e.on('close',()=>sock.destroy());return}
    const known=h==='www.gstatic.com'||h==='unpkg.com'||h===DB_HOST||h==='api.cloudinary.com'||h==='res.cloudinary.com';
    if(!known){refused.push(name+' '+h);sock.end('HTTP/1.1 403 Forbidden\r\n\r\n');return}
    if((h===DB_HOST&&d.block.db)||(h==='api.cloudinary.com'&&d.block.cloud)){sock.destroy();return}
    sock.write('HTTP/1.1 200 OK\r\n\r\n');const t=new tls.TLSSocket(sock,{isServer:true,secureContext:ctxTLS});t.on('error',()=>{});web.emit('connection',t)});
  await new Promise(r=>px.listen(d.port,'127.0.0.1',r));
  const copts={viewport:o.vp||(user.role==='fc'||user.role==='mobilizer'?{width:400,height:800}:{width:1300,height:850}),proxy:{server:'http://127.0.0.1:'+d.port,bypass:'<-loopback>'},ignoreHTTPSErrors:true};
  d.launch=async()=>{ if(d.ctx)return;
    if(o.keep){d.ctx=await chromium.launchPersistentContext(d.dir,{...copts,args:LAUNCH,env:{...process.env}})}
    else{shared=shared||await chromium.launch({args:LAUNCH,env:{...process.env},proxy:{server:'http://127.0.0.1:9',bypass:'<-loopback>'}});d.ctx=await shared.newContext(copts)}
    await d.ctx.addInitScript(()=>{try{Object.defineProperty(Document.prototype,'visibilityState',{configurable:true,get:()=>'visible'});Object.defineProperty(Document.prototype,'hidden',{configurable:true,get:()=>false});document.addEventListener('visibilitychange',e=>e.stopImmediatePropagation(),true);window.addEventListener('blur',e=>e.stopImmediatePropagation(),true)}catch(e){}});
    // the sign-in itself is a stand-in: "keep me signed in" is written ONCE, on the very first opening
    if(user.role)await d.ctx.addInitScript(s=>{try{if(location.protocol.startsWith('http')&&!localStorage.getItem('__t_seeded')){localStorage.setItem('__t_seeded','1');localStorage.setItem('sristi_user_session_v1',JSON.stringify(s.s));localStorage.setItem('sristi_users_v1',JSON.stringify(s.u))}}catch(e){}},{u:S.USERS,s:{role:user.role,userId:user.fcCode||user.id,userName:user.name,sessKey:user.fcCode||('role-'+user.role),loginId:user.id,authVia:'firebase',authUid:user.uid,keepUntil:Date.now()+30*864e5}});
    if(o.init)await d.ctx.addInitScript(o.init);
    await d.ctx.setOffline(!d.online)};
  d.open=async(hash='#admin')=>{await d.launch();if(d.pg)await d.pg.close().catch(()=>{});for(const p of d.ctx.pages())if(d.first!==undefined)await p.close().catch(()=>{});d.first=1;
    d.pg=await d.ctx.newPage();const mine=d.pg;d.q=[];
    d.pg.on('framenavigated',f=>{if(f===mine.mainFrame()&&f.url().startsWith('http'))d.pages.push({t:clock(),url:f.url()})});
    d.pg.on('websocket',ws=>{let need=0,buf='';const by=()=>{if(buf.length<4000&&buf.includes('denied')){try{const o=JSON.parse(buf).d;const w=(d.writes||[]).filter(x=>x.r===o.r).pop();(d.denied=d.denied||[]).push(clock()+' '+(o.b.s||'')+' '+(w?w.t+' '+w.a+' '+w.p+' '+(w.a==='m'?Object.keys(w.d).join(' '):''):JSON.stringify(o).slice(0,200)))}catch(e){}}const m=/"p":"([^"]*)"/.exec(buf.slice(0,300));const k=m?m[1].replace(/^\/?prakrutik_kheti\/?/,'').split('/')[0]:'ctl';d.paths[k]=(d.paths[k]||0)+Buffer.byteLength(buf);buf=''};
      ws.on('framereceived',f=>{const p=String(f.payload);if(/^\d+$/.test(p)){need=+p;buf='';return}buf+=p;if(need>1){need--;return}need=0;by()});
      let sn=0,sb='';ws.on('framesent',f=>{const p=String(f.payload);if(/^\d+$/.test(p)&&+p>1){sn=+p;sb='';return}sb+=p;if(sn>1){sn--;return}sn=0;try{const o=JSON.parse(sb).d;if(o&&(o.a==='m'||o.a==='p'))(d.writes=d.writes||[]).push({r:o.r,t:clock(),ver:d.ver,a:o.a,p:o.b.p.replace(/^\/?prakrutik_kheti\/?/,''),d:o.b.d})}catch(e){}sb=''})});
    d.pg.on('console',m=>d.log.push(clock()+' '+m.type()+': '+m.text().slice(0,300)));d.pg.on('pageerror',e=>d.log.push(clock()+' PAGEERR '+e.message.slice(0,300)));d.pg.on('dialog',x=>{d.log.push(clock()+' DIALOG '+x.message().slice(0,200));x.accept().catch(()=>{})});
    if(d.poll)clearInterval(d.poll);d.poll=setInterval(()=>{mine.evaluate(()=>typeof APP_VERSION==='string'?APP_VERSION:null).then(v=>{if(v&&v!==d.ver){d.ver=v;(d.vers=d.vers||[]).push(clock()+' '+v)}}).catch(()=>{})},250);
    await d.pg.goto(SITE+'/index.html'+hash,{waitUntil:'domcontentloaded',timeout:60000});return d.pg};
  d.ev=async(f,a)=>{for(let i=0;;i++)try{return await d.pg.evaluate(f,a)}catch(e){if(i>4||!/context was destroyed|navigation|not defined/i.test(e.message))throw e;await sleep(1500)}};
  d.wait=async(f,a,ms=40000)=>{await d.pg.waitForFunction(f,a,{timeout:ms,polling:250})};
  d.net=async on=>{d.online=on;if(!on)for(const s of [...d.socks])s.destroy();if(d.ctx)await d.ctx.setOffline(!on)};
  d.cut=()=>{for(const s of [...d.socks])s.destroy()};
  d.release=()=>{d.hold=false;for(const[c,b]of(d.held||[]))try{c.write(b)}catch(e){}d.held=[];for(const s of (d.ends||[]))try{s.end()}catch(e){}d.ends=[]};
  d.closePage=async()=>{if(d.poll)clearInterval(d.poll);if(d.pg)await d.pg.close().catch(()=>{});d.pg=null};
  d.quit=async()=>{await d.closePage();if(d.ctx)await d.ctx.close().catch(()=>{});d.ctx=null;d.first=undefined};
  d.sw=()=>d.ev(async()=>{const r=await navigator.serviceWorker.getRegistration();return {caches:await caches.keys(),ctl:!!navigator.serviceWorker.controller,active:r&&r.active&&r.active.state,installing:!!(r&&(r.installing||r.waiting))}});
  d.ready=async()=>{await d.wait(()=>typeof _firstSnapshotMerged!=='undefined'&&_firstSnapshotMerged)};
  d.reset=()=>{d.n={};d.paths={};d.reqs=[];d.writes=[]};
  devs.push(d);return d}
async function stop(){for(const d of devs){try{await d.quit()}catch(e){}try{d.px.close();d.px.closeAllConnections()}catch(e){}}try{if(shared)await shared.close()}catch(e){}
  try{const kids=cp.spawnSync('pgrep',['-P',String(emu.pid)]).stdout.toString().split('\n').filter(Boolean);kids.forEach(k=>{try{process.kill(+k)}catch(e){}});process.kill(emu.pid)}catch(e){}
  console.log('hosts refused by the harness:',[...new Set(refused.map(x=>x.split(' ')[1]))].join(', ')||'none')}
let ok=0,bad=0;const check=(n,c,x)=>{c?ok++:bad++;console.log((c?'  ok   ':'  FAIL ')+n+(x!==undefined?'  ['+String(x).slice(0,300)+']':''))};
const run=f=>f().catch(e=>{bad++;console.error('CRASH',e.message.slice(0,600),e.stack.split('\n').slice(1,4).join('|'))}).finally(async()=>{await stop();console.log(`\n${ok} ok, ${bad} failed`);process.exit(bad?1:0)});
const ver=a=>/APP_VERSION = '(v\d+)'/.exec(fs.readFileSync(path.join(R,a,'index.html'),'utf8'))[1];
module.exports={ver,startEmu,device,get,put,patch,rq,sleep,check,run,clock,devs,S,SITE,refused,DB_HOST};
