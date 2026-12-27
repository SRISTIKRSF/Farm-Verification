// The office and a phone save at the same time. ORDER=office | phone
const h=require('./harness.js'),{S}=h,D=require('./day.js'),sleep=h.sleep,g=h.get;const VO=process.env.VO||'prev',VP=process.env.VP||'next',O=process.env.ORDER||'office';
h.run(async()=>{const db=D.seed(); await h.startEmu(db);
 const o=await h.device('office',S.U.admin1,{keep:true,app:VO});await o.open();await o.ready();await sleep(4000);
 const p=await h.device('phone',S.U.fc1,{keep:true,app:VP});await p.open();await p.ready();await p.ev(()=>loadForms('HF00005'));await sleep(2500);await p.net(false);
 await D.F.verify(p,'HF00005',{tag:'AAA',date:S.day(1),photos:1});await p.ev(async()=>{const f=DB.haatFarmers.find(x=>x.id==='HF00010');f.village='Phone village';await saveDB(true)});await D.convVisit(p,'CF00005','CONV note',{photo:'CONV0',wait:3000});
 console.log(h.clock(),'phone',p.ver,JSON.stringify(await D.queues(p)),'office',o.ver);
 const office=()=>o.ev(async()=>{DB.haats.push('Haat Office');DB.crops.push('Crop Office');DB.settings=DB.settings||{};DB.settings.cloudinary=Object.assign({},DB.settings.cloudinary,{note:'office'});let f=DB.haatFarmers.find(x=>x.id==='HF00005');f.phone='9111111111';f=DB.haatFarmers.find(x=>x.id==='HF00010');f.phone='9222222222';f=DB.convFarmers.find(x=>x.id==='CF00005');f.juth='Office group';return await saveDB(true)});
 if(O==='office'){console.log('office saved',await office());await sleep(2500);await p.quit();await p.net(true);await p.open();}
 else{o.hold=true;await p.net(true);await p.ev(()=>window.dispatchEvent(new Event('online')));}
 await sleep(8000);let q=await D.settle(p,30000);if(O!=='office'){const r=office();await sleep(1500);o.release();console.log('office saved',await r)}
 await sleep(9000);q=await D.settle(p,20000);console.log(h.clock(),'phone',JSON.stringify(q));
 // both save something else afterwards
 await p.ev(async()=>{const f=DB.haatFarmers.find(x=>x.id==='HF00005');f.remark='later phone';await saveDB(true)});await o.ev(async()=>{const f=DB.haatFarmers.find(x=>x.id==='HF00005');f.remark2='later office';DB.haats.push('Haat Second');await saveDB(true)});await sleep(6000);
 const f5=await g('haatFarmers/HF00005'),f10=await g('haatFarmers/HF00010'),c=await g('convFarmers/CF00005'),m=await g('meta'),fm=await g('forms/HF00005'),J=JSON.stringify;
 h.check('lists of the office',['Haat A','Haat Office','Haat Second'].every(x=>m.haats.includes(x))&&m.haats.length===3&&m.crops.includes('Crop Office'),J(m.haats));h.check('photo settings',m.settings.cloudinary.cloudName==='testcloud'&&m.settings.cloudinary.note==='office',J(m.settings.cloudinary));
 h.check('visit once, verified',(f5.visits||[]).length===1&&f5.stage==='verified',(f5.visits||[]).length+' '+f5.stage);h.check('sheet with photo address',/sristi\/p_/.test(J(fm.verif)));h.check('office phone numbers kept',f5.phone==='9111111111'&&f10.phone==='9222222222'&&c.juth==='Office group',[f5.phone,f10.phone,c.juth]);
 h.check('phone edit kept',f10.village==='Phone village');h.check('conversion visit once with photo',(c.visits||[]).filter(v=>v.notes==='CONV note').length===1&&/sristi\/p_/.test(J(c.visits)));h.check('later edits of both',f5.remark==='later phone'&&f5.remark2==='later office');
 h.check('nothing left waiting',!q.photoQueue&&!q.formWrites&&!q.offlineWrites&&!q.pending&&!q.offlineWritesHeld,J(q));
 const so=await o.ev(()=>{const f=DB.haatFarmers.find(x=>x.id==='HF00005');return [f.village,(f.visits||[]).length,DB.haats.length].join()}),sp=await p.ev(()=>DB.haats.length+' '+DB.haatFarmers.find(x=>x.id==='HF00005').phone);h.check('both screens show it',so.endsWith(',1,3')&&sp==='3 9111111111',so+' / '+sp);
 console.log(D.bad(o),D.bad(p));if(process.env.W)console.log(D.writesTo(o,new RegExp(process.env.W)).join('\n'),'\n--\n',D.writesTo(p,new RegExp(process.env.W)).join('\n'));
});
