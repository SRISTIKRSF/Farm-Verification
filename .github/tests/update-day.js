// A coordinator's phone with a full day of waiting work takes the new version. MODE=online | offline | weak   FROM=next: the new version does the whole day itself
const h=require('./harness.js'),{S}=h,D=require('./day.js'),sleep=h.sleep;const M=process.env.MODE||'online',V0=process.env.FROM||'prev',NV='next',TO=h.ver(NV);
h.run(async()=>{ await h.startEmu(D.seed());
 const a=await h.device('fcA',S.U.fc1,{keep:true,app:V0}); a.cloudDelay=+process.env.CD||0; await a.open(); await a.ready(); await a.ev(()=>prefetchFcForms()); for(const i of ['HF00005','HF00020','HF00015','HF00025'])await a.ev(i=>loadForms(i),i); await sleep(1500);
 console.log(h.clock(),'gave up',JSON.stringify(await D.gaveUp(a)));
 await a.net(false); await D.offlineDay(a); console.log(h.clock(),'offline day done',JSON.stringify(await D.queues(a)),'half form fields',a.half);
 const before=await D.snapshotOfWork(a); await a.quit(); await D.officeWork(); console.log(h.clock(),'phone closed, office worked, published');
 if(M!=='same')a.app=NV; a.reset();
 if(M==='offline'){ await a.open(); await sleep(8000); const s=await D.snapshotOfWork(a); console.log(h.clock(),'opened offline as',a.ver,JSON.stringify(await D.queues(a)));
   h.check('offline: waiting work unchanged on the phone',JSON.stringify(s.formWrites)===JSON.stringify(before.formWrites)&&JSON.stringify(s.photoQueue)===JSON.stringify(before.photoQueue)&&s.offlineWrites.length>=before.offlineWrites.length,s.offlineWrites.length+'/'+before.offlineWrites.length);
   await a.net(true); }
 if(M==='online'||M==='same'){ await a.net(true); await a.open(); }
 if(M==='weak'){ await a.net(true); a.block={db:true,cloud:true}; await a.open(); for(let i=0;i<30;i++){await sleep(1000);if((await a.sw()).caches.join()==='sristi-fv-'+TO)break} console.log(h.clock(),'page',a.ver,JSON.stringify(await a.sw()),JSON.stringify(await D.queues(a)));
   await sleep(6000); console.log(h.clock(),'page still',a.ver,'(work is waiting, so no reload)'); await a.quit(); await a.net(false); a.block={}; await a.open(); await sleep(7000);
   const s=await D.snapshotOfWork(a); console.log(h.clock(),'opened offline as',a.ver,JSON.stringify(await D.queues(a)));
   h.check('new version opened without signal',a.ver===TO); h.check('offline: waiting work unchanged',JSON.stringify(s.formWrites)===JSON.stringify(before.formWrites)&&JSON.stringify(s.photoQueue)===JSON.stringify(before.photoQueue)&&s.offlineWrites.length>=before.offlineWrites.length);
   h.check('offline: visit shows on screen',await a.ev(()=>(DB.haatFarmers.find(x=>x.id==='HF00005').visits||[]).length===1));
   await a.net(true); }
 await sleep(20000); console.log(h.clock(),'20 s later',a.ver,JSON.stringify(await D.queues(a)));
 let q=await D.settle(a,process.env.CD?120000:40000); console.log(h.clock(),'settled',a.ver,JSON.stringify(q),'page loads',a.pages.map(p=>p.t).join(' '),'versions',(a.vers||[]).join(' | '));
 for(let i=0;i<12&&a.ver!==TO&&M!=='same';i++)await sleep(1500);
 if(a.ver!==TO&&M!=='same'){console.log(h.clock(),'still',a.ver,'-> app closed and opened again');await a.quit();await a.open();await sleep(15000);q=await D.settle(a,25000);console.log(h.clock(),'now',a.ver,JSON.stringify(q))}
 if(q.pending){console.log(h.clock(),'still waiting',JSON.stringify(q),'-> opened once more');await a.quit();await a.open();await sleep(15000);q=await D.settle(a,30000);console.log(h.clock(),'then',a.ver,JSON.stringify(q))}
 if(q.gaveUp&&!process.env.CD){await a.ev(()=>flushPhotoQueue());await sleep(2000);q=await D.queues(a)}
 const loads=a.pages.length; await sleep(9000); h.check('no reload loop',a.pages.length===loads,loads+' page loads in all'); if(M!=='same')h.check('phone is on the new version',a.ver===TO,JSON.stringify((await a.sw()).caches));
 h.check('nothing left waiting',!q.photoQueue&&!q.formWrites&&!q.offlineWrites&&!q.pending&&!q.offlineWritesHeld,JSON.stringify(q));
 await D.verdict(a,{gave:process.env.GAVE?false:undefined});
 const after=await D.snapshotOfWork(a); h.check('half-filled form still on the phone',after.drafts&&after.drafts.includes('HALF DONE')&&JSON.parse(after.drafts)&&Object.keys(JSON.parse(after.drafts)).some(k=>k.includes('HF00015')),(after.drafts||'').length);
 h.check('still signed in',await a.ev(()=>!!(SESSION&&SESSION.role==='fc')&&!PUBLIC_MODE)); h.check('screen not blank',await a.ev(()=>document.body.innerText.length>200),await a.ev(()=>document.body.innerText.length));
 const fr=await a.ev(async()=>{openVerificationForm('HF00015');await new Promise(r=>setTimeout(r,4000));return 1}); const f=a.pg.frames().find(f=>f.url().startsWith('blob:')); h.check('form opens with the half-filled answers',f&&await f.evaluate(()=>[...document.querySelectorAll('textarea')].some(x=>x.value.includes('HALF DONE'))||/HALF DONE/.test(document.body.innerText)));
 console.log('bytes since the switch',JSON.stringify(a.n)); console.log(D.bad(a)); if(a.denied)console.log('refused writes',a.denied.length,a.denied.map(x=>x.slice(0,1500)).slice(0,4).join('\n')); if(process.env.W)console.log(D.writesTo(a,new RegExp(process.env.W)).join('\n')); if(process.env.V)console.log(a.reqs.join('\n'));
});
