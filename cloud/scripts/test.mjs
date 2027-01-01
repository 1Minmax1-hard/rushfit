import {createHash} from 'node:crypto'
const scope=u=>createHash('sha256').update(u).digest('hex')
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {default:app}=await import('../dist/server/index.js')
const db=new DatabaseSync(':memory:')
for(const query of readFileSync('drizzle/0000_private.sql','utf8').split('--> statement-breakpoint'))db.exec(query)
db.exec(readFileSync('drizzle/0001_rehearsal.sql','utf8'))
db.exec(readFileSync('drizzle/0002_first.sql','utf8'))
let fail=false
const DB={prepare:q=>({first:()=>db.prepare(q).get(),run:()=>db.prepare(q).run(),all:()=>db.prepare(q).all()}),
 batch:steps=>{
  db.exec('BEGIN')
  try{
   const results=steps.map((s,i)=>{
    if(fail&&i===5)throw Error('interrupted')
    return {results:s.all()}
   })
   db.exec('COMMIT')
   return results
  }catch(e){db.exec('ROLLBACK');throw e}
 }}
const call=(path,method='GET',user='test')=>app.fetch(new Request('https://local'+path,{method,headers:{'oai-authenticated-user-id':user}}),{DB})
assert.equal((await call('/','GET','')).status,401)
assert.equal((await call('/status','GET','')).status,401)
assert.equal((await call('/status','GET','a,b')).status,401)
assert.equal((await call('/status?owner=another')).status,404)
for(const path of ['/records','/status','/demo-sync']){
 for(const method of ['POST','PUT','PATCH','DELETE'])assert.equal((await call(path,method)).status,405)
}
const status=await call('/status')
assert.match(status.headers.get('Cache-Control'),/no-store/)
assert.equal(status.headers.get('Access-Control-Allow-Origin'),null)
assert.equal((await call('/demo')).status,404)
assert.equal((await call('/records')).status,404)
assert.equal((await call('/mcp','POST')).status,JSON.parse(readFileSync('.openai/hosting.json','utf8')).capabilities?.includes('mcp')?415:405)
assert.equal((await call('/','POST')).status,405)
assert.equal((await call('/')).status,200)
assert.deepEqual(await (await call('/status')).json(),{schemaReady:true,deviceSync:true,aiProposals:true,firstImport:true})
assert.throws(()=>db.exec("INSERT INTO revisions(owner,kind,record_key,revision,body) VALUES('test','water','2030-01-05',2,'0')"),/first import only/)
assert.equal(db.prepare('SELECT count(*) n FROM revisions').get().n,0)
assert.equal((await call('/rehearsal')).status,404)
import vm from 'node:vm'
const env=vm.runInNewContext(readFileSync('worker/validator.js','utf8').split('const checked=checkRecoveryCopy')[0]+'return {S};} projectBackup()', {TextEncoder,structuredClone,Blob})
env.S.water={'2030-01-05':3}
const sample=JSON.stringify(env.S)
const project=vm.runInNewContext(readFileSync('worker/validator.js','utf8')+';projectBackup',{TextEncoder,structuredClone,Blob})
const encoded=JSON.stringify(project(sample))
const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(encoded)))).join('-')


const DB2={prepare:q=>({first:()=>db.prepare(q).get(),bind:(...args)=>({all:()=>({results:db.prepare(q).all(...args)}),first:()=>db.prepare(q).get(...args),run:()=>db.prepare(q).run(...args)})})}
const post=(path='/import',body=sample,user='a',origin='https://local')=>app.fetch(new Request('https://local'+path,{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':user,'x-rushfit-check':hash,'x-rushfit-scope':scope(user)},body}),{DB:DB2})
assert.equal((await post('/import',sample,'a','https://other')).status,403)
assert.equal((await post('/import','{}')).status,422)
assert.equal((await post('/verify')).status,409)
assert.equal((await post()).status,200)
assert.equal((await post()).status,200)
assert.equal((await post('/verify')).status,200)
assert.equal((await post('/verify',sample,'b')).status,409)
assert.equal(db.prepare('select count(*) n from revisions').get().n,5)
console.log('PASS import, verification, repeat, isolation')

const input={},button={},out={dataset:{scope:scope('phone')}}
let calls=0
const js=await (await call('/check.js')).text()
vm.runInNewContext(js,{TextEncoder,structuredClone,Blob,crypto,document:{querySelector:s=>s==='input'?input:s==='button'?button:out},fetch:(path,opt)=>{calls++;return app.fetch(new Request('https://local'+path,{...opt,headers:{...opt.headers,origin:'https://local','oai-authenticated-user-id':'phone'}}),{DB:DB2})}})
input.files=[{text:async()=>sample,size:sample.length}]
await input.onchange()
assert.equal(calls,0)
assert.equal(button.disabled,false)
await button.onclick()
assert.equal(calls,2)
assert.match(out.textContent,/核对通过/)
env.S.water['2030-01-05']=9
input.files=[{text:async()=>JSON.stringify(env.S),size:sample.length}]
await input.onchange()
await button.onclick()
assert.match(out.textContent,/未覆盖/)
assert.equal((await post('/verify',sample,'phone')).status,200)
console.log('PASS client preview, confirmation, independent readback and conflict')

db.exec(readFileSync('drizzle/0003_sync.sql','utf8'))
db.exec(readFileSync('drizzle/0004_recovery.sql','utf8'))
const syncCall=(args)=>app.fetch(new Request('https://local/app/sync',{method:'POST',headers:{origin:'https://local','x-rushfit-scope':scope('phone'),'content-type':'application/json','oai-authenticated-user-id':'phone'},body:JSON.stringify(args)}),{DB:DB2})
const initial=await (await syncCall({op:'start'})).json()
assert.equal(initial.rows.length,5)
const edit={op:'append',owner:'phone',version:0,changes:[{kind:'water',key:'2030-01-05',body:6}]}
assert.equal((await syncCall({...edit,owner:'b'})).status,403)
assert.equal((await syncCall(edit)).status,200)
assert.equal((await syncCall(edit)).status,409)
assert.equal((await syncCall({...edit,version:1,changes:[{...edit.changes[0],body:-1}]})).status,422)
assert.equal((await (await syncCall({op:'start'})).json()).rows.find(x=>x.kind==='water').body,6)
console.log('PASS private snapshot, update, second device, stale write and invalid body')
const local=new Map();vm.runInNewContext(readFileSync('worker/validator.js','utf8').split('const checked=checkRecoveryCopy')[0]+'return S;} projectBackup()', {TextEncoder,structuredClone,Blob})
const ctx=vm.createContext({structuredClone,TextEncoder,Blob,AbortSignal,localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v)},location:{reload(){}},fetch:(path,opt)=>syncCall(JSON.parse(opt.body)),el:()=>null,setInterval(){},document:{getElementById(){return null},addEventListener(){}},render(){},toast(){}})
const shellPage=await (await call('/app/')).text()
assert(shellPage.includes('rushfit.account.'+scope('test')+'.v1'))
assert(!shellPage.includes('__RF_SCOPE__'))
assert(!shellPage.includes('.chatgpt.site'))
assert.equal((await call('/app/sw.js')).status,404)
assert((await (await call('/import')).text()).includes('data-scope="'+scope('test')+'"'))
const device=shellPage.slice(shellPage.indexOf('function syncKey(row)'),shellPage.indexOf('claimWriter(function(){'))
assert.ok(device.includes('startPrivate'))
const prefix=readFileSync('worker/validator.js','utf8').split('const checked=checkRecoveryCopy')[0].split('const localStorage=')[1].split('setInterval=()=>{};')[1]
vm.runInContext("const window={addEventListener(){}};"+prefix+"\n"+device+"\nwindow.RushFit={};function init(){};function storageStatus(){};var sessionCursor=null;function schedulePrivate(){}",ctx)
await vm.runInContext('startPrivate()',ctx)
assert.equal(JSON.parse(local.get(ctx.KEY)).water['2030-01-05'],6)
vm.runInContext("S=readBackup(baseRaw);started=true;S.water['2030-01-05']=8;writeState(JSON.stringify(S))",ctx)
await vm.runInContext("runPrivate()",ctx)
assert.equal(JSON.parse(local.get(ctx.KEY+'.baseline')).version,2)
assert.equal((await (await syncCall({op:'start'})).json()).rows.find(x=>x.kind==='water').body,8)
const replacement=JSON.parse(local.get(ctx.KEY))
delete replacement.water['2030-01-05']
let warning=''
ctx.confirm=message=>{warning=message;return false}
assert.equal(ctx.approveReplacement(replacement),false)
assert.match(warning,/标记删除 1 条/)
assert.equal(JSON.parse(local.get(ctx.KEY)).water['2030-01-05'],8)
ctx.confirm=()=>true
assert.equal(ctx.approveReplacement(replacement),true)
ctx.confirm=()=>{local.set(ctx.KEY,'stale');return true}
assert.equal(ctx.approveReplacement(replacement),false)
console.log('PASS built device bootstrap, upload and safe restore confirmation')
if(JSON.parse(readFileSync('.openai/hosting.json','utf8')).capabilities?.includes('mcp')){
 const rpc=async(method,params={},user='phone')=>app.fetch(new Request('https://local/mcp',{method:'POST',headers:{'oai-authenticated-user-id':user,'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}),{DB:DB2})
 const date='2030-01-05'
 const query=async(name,args={date},user)=> (await (await rpc('tools/call',{name,arguments:args},user)).json()).result
 const before=db.prepare('select total_changes() n').get().n
 assert.equal((await rpc('tools/list',{},'')).status,401)
 assert.equal((await (await rpc('server/discover')).json()).result.supportedVersions[0],'2026-07-28')
 assert.deepEqual((await (await rpc('tools/list')).json()).result.tools.map(t=>t.name),['rushfit_knight','rushfit_coach','rushfit_propose'])
 const knight=JSON.parse((await query('rushfit_knight')).content[0].text)
 assert.deepEqual(Object.keys(knight),['date','version','activity','plan'])
 assert.equal(knight.version,2)
 const coach=async owner=>JSON.parse((await query('rushfit_coach',{date},owner)).content[0].text)
 assert.equal((await coach('phone')).nutrition.waterMl,2000)
 assert.equal((await coach('a')).nutrition.waterMl,750)
 assert.equal((await query('rushfit_coach',{date},'missing')).isError,true)
 for(const args of [{date,owner:'a'},{date:'2030-02-29'},{date,write:true},{}])assert.equal((await query('rushfit_coach',args)).isError,true)
 assert.equal((await query('demo_write')).isError,true)
 assert.equal(db.prepare('select total_changes() n').get().n,before)
 const emptyDay=JSON.parse((await query('rushfit_coach',{date:'2030-01-06'})).content[0].text)
 assert.equal(emptyDay.activity.status,'unconfirmed')
 assert.equal(emptyDay.nutrition,null)
 await (await import('./recovery-cases.mjs')).exercise({db,query,syncCall,app,DB2})
 console.log('PASS read-only MCP, scoped summaries, isolation, bad dates, no writes')
}
db.exec('DROP TRIGGER first_import_only')
assert.equal((await call('/status')).status,503)
console.log('PASS: private schema, closed routes, insert guard, empty database and missing guard')
