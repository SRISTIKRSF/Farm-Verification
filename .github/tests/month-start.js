// The first save on the 1st of next month comes from a mobilizer's phone
const h=require('./harness.js'),{S}=h,D=require('./day.js'),sleep=h.sleep,g=h.get;const V='next';
const n=new Date(),nm=new Date(Date.UTC(n.getUTCFullYear(),n.getUTCMonth()+1,1)),first=nm.toISOString().slice(0,10);
const past=Array.from({length:4},(_,i)=>new Date(Date.UTC(nm.getUTCFullYear(),nm.getUTCMonth()-4+i,1)).toISOString().slice(0,7));
const jump=Date.parse(first+'T04:00:00Z')-Date.now();
const init=`(()=>{const R=Date,j=${jump};class D extends R{constructor(...a){a.length?super(...a):super(R.now()+j)}static now(){return R.now()+j}}window.Date=D})()`;
h.run(async()=>{const db=D.seed();db.meta.months=past;await h.startEmu(db);
 const a=await h.device('mob',S.U.mob1,{keep:true,app:V,init});await a.open();await a.ready();await sleep(6000);
 console.log(a.ver,'phone date',await a.ev(()=>new Date().toISOString()),'months on phone',await a.ev(()=>DB.months.slice(-1)[0]));
 await D.convVisit(a,'CF00001','NEW online',{photo:'NEW1',wait:5000});let q=await D.settle(a,15000);
 let c=await g('convFarmers/CF00001');h.check('visit saved with signal arrives',(c.visits||[]).filter(v=>v.notes==='NEW online').length===1,(c.visits||[]).length);
 await a.quit();await a.open();await a.ready();await sleep(4000);
 await a.net(false);await D.convVisit(a,'CF00001','NEW offline',{wait:4000});await a.net(true);q=await D.settle(a,25000);c=await g('convFarmers/CF00001');
 h.check('visit saved without signal arrives',(c.visits||[]).filter(v=>v.notes==='NEW offline').length===1);
 h.check('photo has its address',/sristi\/p_/.test(JSON.stringify(c.visits||[])));
 h.check('nothing waiting',!q.photoQueue&&!q.offlineWrites&&!q.pending&&!q.offlineWritesHeld,JSON.stringify(q));
 {const n=a.log.filter(x=>/cloud save failed/.test(x)).length;h.check('no save was refused',n===0,n)}
 h.check('month list on server untouched by the phone',(await g('meta/months')).length===4);
 console.log(D.bad(a))});
