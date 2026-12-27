// A photo keeps its place in the answer sheet: slow download, restart, later edit
const h=require('./harness.js'),{S}=h,D=require('./day.js'),sleep=h.sleep,g=h.get,V='next',ids=['HF00005','HF00020','HF00015'];
h.run(async()=>{const db=D.seed();await h.startEmu(db);for(const i of ids)await h.patch('haatFarmers/'+i,{formsRev:1});
 for(const i of ids)await h.put('forms/'+i,{_rev:1,enrol:{claims:[{id:'q1',answer:'x'}],photos:{farm:[{name:'e.jpg',photoId:'PH_'+i,pending:true}]}}});
 const a=await h.device('fcA',S.U.fc1,{keep:true,app:V});await a.open();await a.ready();await sleep(3000);
 await a.ev(async([ids])=>{const px=(c=>{c.width=c.height=40;c.getContext('2d').fillRect(0,0,9,9);return c.toDataURL('image/jpeg')})(document.createElement('canvas'));
   for(const i of ids){await loadForms(i);await idbPut('photoQueue',{photoId:'PH_'+i,farmerId:i,program:'haat',dataUrl:px,name:'e.jpg',tries:0,at:Date.now()})}
   const i=ids[0];window.__stale=await idbGet('forms',ids[2]);delete FORMS_CACHE[i];{const r=DB.haatFarmers.find(x=>x.id===i);delete r.enrollmentFormFull}await idbDel('forms',i);
   // the second reader of ids[0]: its answer is held until the address has been written on the phone
   const wg=_fbWriteGuard,lf=loadForms,pf=persistForms;let mark=false,go;const gate=new Promise(r=>go=r),st={};
   _fbWriteGuard=function(p,ms){if(mark){mark=false;return Promise.resolve(p).then(async v=>{await gate;return {value:v}})}return wg(p,ms)};
   loadForms=function(id){const p=lf(id);if(id===i&&!st.d){st.d=1;setTimeout(()=>{const _=FORMS_CACHE[i];if(_)delete _._complete;const im=idbGet;idbGet=function(s,k){return im(s,k).then(v=>{if(s==='forms'&&k===i){mark=true;return null}return v})};window.__late=lf(i).then(()=>{idbGet=im;window.__lateDone=1})},0)}return p};
   persistForms=function(id,k){pf(id,k);if(id===i)go()};
   await flushPhotoQueue();go();await Promise.race([window.__late,new Promise(r=>setTimeout(r,4000))]);},[ids]);
 await D.settle(a,15000);console.log('second reader finished',await a.ev(()=>window.__lateDone));
 const F=async i=>(await g('forms/'+i+'/enrol')).photos.farm[0];let f=await F(ids[0]);h.check('LATE address on the server',/^https/.test(f.url||''),JSON.stringify(f).slice(0,90));
 for(const i of ids.slice(1)){f=await F(i);h.check(i+' address on the server before the restart',/^https/.test(f.url||''))}
 await a.ev(async i=>{await idbPut('forms',window.__stale)},ids[2]);await a.quit();await a.open();await a.ready();await sleep(4000);
 for(const i of ids.slice(1)){await a.ev(async i=>{await loadForms(i);const f=DB.haatFarmers.find(x=>x.id===i);if(i==='HF00015'){f.enrollmentFormFull=FORMS_CACHE[i].enrol={claims:[{id:'q1',answer:'x'}],photos:{farm:[{name:'e.jpg',photoId:'PH_'+i,pending:true}]}}}window['__s'+i]=JSON.stringify(f.enrollmentFormFull.photos);f.enrollmentFormFull.claims.push({id:'crops_table',answer:[{name:'Wheat'}]});setForms(i,'enrol',f.enrollmentFormFull)},i)}
 await D.settle(a,20000);await sleep(1500);
 for(const [n,i] of [['EDIT',ids[1]],['STALE',ids[2]]]){f=await F(i);const s=await g('forms/'+i+'/enrol/claims');h.check(n+' address still on the server after the edit',/^https/.test(f.url||''),JSON.stringify(f).slice(0,90));h.check(n+' the edit arrived',JSON.stringify(s).includes('Wheat'))}
 h.check('EDIT the phone shows the photo after the restart',(await a.ev(i=>window['__s'+i],ids[1])).includes('https'));const q=await D.queues(a);h.check('nothing waiting',!q.photoQueue&&!q.formWrites,JSON.stringify(q));h.check('each photo uploaded once',a.uploads.length===3,a.uploads.length);
});
