// made-up data shaped like the real structure
const D=['Aravalli (અરવલ્લી)','Dahod (દાહોદ)','Dang (ડાંગ)','Narmada (નર્મદા)','Surat (સુરત)'];
const guj='ખેડૂત પ્રાકૃતિક ખેતી ઘન જીવામૃત ગાય આધારિત ખેતર પાણી કૂવો મકાઈ ઘઉં ';
const iso=n=>new Date(Date.now()-n*864e5).toISOString(), day=n=>iso(n).slice(0,10);
const USERS=[
 {id:'admin1',name:'Office Test',role:'admin',active:true,authUid:'uid_admin1'},
 {id:'admin2',name:'Office Two',role:'admin',active:true,authUid:'uid_admin2'},
 {id:'fc1',name:'Coordinator One',role:'fc',fcCode:'FC001',districts:[D[0]],active:true,authUid:'uid_fc1'},
 {id:'fc2',name:'Coordinator Two',role:'fc',fcCode:'FC002',districts:[D[0]],active:true,authUid:'uid_fc2'},
 {id:'mob1',name:'Mobilizer One',role:'mobilizer',active:true,authUid:'uid_mob1',farmers:{CF00001:true}},
];
const U={};USERS.forEach(u=>U[u.id]={...u,uid:u.authUid,email:u.id+'@prakrutik-kheti.fv.invalid'});
const Q=n=>Array.from({length:n},(_,i)=>({id:'q'+i,cat:'c'+(i%9),type:'text',gu:guj.slice(0,60),en:'Question '+i+' about the farm',answer:guj.slice(0,30+(i%20))}));
const ph=(i,q,k,acct)=>({url:`https://res.cloudinary.com/${acct||'testcloud'}/image/upload/v17/sristi/F${i}/p${q}_${k}.jpg`,name:`photo ${q}.jpg`,publicId:`sristi/F${i}/p${q}_${k}`});
function haat(i,o={}){const n=String(i).padStart(5,'0');const verified=i%4===0;const id='HF'+n;
 return {id,name:'ખેડૂત '+n,phone:'90000'+n,village:'Village '+(i%60),taluka:'Taluka '+(i%8),district:D[i%5],state:'Gujarat',farmerNo:`GJ-AR-26-${n}`,land:3+(i%5),landUnit:'acre',stage:verified?'verified':'verification_pending',status:'pending',enrolledDate:day(100),enrolledMonth:'Sep 2026',createdAt:iso(100),enrollmentFormSubmittedAt:iso(100),source:'form',fcId:'',crops:[{name:'Maize',area:1},{name:'Wheat',area:2}],visits:verified?[visit(i)]:null,_u:Date.now()-(2+(i%97))*864e5,...o}}
function visit(i){return {date:day(20),fc:'FC001',verifierName:'Coordinator One',claimVerifications:Object.fromEntries(Array.from({length:40},(_,k)=>['q'+k,{state:'verified',fcNote:''}])),comments:guj,photos:4,notes:'FC verification',score:70,recordedAt:iso(20),recordedById:'FC001',recordedByRole:'fc',recordedBy:'Coordinator One'}}
function conv(i,o={}){const n=String(i).padStart(5,'0');return {id:'CF'+n,farmerNo:'GJ-AR-26-'+String(50000+i),name:'ખેડૂત C'+n,phone:'80000'+n,village:'Village '+(i%60),taluka:'Taluka '+(i%8),district:D[i%5],stage:'assigned',fcId:'',juth:'Group '+(i%30),land:2,baseline:Object.fromEntries(Array.from({length:12},(_,k)=>['b'+k,{v:guj.slice(0,20),s:k}])),visits:i%3===0?[{date:day(40),fc:'FC001',scores:{a:3,b:4},notes:guj,recordedAt:iso(40)}]:null,createdAt:iso(120),_u:Date.now()-(2+(i%97))*864e5,...o}}
function build(nh,nc,o={}){const r={haatFarmers:{},convFarmers:{},forms:{},convForms:{},formPhotos:{},formsExtra:{},verifIndex:{},phoneIndex:{},farmerNos:{}};
 for(let i=1;i<=nh;i++){const f=haat(i);r.haatFarmers[f.id]=f;r.forms[f.id]={enrol:{claims:Q(89),mobile:f.phone,photos:{farm:[ph(i,1,1),ph(i,1,2)],cow:[ph(i,2,1)]},_submittedAt:iso(100)},_rev:1};if(f.visits){r.forms[f.id].verif={claims:Q(60),photos:{farm:[ph(i,3,1),ph(i,3,2)]},summary:{date:day(20)},submittedAt:iso(20)};r.verifIndex[f.id]=iso(20);f.verificationFormSubmittedAt=iso(20)}r.phoneIndex[f.phone]=f.id;r.farmerNos[f.farmerNo]={id:f.id,col:'haatFarmers'}}
 for(let i=1;i<=nc;i++){const f=conv(i);r.convFarmers[f.id]=f;if(i%2)r.convForms[f.id]={enrol:{claims:Q(30),photos:{farm:[ph('C'+i,1,1)]}},_rev:1};r.phoneIndex[f.phone]=f.id;r.farmerNos[f.farmerNo]={id:f.id,col:'convFarmers'}}
 r.activity=Object.fromEntries(Array.from({length:o.act||300},(_,i)=>['A'+String(1e6+i),{id:'A'+String(1e6+i),ts:Date.now()-i*6e5,type:'visit',html:`Verification submitted for <b>ખેડૂત ${i}</b>`,actor:'Coordinator One',actorId:'FC001',actorRole:'fc'}]));
 r.fcs={FC001:{id:'FC001',name:'Coordinator One',district:D[0]},FC002:{id:'FC002',name:'Coordinator Two',district:D[0]}};
 r.fieldCoordinators={0:{id:'FC001',name:'Coordinator One',phone:'9000000001'},1:{id:'FC002',name:'Coordinator Two',phone:'9000000002'}};
 r.meta={haats:['Haat A'],crops:['Maize','Wheat'],months:['2026-09'],states:['Gujarat'],juths:['Group 1'],blobsCleanedV2:true,authCutover:true,settings:{cloudinary:{cloudName:'testcloud',uploadPreset:'test',cloud:'testcloud',preset:'test'}}};
 r.config={users:Object.fromEntries(USERS.map(u=>['u_'+u.id,u]))};
 r.authMap=Object.fromEntries(USERS.map(u=>[u.authUid,'u_'+u.id]));
 r.loginAlias={fc1:'fc1.2'};r.authSeen={uid_fc1:{d1:{id:'fc1',mapped:true,at:1}}};
 r.incomeRecords={IR1:{id:'IR1',farmerId:'HF00001',date:day(5),amount:900,haat:'Haat A'}};
 r.verificationPlans={VP1:{id:'VP1',farmerId:'HF00005',kind:'haat',date:day(-1),fcId:'FC001'}};
 r.pendingEnrolments={HF_PUB_1:{id:'HF_PUB_1',name:'અરજી એક',source:'self-enrolled-public'}};
 r.syncTombstones={haatFarmers:{HF99999:Date.now()-9e8}};
 return r}
module.exports={USERS,U,D,haat,conv,visit,build,Q,ph,iso,day,guj};
