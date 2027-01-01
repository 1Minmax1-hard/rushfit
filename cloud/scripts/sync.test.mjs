import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {exchange,reconcile,appendBatch,pullBatch} from '../worker/sync.js'
const row=(body,key='2030-01-05',kind='water')=>({kind,key,body})
function fixture(){
 const sql=new DatabaseSync(':memory:')
 sql.exec("CREATE TABLE revisions(owner TEXT); INSERT INTO revisions VALUES('a')")
 sql.exec(readFileSync('drizzle/0003_sync.sql','utf8'))
 const db={prepare:q=>({bind:(...args)=>({first:()=>sql.prepare(q).get(...args),all:()=>({results:sql.prepare(q).all(...args)})})})}
 const base={owner:'a',version:0,rows:[row(2)]}
 const io={read:()=>[row(3)],pull:v=>pullBatch(db,'a',v),append:(...args)=>appendBatch(db,...args,()=>true),enabled:()=>true,validate(){},backup(){},commit(next){io.saved=next}}
 return {io,base,sql}
}
test('offline edit, lost receipt, retry and no duplicate',async()=>{
 const {io,base}=fixture()
 const push=io.append
 io.append=async(...args)=>{await push(...args);throw Error('offline')}
 await assert.rejects(exchange(io,base),/offline/)
 assert.equal(io.saved,undefined)
 assert.equal((await exchange(io,base)).status,'synced')
 assert.equal((await io.pull(0)).batches.length,1)
 assert.equal((await exchange(io,io.saved)).status,'unchanged')
})
test('concurrent edits of unrelated dates merge',async()=>{
 const {io,base}=fixture()
 await io.append('a',0,[row(5,'2030-01-06')])
 await exchange(io,base)
 assert.deepEqual(io.saved.rows,[row(3),row(5,'2030-01-06')])
 assert.equal(io.saved.version,2)
})
test('conflict blocks writes until explicit resolution',async()=>{
 const {io,base}=fixture()
 await io.append('a',0,[row(null)])
 const d=await exchange(io,base)
 assert.equal(d.status,'conflict')
 assert.equal(io.saved,undefined)
 d.choices=new Map([[d.conflicts[0],'cloud']])
 await exchange(io,base,d)
 assert.deepEqual(io.saved.rows,[])
})
test('same-day food edits handled together',()=>{
 const f=(id,n)=>row({position:n},'2030-01-05/'+id,'nutritionLedger')
 assert.equal(reconcile([], [f('a',0)], [f('b',0)]).conflicts.length,1)
})
test('stale version, uninitialized owner and history protection',async()=>{
 const {io,sql}=fixture()
 await io.append('a',0,[row(4)])
 assert.equal(await io.append('a',0,[row(2)]),undefined)
 assert.equal(await io.append('b',0,[row(3)]),undefined)
 assert.throws(()=>sql.exec('DELETE FROM sync_batches'))
 assert.throws(()=>sql.exec("UPDATE sync_batches SET changes='[]'"))
})
test('backup failure and account change stop sync',async()=>{
 const {io,base}=fixture()
 io.backup=()=>{throw Error('disk')}
 await assert.rejects(exchange(io,base),/disk/)
 assert.equal((await io.pull(0)).version,0)
 await assert.rejects(exchange(io,{...base,owner:'b'}),/cursor/)
})
test('local edits during write retained for next pass',async()=>{
 const {io,base}=fixture(),push=io.append
 io.append=async(...args)=>{io.read=()=>[row(7)];return push(...args)}
 assert.equal((await exchange(io,base)).status,'retry')
 assert.equal(io.saved,undefined)
 assert.equal((await exchange(io,base)).status,'conflict')
})
test('a different account or baseline cannot reuse a conflict choice',async()=>{
 const {io,base}=fixture()
 await io.append('a',0,[row(4)])
 const d=await exchange(io,base)
 d.choices=new Map([[d.conflicts[0],'local']])
 for(const change of [{owner:'b'},{baseVersion:1},{version:2}]){
  assert.equal((await exchange(io,base,{...d,...change})).status,'conflict')
 }
 assert.equal((await io.pull(0)).version,1)
})
test('unverified receipt never advances the local baseline',async()=>{
 const {io,base}=fixture(),read=io.pull
 io.pull=async v=>{
  const result=await read(v)
  if(result.batches.length)result.batches[0].changes=[row(42)]
  return result
 }
 await assert.rejects(exchange(io,base),/unverified/)
 assert.equal(io.saved,undefined)
})
