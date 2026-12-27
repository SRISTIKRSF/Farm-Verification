// Every uploaded photo ends up in its answer sheet
const h=require('./harness.js'),{S}=h,D=require('./day.js'),sleep=h.sleep,g=h.get,V='next';
h.run(async()=>{const db=D.seed();await h.startEmu(db);const ids=['HF00005','HF00020','HF00015','HF00025'];
 for(const i of ids)await h.put('forms/'+i+'/enrol',{claims:[{id:'q1',answer:'x'}],photos:{farm:[{name:'e.jpg',photoId:'PH_'+i,pending:true},{name:'o.jpg',photoId:'PO_'+i,url:'https://res.cloudinary.com/testcloud/image/upload/v1/sristi/old.jpg'}]}});
 const a=await h.device('fcA',S.U.fc1,{keep:true,app:V});await a.open();await a.ready();await sleep(3000);
 await a.ev(d=>{window.__d=d},+process.env.DL||0);await a.ev(async ids=>{const px=(c=>{c.width=c.height=40;c.getContext('2d').fillRect(0,0,9,9);return c.toDataURL('image/jpeg')})(document.createElement('canvas'));
   for(const i of ids){delete FORMS_CACHE[i];const r=DB.haatFarmers.find(x=>x.id===i);if(r){delete r.enrollmentFormFull;delete r.verificationFormFull}await idbDel('forms',i).catch(()=>{});await idbPut('photoQueue',{photoId:'PH_'+i,farmerId:i,program:'haat',dataUrl:px,name:'e.jpg',tries:0,at:Date.now()})}
   const o=loadForms,seen={};window.__n=0;loadForms=function(id){const p=o(id);if(ids.includes(id)&&!seen[id]){seen[id]=1;window.__n++;setTimeout(()=>o(id),window.__d)}return p};await flushPhotoQueue()},ids);
 await sleep(6000);const q=await D.settle(a,15000);let bad=0;
 for(const i of ids){const f=(await g('forms/'+i+'/enrol')).photos.farm;const ok=/^https/.test(f[0].url||'')&&!f[0].pending&&/old\.jpg/.test(f[1].url);if(!ok)bad++;h.check(i+' photo has its address',ok,JSON.stringify(f[0]).slice(0,110))}
 h.check('nothing waiting',!q.photoQueue&&!q.formWrites,JSON.stringify(q));h.check('each photo uploaded once',a.uploads.length===4,a.uploads.length);console.log('second readers started',await a.ev(()=>window.__n));
});
