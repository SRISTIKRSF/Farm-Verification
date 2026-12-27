// The phone's own queue: everything in it arrives, whatever else happens at the same moment
const h=require('./harness.js'),{S}=h,D=require('./day.js'),sleep=h.sleep,g=h.get,V=process.env.VX||'next';
h.run(async()=>{await h.startEmu(D.seed());const a=await h.device('fcA',S.U.fc1,{keep:true,app:V});await a.open();await a.ready();await sleep(1500);
 // 1. a sheet changed again while its first change is being sent
 const r=await a.ev(async()=>{const id='HF00005';await loadForms(id);const w=ms=>new Promise(r=>setTimeout(r,ms)),bad=[];let n=0,armed=false,hits=0;
  const idle=async()=>{for(let i=0;i<600;i++){if(!(await idbGet('formWrites',id))&&!_formFlushState.tok)return;if(!_formFlushState.tok)await flushFormWrites();await w(5)}};
  // the change is stored at the very moment the queue opens its own row to take it off
  const T=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(s,m){if(armed&&m==='readwrite'&&String(s)==='formWrites'&&_formFlushState.tok){armed=false;hits++;FORMS_CACHE[id].enrol.tick='b'+n;const at=Date.now()+1;T.call(this,'formWrites','readwrite').objectStore('formWrites').put({key:id,farmerId:id,payload:_formsPayloadNow(id),kinds:['enrol'],at,pub:false})}return T.apply(this,arguments)};
  await idle();for(n=1;n<=20;n++){FORMS_CACHE[id].enrol.tick='a'+n;await _queueFormsRow(id,'enrol'.split());armed=true;await flushFormWrites();armed=false;await idle();const s=(await _serverValue('forms/'+id+'/enrol/tick')).val;if(s!=='b'+n)bad.push(n+':'+s)}
  IDBDatabase.prototype.transaction=T;return {n:n-1,hits,bad}});
 h.check('the last change of a sheet always arrives',r.hits===20&&!r.bad.length,r.hits+' of '+r.n+' tried, missing '+r.bad.length+' '+r.bad.slice(0,4));
 // 2. a farmer enrolled on the farm without signal, sent by the queue alone
 await a.net(false);const id=await D.enrol(a,'Queue Farmer','7000000077');await a.quit();await a.open();await sleep(4000);
 await a.ev(()=>{window.__s=saveDB;saveDB=async()=>false});await a.net(true);
 for(let i=0;i<12;i++){await a.ev(()=>flushOfflineWrites());await sleep(1000);const q=await a.ev(async()=>(await idbKeys('offlineWrites')).length);if(!q)break}
 const f=await g('haatFarmers/'+id);h.check('queue alone: farmer and visit arrive',f&&f.name==='Queue Farmer'&&(f.visits||[]).length===1&&f.stage==='verified'&&!!f.fcId,JSON.stringify(f&&{n:f.name,v:(f.visits||[]).length,s:f.stage}));
 // 3. then the ordinary save as well: nothing twice
 await a.ev(async()=>{saveDB=window.__s;await saveDB(true)});const q=await D.settle(a,25000);const z=await g('haatFarmers/'+id),fm=await g('forms/'+id);
 h.check('one visit, sheet and photo there',(z.visits||[]).length===1&&fm.enrol.claims.length===2&&/^https/.test(fm.enrol.photos.farm[0].url||''),(z.visits||[]).length);h.check('nothing left waiting',!q.offlineWrites&&!q.formWrites&&!q.photoQueue&&!q.pending,JSON.stringify(q));
 // 4. enrolled with signal: one visit, and an office decision made right after stays
 const i2=await D.enrol(a,'Online Farmer','7000000078');await D.settle(a,20000);await h.patch('haatFarmers/'+i2,{stage:'approved',status:'green',decisionAt:new Date().toISOString(),_u:Date.now()});await sleep(2500);await a.ev(()=>saveDB(true));await D.settle(a,10000);
 const y=await g('haatFarmers/'+i2);h.check('with signal: one visit, office decision kept',(y.visits||[]).length===1&&y.stage==='approved'&&y.status==='green',(y.visits||[]).length+' '+y.stage);
 console.log(D.bad(a))});
