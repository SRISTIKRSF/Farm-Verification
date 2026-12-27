// a coordinator's day: every kind of offline save, a half-filled form, waiting photos, photos the photo service refused
const h=require('./harness.js'),{S}=h,F=require('./flows.js'),sleep=h.sleep;
const queues=d=>d.ev(async()=>{const o={};for(const s of ['photoQueue','formWrites','offlineWrites','pendingEnrolments','offlineWritesHeld'])o[s]=(await idbAll(s).catch(()=>[])).length;o.pending=pendingSyncCount();o.gaveUp=(await idbAll('photoQueue')).filter(x=>(x.tries||0)>=8).length;return o});
const snapshotOfWork=d=>d.ev(async()=>{const strip=r=>{r=JSON.parse(JSON.stringify(r));return r};const out={};for(const s of ['photoQueue','formWrites','offlineWrites','pendingEnrolments'])out[s]=(await idbAll(s)).map(strip).sort((a,b)=>JSON.stringify(a.key||a.photoId||a.id)<JSON.stringify(b.key||b.photoId||b.id)?-1:1);
  out.drafts=localStorage.getItem('sristi_fv_drafts_v1');out.session=!!localStorage.getItem('sristi_user_session_v1');out.pendingLS=Object.keys(localStorage).filter(k=>/pend|sync/i.test(k)).sort().map(k=>k+':'+localStorage.getItem(k).length);return out});
const settle=async(d,ms=45000)=>{const t=Date.now();let q;while(Date.now()-t<ms){await d.ev(()=>{window._fcPumpNow&&window._fcPumpNow()}).catch(()=>{});await sleep(2500);q=await queues(d);if(!q.photoQueue&&!q.formWrites&&!q.offlineWrites&&!q.pending)break}return q};
async function enrol(d,name,phone){ // the real form's two messages, sent from inside the real form
  await d.ev(()=>openEnrollmentForm());await sleep(3000);const el=await d.pg.$('#enrollFrame');const fr=await el.contentFrame();
  await fr.evaluate(({name,phone,D,ph})=>{parent.postMessage({type:'kisan-haat-enrollment',farmer:{name,mobile:phone,village:'New village',taluka:'Taluka 1',district:D,land:2,claims:[]}},'*');setTimeout(()=>parent.postMessage({type:'kisan-haat-full',data:{claims:[{id:'farmer_name',answer:name},{id:'q1',answer:'x'}],photos:{farm:[{name:'e.jpg',data:ph}]},_submittedAt:new Date().toISOString()}},'*'),2500);setTimeout(()=>parent.postMessage({type:'kisan-haat-done'},'*'),6500)},{name,phone,D:S.D[0],ph:F.PNG+Buffer.from('ENROL0').toString('base64')});
  await sleep(9500);return d.ev(()=>window._lastNewHaatId)}
async function convVisit(d,id,note,o={}){
  await d.ev(i=>openConvScoreModal(i),id);await sleep(700);
  await d.ev(()=>{document.querySelector('[data-aset="A1"][data-av="no"]').click();document.querySelector('[data-aset="A2"][data-av="no"]').click()});
  await d.ev(({note,ph})=>{document.getElementById('vsNotes').value=note;const a=document.getElementById('scoreModal')||document;const el=document.querySelector('[data-cf]');
    const c=[...document.querySelectorAll('input[type=number]')];c.forEach((x,i)=>{x.value=i?1:2;x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}))});
    if(ph)window._vsPhotosCapture.push({name:'c.jpg',type:'image/jpeg',data:ph})},{note,ph:o.photo?F.PNG+Buffer.from(o.photo).toString('base64'):null});
  await d.ev(()=>document.getElementById('scoreSave').click());await sleep(o.wait||6000)}
async function halfForm(d,id,text){ // types into the real verification form, then the phone goes in the pocket
  await d.ev(i=>openVerificationForm(i),id);let fr;for(let i=0;i<100;i++){const el=await d.pg.$('#verifyFrame');const f=el&&await el.contentFrame().catch(()=>null);if(f&&await f.evaluate(()=>document.querySelectorAll('textarea').length>0).catch(()=>false)){fr=f;break}await sleep(250)}await sleep(3000);
  const n=await fr.evaluate(t=>{const el=[...document.querySelectorAll('textarea')];el.forEach((x,i)=>{x.value=t+' '+i;x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}))});return el.length},text);
  await sleep(4000);return n}
const seed=()=>{const db=S.build(30,20);db.haatFarmers.HF00005.fcId='FC001';return db};
// photos given up: done with internet while the photo service answers "limit reached"
async function gaveUp(d,id='HF00025'){d.cloud=420;await F.verify(d,id,{tag:'GIVE',date:S.day(0),photos:2});for(let i=0;i<9;i++)await d.ev(()=>flushPhotoQueue());await sleep(1500);d.cloud='ok';
  // half a day passes, so the photos are due for their next try
  await d.ev(async()=>{for(const x of await idbAll('photoQueue'))if(x.triedAt){x.triedAt-=13*36e5;await idbPut('photoQueue',x)}});return queues(d)}
async function offlineDay(d){
  await F.verify(d,'HF00005',{tag:'AAA',date:S.day(1),photos:2});
  await F.verify(d,'HF00020',{tag:'RE',date:S.day(0),photos:1});
  await d.ev(async()=>{const f=DB.haatFarmers.find(x=>x.id==='HF00010');f.village='Phone village';markLocalTouch&&markLocalTouch('haatFarmers','HF00010');await saveDB(true)});
  await convVisit(d,'CF00005','CONV note',{photo:'CONV0'});
  await d.ev(async()=>{const f=DB.convFarmers.find(x=>x.id==='CF00010');f.notes='offline note';f.land=77;await saveDB(true)});
  await d.ev(async()=>{DB.verificationPlans=DB.verificationPlans||[];DB.verificationPlans.push(stamp({id:'PLAN_T1',farmerId:'HF00030',farmerProgram:'haat',fcId:'FC001',plannedDate:'2027-01-05',type:'new',status:'planned',note:'plan offline',createdAt:new Date().toISOString()}));await saveDB(true)});
  d.newId=await enrol(d,'New Test Farmer','7000000001');
  d.half=await halfForm(d,'HF00015','HALF DONE');
}
async function officeWork(){ // while the phone has no signal, the office changes the same farmers (written the way the office page writes: single fields + _u)
  const t=Date.now();await h.patch('haatFarmers/HF00005',{phone:'9111111111',village:'Office village',_u:t});await h.patch('haatFarmers/HF00010',{phone:'9222222222',_u:t});await h.patch('convFarmers/CF00010',{phone:'9333333333',_u:t});await h.put('meta/haats',['Haat A','Haat New'])}
async function verdict(d,o={}){const c=h.check;const j=JSON.stringify;const g=h.get;
  const f5=await g('haatFarmers/HF00005'),f20=await g('haatFarmers/HF00020'),f10=await g('haatFarmers/HF00010'),c5=await g('convFarmers/CF00005'),c10=await g('convFarmers/CF00010'),fm5=await g('forms/HF00005'),fm20=await g('forms/HF00020'),fm25=await g('forms/HF00025'),nw=d.newId?await g('haatFarmers/'+d.newId):null,fmn=d.newId?await g('forms/'+d.newId):null,past20=await g('verifPast/HF00020'),pl=await g('verificationPlans/PLAN_T1');
  const urls=x=>(j(x||{}).match(/sristi\/p_[a-z0-9]+_\d+\.jpg/g)||[]);
  c('HF05 visit once, unchanged',(f5.visits||[]).length===1&&f5.visits[0].comments==='AAA comment'&&f5.visits[0].photos===2&&f5.stage==='verified',(f5.visits||[]).map(v=>v.comments)+' '+f5.stage);
  c('HF05 office phone and village kept',o.noOffice||(f5.phone==='9111111111'&&f5.village==='Office village'),f5.village);
  c('HF05 sheet with 2 photo addresses',fm5.verif&&fm5.verif.comments==='AAA comment'&&fm5.verif.claims.length===4&&urls(fm5.verif).length===2,urls(fm5.verif).join());
  c('HF05 application untouched',fm5.enrol&&fm5.enrol.claims.length===89);
  c('HF20 second visit added once, first one kept',(f20.visits||[]).length===2&&f20.visits.filter(v=>v.comments==='RE comment').length===1,(f20.visits||[]).map(v=>(v.comments||'').slice(0,10)));
  c('HF20 new sheet, 1 photo address; earlier sheet kept',fm20.verif.comments==='RE comment'&&urls(fm20.verif).length===1&&past20&&Object.values(past20).every(x=>x.claims.length===60),'past copies '+Object.keys(past20||{}).join());
  c('HF10 both edits',f10.village==='Phone village'&&(o.noOffice||f10.phone==='9222222222'),f10.village);
  c('CF05 visit once with photo address',(c5.visits||[]).filter(v=>v.notes==='CONV note').length===1&&urls(c5.visits).length===1&&!!c5.conversionScoring,(c5.visits||[]).length+' '+urls(c5.visits));
  c('CF10 both edits',c10.land===77&&c10.notes==='offline note'&&(o.noOffice||c10.phone==='9333333333'),c10.land);
  c('planned visit arrived',pl&&pl.note==='plan offline');
  if(d.newId){c('new farmer arrived with number, sheet, photo, on-site visit',nw&&nw.name==='New Test Farmer'&&fmn&&fmn.enrol&&fmn.enrol.claims.length===2&&urls(fmn.enrol).length===1&&(nw.visits||[]).length===1,j({no:nw&&nw.farmerNo,v:nw&&(nw.visits||[]).length,s:nw&&nw.stage,sheet:fmn&&fmn.enrol&&fmn.enrol.claims.length,photo:fmn&&fmn.enrol&&j(fmn.enrol.photos).slice(0,150)}));
    const all=await g('haatFarmers');c('new farmer exists once',Object.values(all).filter(x=>x.phone==='7000000001').length===1);}
  if(o.gave!==false)c('HF25: 2 photos the service had refused have their addresses',urls(fm25.verif).length===2,urls(fm25.verif).join());
  c('haat list added by the office still there',o.noOffice||(await g('meta/haats')).includes('Haat New'),j(await g('meta/haats')));
  const ok=d.uploads.filter(u=>u.mode==='ok'),by={};ok.forEach(u=>by[u.photo]=(by[u.photo]||0)+1);
  c('no photo uploaded twice',Object.values(by).every(n=>n===1),ok.length+' uploads, not answered '+ok.filter(u=>!u.answered).map(u=>u.tag+'@'+u.t+u.ver).join()+'; of '+Object.keys(by).length+' photos; by version '+j(ok.reduce((a,u)=>{a[u.ver]=(a[u.ver]||0)+1;return a},{}))+(Object.values(by).some(n=>n>1)?' twice: '+ok.filter(u=>by[u.photo]>1).map(u=>u.tag+'@'+u.t+u.ver+(u.answered?'':' unanswered')).join():''));
  const act=Object.values(await g('activity')).map(x=>x.text||'').filter(x=>/submitted|Visit updated|enrolled/.test(x));const cnt={};act.forEach(x=>cnt[x]=(cnt[x]||0)+1);c('no activity line twice',Object.values(cnt).every(n=>n===1),act.length+' lines');
}
const writesTo=(d,re)=>(d.writes||[]).flatMap(w=>w.a==='m'?Object.keys(w.d||{}).map(k=>({t:w.t,ver:w.ver,p:(w.p?w.p+'/':'')+k,v:w.d[k]})):[{t:w.t,ver:w.ver,p:w.p,v:w.d}]).filter(x=>re.test(x.p)).map(x=>x.t+' '+x.ver+' '+x.p+' = '+JSON.stringify(x.v,(k,z)=>Array.isArray(z)&&z.some(y=>y&&(y.recordedAt||y.claimVerifications||y.scores))?z.map(y=>y&&(y.comments||y.notes||'').slice(0,12)+(/sristi\/p_/.test(JSON.stringify(y))?'+ADDR':'')+(/"pending":true/.test(JSON.stringify(y))?'+TOCOME':'')):z).slice(0,260));
const bad=d=>d.log.filter(x=>/PAGEERR|permission_denied|sync failed|DIALOG/i.test(x)).slice(0,8).join('\n');
module.exports={writesTo,queues,snapshotOfWork,settle,enrol,convVisit,halfForm,seed,gaveUp,offlineDay,officeWork,verdict,bad,F};
