// A photo saved in the iPhone format opens as a JPG, small and big; the saved address stays as it was
const h=require('./harness.js'),{S}=h,D=require('./day.js'),sleep=h.sleep,g=h.get,J=JSON.stringify;
const B='https://res.cloudinary.com/testcloud/image/upload/v1/sristi/',PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
h.run(async()=>{const db=D.seed(),ph=(id,u)=>({photoId:id,url:u,name:'a',w:800,h:600});
 db.convFarmers.CF00005.visits=[{date:S.day(5),fc:'FC001',notes:'v1',recordedAt:'2026-10-01T05:00:00.000Z',photos:[ph('PHcccccc1',B+'CF00005/x.heic'),ph('PHcccccc2',B+'CF00005/y.jpg'),ph('PHcccccc3',B+'CF00005/z.HEIF')]}];
 await h.startEmu(db);const before=J((await g('convFarmers/CF00005')).visits);
 for(const [n,vp] of [['desktop',{width:1300,height:850}],['phone',{width:390,height:800}]]){const o=await h.device(n,S.U.admin1,{app:'next',vp}),asked=[];await o.open();
  // the photo service: the original iPhone file cannot be shown, a converted one can
  await o.pg.route(/res\.cloudinary\.com/,r=>{const q=r.request().url();asked.push(q);const raw=/hei[cf]$/i.test(q)&&!/f_jpg|f_auto/.test(q);r.fulfill(raw?{status:200,contentType:'image/heic',body:'not for browsers'}:{status:200,contentType:'image/png',body:PNG})});
  await o.ready();await sleep(1200);await o.ev(()=>openConvDrawer('CF00005'));await sleep(1200);
  const small=await o.ev(()=>[...document.querySelectorAll('#drawer a[data-photo] img')].map(i=>i.naturalWidth));h.check(n+': three small pictures show',small.length===3&&small.every(x=>x>0),J(small));
  const big=[];for(let i=0;i<3;i++){await o.ev(i=>document.querySelectorAll('#drawer a[data-photo]')[i].click(),i);await sleep(500);big.push(await o.ev(()=>{const im=document.querySelector('#lightboxOverlay img');return im&&im.getClientRects().length?im.naturalWidth:-1}));await o.pg.keyboard.press('Escape');await sleep(300)}
  h.check(n+': three big pictures open',big.every(x=>x>0),J(big));h.check(n+': an ordinary photo is asked for as before',asked.includes(B+'CF00005/y.jpg'));
  await o.ev(()=>{const f=DB.convFarmers.find(x=>x.id==='CF00005');f.village='Edited '+APP_VERSION;return saveDB(true)});await D.settle(o,20000);
  h.check(n+': saved addresses unchanged after a save',J((await g('convFarmers/CF00005')).visits)===before&&/^Edited/.test((await g('convFarmers/CF00005')).village));console.log(D.bad(o))}
 const u=await h.devs[0].ev(b=>[photoSrc({url:b+'a.jpg'}),photoSrc({url:'https://example.com/a.heic'}),photoSrc({url:b+'a.heic" onerror="x'}),photoSrc(b+'a.heic')],B).catch(e=>String(e));
 h.check('other addresses untouched, unsafe ones still refused',u[0]===B+'a.jpg'&&u[1]==='https://example.com/a.heic'&&u[2]===''&&u[3]===B.replace('/upload/','/upload/f_jpg,q_auto/')+'a.heic',J(u))});
