// Office tool: fill in photo addresses from a list. Only blanks, only the farmer's own folder, once
const h=require('./harness.js'),{S}=h,D=require('./day.js'),sleep=h.sleep,g=h.get,J=JSON.stringify,fs=require('fs'),path=require('path');
const C='https://res.cloudinary.com/testcloud/image/upload/v1/sristi/',open=(p,n)=>({name:n||'a.jpg',type:'image/jpeg',pending:true,photoId:p});
h.run(async()=>{const db=D.seed();
 db.forms.HF00005={...db.forms.HF00005,verif:{claims:[{id:'c1',answer:'x'}],comments:'keep me',photos:{farm:[open('PHaaaaaa1'),{photoId:'PHaaaaaa2',url:C+'HF00005/old.jpg',name:'b.jpg'},open('PHaaaaaa3')]}}};
 db.forms.HF00006={...db.forms.HF00006,enrol:{claims:[{id:'c1',answer:'y',photos:[open('PHbbbbbb1','q.jpg')]}]}};
 db.convFarmers.CF00005.visits=[{date:S.day(5),fc:'FC001',notes:'v1',recordedAt:'2026-10-01T05:00:00.000Z',photos:[open('PHcccccc1'),open('PHcccccc2')]}];
 await h.startEmu(db);
 const p=await h.device('phone',S.U.fc1,{keep:true,app:'next'});await p.open();await p.ready();await p.ev(()=>loadForms('HF00005'));await sleep(1000);
 const o=await h.device('office',S.U.admin1,{app:'next'});await o.open();await o.ready();await sleep(1500);
 const L=[['haat','HF00005','PHaaaaaa1',C+'HF00005/n1.jpg'],['haat','HF00005','PHaaaaaa2',C+'HF00005/other.jpg'],['haat','HF00005','PHaaaaaa3',C+'HF00099/wrong.jpg'],['haat','HF00006','PHbbbbbb1',C+'HF00006/n2.jpg'],
  ['conv','CF00005','PHcccccc1',C+'CF00005/n3.jpg'],['haat','HF00006','PHzzzzzz9',C+'HF00006/n4.jpg'],['haat','HF00006','PHbbbbbb1','https://example.com/sristi/HF00006/x.jpg']].map(([c,f,p,u])=>({c,f,p,u,w:800,h:600,b:1000}));
 const F=path.join(process.env.QA_ROOT,'links-'+process.pid+'.json');fs.writeFileSync(F,J({kind:'sristi-photo-links',items:L}));
 const before=await g('forms/HF00005');
 const pick=async()=>{await o.ev(()=>openPhotoLinksModal());await o.pg.setInputFiles('#plFile',F);await o.wait(()=>document.getElementById('plOpen'))};
 await pick();const txt=await o.ev(()=>document.querySelector('#modal .modal-body').innerText);
 h.check('the check counts right and changes nothing',/^3 missing photo links/.test(txt)&&/2 lines were refused/.test(txt)&&/1 already/.test(txt)&&J(await g('forms/HF00005'))===J(before),txt.replace(/\n/g,' | '));
 await o.pg.click('#plGo');await o.wait(()=>document.getElementById('plDone'));const dn=await o.ev(()=>document.getElementById('plDone').innerText);h.check('three filled in',/^3 photo links filled in/.test(dn),dn);
 await sleep(1500);const a=(await g('forms/HF00005')).verif,b=(await g('forms/HF00006')).enrol,c=(await g('convFarmers/CF00005')).visits;
 h.check('sheet photo filled, others untouched',a.photos.farm[0].url===C+'HF00005/n1.jpg'&&!a.photos.farm[0].pending&&a.photos.farm[1].url===C+'HF00005/old.jpg'&&a.photos.farm[2].pending===true&&!a.photos.farm[2].url&&a.comments==='keep me'&&a.claims.length===1,J(a.photos.farm.map(x=>x.url||'open')));
 h.check('application untouched',J((await g('forms/HF00005')).enrol)===J(before.enrol));h.check('photo inside an answer filled',b.claims[0].photos[0].url===C+'HF00006/n2.jpg'&&b.claims[0].answer==='y');
 h.check('conversion visit filled, visit untouched',c.length===1&&c[0].photos[0].url===C+'CF00005/n3.jpg'&&c[0].photos[1].pending===true&&c[0].notes==='v1',J(c));
 // the coordinator's phone had the old copy of the sheet: it gets the new one, and an edit there keeps the address
 await sleep(2500);await p.quit();await p.open();await p.ready();await sleep(1500);
 const seen=await p.ev(async()=>{await loadForms('HF00005');return FORMS_CACHE.HF00005.verif.photos.farm[0].url||'open'});h.check('the phone sees the photo',seen===C+'HF00005/n1.jpg',seen);
 await p.ev(()=>{FORMS_CACHE.HF00005.verif.comments='edited later';setForms('HF00005','verif',FORMS_CACHE.HF00005.verif);const f=DB.convFarmers.find(x=>x.id==='CF00005');f.visits.push(stamp({date:todayISO(),fc:'FC001',notes:'v2'}));return saveDB(true)});await D.settle(p,20000);
 const e=await g('forms/HF00005/verif'),z=(await g('convFarmers/CF00005')).visits;h.check('a later edit and visit keep the addresses',e.comments==='edited later'&&e.photos.farm[0].url===C+'HF00005/n1.jpg'&&z.length===2&&z.some(v=>(v.photos||[]).some(x=>x.url===C+'CF00005/n3.jpg')),e.comments+' '+z.length);
 await pick();h.check('the same list again: nothing left to do',await o.ev(()=>document.getElementById('plOpen').textContent==='0'&&!document.getElementById('plGo')));
 h.check('a coordinator does not get the tool',await p.ev(()=>{openPhotoLinksModal();return !document.getElementById('plFile')}));
 for(const [n,w] of [['desktop',1300],['phone',390]]){await o.pg.setViewportSize({width:w,height:820});await o.ev(()=>{closeModal();FILTERS.settings=FILTERS.settings||{};FILTERS.settings.tab='photos';ROUTE='settings';render()});await sleep(1200);
  const s=await o.ev(()=>{const b=document.getElementById('cldLinks');if(!b)return null;const w=document.documentElement.scrollWidth,r=[Math.round(b.getBoundingClientRect().right),b.closest('.card').getBoundingClientRect().right,w];b.style.display='none';r.push(document.documentElement.scrollWidth);b.style.display='';return r});await o.pg.click('#cldLinks');h.check(n+': the button in Settings opens it and fits in its card',s&&s[0]<=s[1]&&s[2]===s[3]&&await o.ev(()=>!!document.getElementById('plFile')),J(s))}
console.log(D.bad(o),D.bad(p))});
