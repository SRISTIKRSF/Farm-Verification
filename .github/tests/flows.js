const PNG='data:image/jpeg;base64,'+Buffer.from('fake-jpeg-'+'x'.repeat(3000)).toString('base64');
async function verify(d,id,o={}){ // opens the real verification form, then sends the payload the form sends
  await d.ev(i=>{openVerificationForm(i)},id);
  let fr; for(let i=0;i<160;i++){const el=await d.pg.$('#verifyFrame');const f=el&&await el.contentFrame().catch(()=>null);if(f&&await f.evaluate(()=>typeof submit==='function'&&!!document.querySelector('textarea,input')).catch(()=>false)){fr=f;break}if(i===60){d.log.push('REOPEN form');await d.ev(i=>openVerificationForm(i),id)}await new Promise(r=>setTimeout(r,250))}
  if(!fr) throw new Error('no form frame STATE '+await d.ev(()=>JSON.stringify({t:_verifyTargetId,src:(document.getElementById('verifyFrame')||{}).src,host:(document.getElementById('verifyHost')||{}).className,up:performance.now()|0,n:DB.haatFarmers.length}))+' pages '+JSON.stringify(d.pages)+' frames '+d.pg.frames().map(f=>f.url().slice(0,60)).join()+' '+d.name+' '+d.log.filter(x=>!x.includes('Failed to load')).slice(-6).join('|')+' toast:'+await d.ev(()=>(document.querySelector('#toast')||{}).textContent+' frames '+[...document.querySelectorAll('iframe')].map(f=>f.id+f.src).join()));
  await new Promise(r=>setTimeout(r,2500));
  const photos=o.photos?{farm:Array.from({length:o.photos},(_,k)=>({name:'p'+k+'.jpg',data:PNG+Buffer.from(o.tag+k).toString('base64')}))}:{};
  await fr.evaluate(({o,photos})=>{parent.postMessage({type:'farm-verification-done',claims:[1,2,3,4].map(k=>({id:'q'+k,cat:'c1',type:'text',gu:'g',en:'Q'+k,answer:'a',fcVerification:'verified',fcNote:o.tag+' note '+k})),comments:o.tag+' comment',photos,summary:{date:o.date,time:'10:00',verifierName:o.tag,verifiedCount:4,totalAsked:4,score:80},submittedAt:new Date().toISOString()},'*')},{o,photos});
  await new Promise(r=>setTimeout(r,o.wait||6000));
  await d.ev(()=>{try{closeVerificationForm()}catch(e){}});
}
const queues=d=>d.ev(async()=>{const o={};for(const s of ['photoQueue','formWrites','offlineWrites','pendingEnrolments'])o[s]=(await idbAll(s).catch(()=>[])).length;o.pending=pendingSyncCount();return o});
const drain=async(d,ms=40000)=>{const t=Date.now();let q;while(Date.now()-t<ms){await d.ev(()=>window._fcPumpNow&&window._fcPumpNow()).catch(()=>{});await new Promise(r=>setTimeout(r,2500));q=await queues(d);if(!q.photoQueue&&!q.formWrites&&!q.offlineWrites&&!q.pending)break}return q};
module.exports={verify,queues,drain,PNG};
