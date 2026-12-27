// Lists and settings stay up to date on an office computer and on a phone
const h=require('./harness.js'),{S}=h,D=require('./day.js'),sleep=h.sleep,g=h.get;const V='next',V0='prev';
h.run(async()=>{await h.startEmu(D.seed());const vn=h.ver(V);
 for(const [n,u,far] of [['office',S.U.admin1,'HF00003'],['phone',S.U.fc1,'HF00005']]){
  await h.put('meta/haats',['Haat A']);await h.patch('meta/settings',{cloudinary:{cloudName:'testcloud',uploadPreset:'test',cloud:'testcloud',preset:'test'}});
  const d=await h.device(n,u,{keep:true,app:V0});await d.open();await d.ready();await sleep(5000);await d.ev(()=>cacheLocal());await sleep(3000);await d.quit();
  await h.put('meta/haats',['Haat A','Haat New']);await h.patch('meta/settings',{cloudinary:{cloudName:'newcloud',uploadPreset:'new',cloud:'newcloud',preset:'new'}});await h.patch('haatFarmers/'+far,{phone:'9111111111',_u:Date.now()});
  d.app=V;if(V!==V0){d.block={db:true};await d.open();for(let i=0;i<40;i++){await sleep(1000);if((await d.sw()).caches.join()==='sristi-fv-'+vn)break}await d.quit();d.block={}}
  d.hold=true;await d.open();await sleep(9000);console.log(n,'opened as',d.ver,'merged',await d.ev(()=>_firstSnapshotMerged),'farmers on screen',await d.ev(()=>DB.haatFarmers.length));
  const r=d.ev(async i=>{const f=DB.haatFarmers.find(x=>x.id===i);f.village='Edited early';return await saveDB(true)},far);await sleep(3000);d.release();console.log('saveDB',await r);await d.ready();await sleep(9000);
  const ha=await g('meta/haats'),cl=await g('meta/settings/cloudinary'),f=await g('haatFarmers/'+far);h.check(n+': opened as '+vn,d.ver===vn);h.check(n+': the edit arrives',f.village==='Edited early');h.check(n+': office phone number kept',f.phone==='9111111111',f.phone);
  h.check(n+': new haat still there',ha.includes('Haat New'),JSON.stringify(ha));h.check(n+': new photo settings still there',cl.cloudName==='newcloud',cl.cloudName);h.check(n+': farmer complete',!!f.name&&!!f.district&&(f.crops||[]).length===2);
  const s=await d.ev(i=>JSON.stringify([DB.haats.length,DB.settings.cloudinary.cloudName,DB.haatFarmers.find(x=>x.id===i).phone,pendingSyncCount()]),far);h.check(n+': screen up to date, nothing waiting',s==='[2,"newcloud","9111111111",0]',s);
  console.log(D.bad(d));await d.quit()}
});
