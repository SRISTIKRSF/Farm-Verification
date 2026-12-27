// Read-only check of the live app. Three page reads and one refused database read; it never writes.
// Usage: node live-check.js [minutes to wait for a new version]
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const SITE='https://sristikrsf.github.io/Farm-Verification/',repo=path.join(__dirname,'..','..');
const local=f=>fs.readFileSync(path.join(repo,f)),sha=b=>crypto.createHash('sha256').update(b).digest('hex').slice(0,16);
const want=/^const APP_VERSION = '(v\d+)'/m.exec(local('index.html').toString('utf8'))[1];
const db=/https:\/\/[a-z0-9.-]+\.firebasedatabase\.app/.exec(local('index.html').toString('utf8'))[0];
const get=async u=>{const r=require('child_process').spawnSync('curl',['-sL','-m','40','-w','\n%{http_code}',u],{maxBuffer:5e7});const b=r.stdout||Buffer.alloc(0),k=b.lastIndexOf(10);return{s:+b.subarray(k+1).toString()||0,b:b.subarray(0,Math.max(k,0))}};   // status 0 = not reachable
let bad=0;const check=(n,ok,x)=>{if(!ok)bad++;console.log((ok?'ok    ':'FAIL  ')+n+(x?'  ['+x+']':''))};
(async()=>{
  const until=Date.now()+(+process.argv[2]||0)*60000;let page,sw;
  for(;;){page=await get(SITE+'index.html?check='+Date.now()).catch(e=>({s:0,b:Buffer.from('')}));sw=await get(SITE+'sw.js?check='+Date.now()).catch(e=>({s:0,b:Buffer.from('')}));
    if((sha(page.b)===sha(local('index.html'))&&sha(sw.b)===sha(local('sw.js')))||Date.now()>until)break;await new Promise(r=>setTimeout(r,20000))}
  const live=(/^const APP_VERSION = '(v\d+)'/m.exec(page.b.toString('utf8'))||[])[1];
  const home=await get(SITE).catch(()=>({s:0}));
  check('the app address opens',home.s===200,home.s);
  check('the version is the expected one',live===want,live+', expected '+want);
  check('index.html is the same as on GitHub',sha(page.b)===sha(local('index.html')));
  check('sw.js is the same as on GitHub',sha(sw.b)===sha(local('sw.js')));
  const d=await get(db+'/prakrutik_kheti/haatFarmers.json?shallow=true').catch(e=>({s:0}));
  check('a visitor without a login is refused',d.s===401||d.s===403,d.s||'not reachable');
  console.log(bad?bad+' FAILED':'LIVE APP OK, '+live);process.exit(bad?1:0)
})();
