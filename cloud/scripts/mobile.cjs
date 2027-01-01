const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process'),os=require('os'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(root,'.test-profile-')),sleep=n=>new Promise(r=>setTimeout(r,n));
let port,chrome,base,count=0;

let app,DB,user='alice',sample,errors=[]
const server=http.createServer(async(req,res)=>{
 try{
 const chunks=[];for await(const chunk of req)chunks.push(chunk)
 const headers={...req.headers,'oai-authenticated-user-id':user}
 const r=await app.fetch(new Request(base.slice(0,-1)+req.url,{method:req.method,headers,body:chunks.length?Buffer.concat(chunks):undefined}),{DB})
 let body=Buffer.from(await r.arrayBuffer())
 if(req.url==='/app/'){
 let html=body.toString(),i=html.lastIndexOf('})();')
 body=Buffer.from(html.slice(0,i)+'window.probe={get state(){return S},save,runPrivate,openHistory,render,KEY,get notice(){return privateNotice}};'+html.slice(i))
 }
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(body)
 }catch(e){errors.push(String(e));res.writeHead(500);res.end()}
})
async function tab(route="",width=390,height=844){
let t=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json(),ws=new WebSocket(t.webSocketDebuggerUrl),id=0,m=new Map();
await new Promise(r=>ws.onopen=r);ws.onmessage=e=>{let v=JSON.parse(e.data);if(m.has(v.id)){m.get(v.id)(v.result);m.delete(v.id)}};
let call=(method,params={})=>new Promise(r=>{m.set(++id,r);ws.send(JSON.stringify({id,method,params}))});
let ev=async expression=>{let v=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(v.exceptionDetails.exception?.description||expression);return v.result.value};
await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:width<600?3:1,mobile:width<600});
let check=async (label,e)=>{for(let i=0;i<60;i++){try{if(await ev(e)){console.log('PASS',++count,label);return}}catch{}await sleep(80)}throw Error(label+' '+await ev('document.body.innerText.slice(0,200)'))};
await call('Page.navigate',{url:base+route});return{call,ev,check,close:()=>call('Page.close')}}
async function test(){
 app=(await import('../dist/server/index.js')).default
 const {DatabaseSync}=require('node:sqlite'),db=new DatabaseSync(':memory:')
 for(let f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8'))
 DB={prepare:q=>({first:()=>db.prepare(q).get(),bind:(...args)=>({all:()=>({results:db.prepare(q).all(...args)}),first:()=>db.prepare(q).get(...args),run:()=>db.prepare(q).run(...args)})})}
 sample=require('node:vm').runInNewContext(fs.readFileSync('worker/validator.js','utf8').split('const checked=checkRecoveryCopy')[0]+'return S;} projectBackup()', {TextEncoder,structuredClone,Blob})

await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port+'/';
chrome=spawn(process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--disable-extensions','--disable-features=msEdgeFirstRunExperience,msEdgeWelcomePage','--disable-gpu','--disable-background-networking','--no-first-run','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
chrome.stderr.resume();await sleep(1400);let file=path.join(profile,'DevToolsActivePort');for(let i=0;i<50&&!fs.existsSync(file);i++)await sleep(100);port=fs.readFileSync(file,'utf8').split(/\s/)[0];



 for(const [name,cups,width] of [['alice',3,320],['bob',6,430]]){
 user=name;sample.water={'2030-01-05':cups}
 let p=await tab('import',width,850)
 await p.check('import form','!!document.querySelector("input")?.onchange')
 await p.ev('(()=>{let f=document.querySelector("input"),d=new DataTransfer();d.items.add(new File(['+JSON.stringify(JSON.stringify(sample))+'],"example.json"));f.files=d.files;return f.onchange()})()')
 await p.check('preview only','!document.querySelector("button").disabled')
 assert.equal(db.prepare("SELECT count(*) n FROM revisions WHERE owner=?").get(user).n,0)
 await p.ev('document.querySelector("button").click()')
 await p.check('verified','document.querySelector("#result").textContent.includes("核对通过")')
 await p.close()
 p=await tab('app/',width,850)
 await p.check('account-specific load '+name,'window.probe?.state?.water?.["2030-01-05"]==='+cups+' && !!document.querySelector(".today-hero")')
 await p.ev('probe.state.ui.view="plugins";probe.render()')
 await p.check('collapsed sync','document.querySelector(".rf-sync")?.open===false')
 await p.ev('probe.state.water["2030-01-05"]++;probe.save()')
 await p.check('automatic upload '+name,'JSON.parse(localStorage.getItem(probe.KEY+".baseline")).rows.find(r=>r.kind==="water").body==='+ (cups+1))
 await p.ev('document.querySelector("[data-action=historyReview]").click()')
 await p.check('history','!!document.querySelector("dialog[open]")?.innerText.includes("UTC")')
 if(name==='alice'){
 const invoke=async(name,args)=>{
  const res=await app.fetch(new Request(base+'mcp',{method:'POST',headers:{'oai-authenticated-user-id':user,'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})}),{DB})
  const answer=(await res.json()).result
  assert(!answer.isError,answer.content[0].text)
  return JSON.parse(answer.content[0].text)
 }
 const date='2030-01-05',coach=()=>invoke('rushfit_coach',{date})
 const prior=await coach()
 await invoke('rushfit_propose',{version:prior.version,items:[{kind:'water',date,value:5}]})
 assert.equal((await coach()).nutrition.waterMl,1000)
 await p.ev('document.querySelector("dialog[open]").close();probe.openHistory()')
 const click=async text=>{
  const selector='[...document.querySelectorAll("dialog[open] button")].find(b=>b.textContent.startsWith('+JSON.stringify(text)+'))'
  await p.check(text,'!!'+selector)
  await p.ev(selector+'.click()')
 }
 await click('查看 ai');await click('确认写入')
 await p.check('AI confirmed and synced','probe.state.water["2030-01-05"]===5')
 assert.equal((await coach()).nutrition.waterMl,1250)
 await click('查看历史');await click('预览撤销');await click('确认写入')
 await p.check('undo and sync','probe.state.water["2030-01-05"]===4')
 assert.equal((await coach()).nutrition.waterMl,1000)
 user='bob'
 assert.equal(await p.ev('fetch("/app/sync",{method:"POST",headers:{"Content-Type":"application/json","X-RushFit-Scope":probe.KEY.split(".")[2]},body:JSON.stringify({op:"start"})}).then(r=>r.status)'),403)
 }
 await p.close()
 }
 user='alice';let p=await tab('app/',430,850);await p.check('account switch back','window.probe?.state.water["2030-01-05"]===4')
 await p.close();assert.deepEqual(errors,[])
}
function cleanupProfile(){
  try{
    if(!fs.existsSync(profile))return;
    const resolved=fs.realpathSync(profile),tempRoot=fs.realpathSync(root);
    if(path.dirname(resolved)!==tempRoot||!path.basename(resolved).startsWith('.test-profile-')||fs.lstatSync(profile).isSymbolicLink())throw Error('Unexpected temporary profile path');
    fs.rmSync(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }catch(error){console.warn('Temporary browser profile cleanup deferred:',error.message);}
}
let timeout=setTimeout(()=>{chrome?.kill();setTimeout(()=>{cleanupProfile();process.exit(2)},400)},55000);
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{clearTimeout(timeout);chrome?.kill();server.close();setTimeout(()=>{cleanupProfile();process.exit(process.exitCode||0)},400)});
