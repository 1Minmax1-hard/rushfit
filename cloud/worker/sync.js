// A baseline is pinned to one authenticated account. Null bodies are deletion markers.
export function syncKey(row){
 if(typeof row.kind!=='string'||typeof row.key!=='string'||!row.key||row.key.length>256||row.body===undefined)throw Error('invalid row')
 return JSON.stringify([row.kind,row.key])
}
function index(rows){
 const map=new Map()
 for(const row of rows){
  const key=syncKey(row)
  if(map.has(key))throw Error('duplicate')
  if(row.body===null)throw Error('unexpected tombstone')
  map.set(key,row)
 }
 return map
}
function group(row){
 // Preserve ledger positions as a unit. Moving or removing a food renumbers adjacent rows.
 return row.kind==='nutritionLedger'?JSON.stringify([row.kind,row.key.split('/')[0]]):syncKey(row)
}
function groups(map){
 const bucket=new Map()
 for(const key of [...map.keys()].sort()){
  const row=map.get(key),g=group(row)
  if(!bucket.has(g))bucket.set(g,[])
  bucket.get(g).push([key,row.body])
 }
 return new Map([...bucket].map(([k,v])=>[k,JSON.stringify(v)]))
}
export function reconcile(base,local,remote,choices=new Map()){
 const a=index(base),b=index(local),c=index(remote)
 const [prior,mine,theirs]=[a,b,c].map(groups)
 const conflicts=[],changes=[],merged=[]
 const useLocal=new Set()
 for(const g of new Set([...prior.keys(),...mine.keys(),...theirs.keys()])){
  const x=prior.get(g),y=mine.get(g),z=theirs.get(g)
  if(y===z||y===x)continue
  if(x===z){useLocal.add(g);continue}
  const choice=choices.get(g)
  if(choice==='local')useLocal.add(g)
  else if(choice!=='cloud')conflicts.push(g)
 }
 if(conflicts.length)return {conflicts,changes:[]}
 for(const k of new Set([...b.keys(),...c.keys()])){
  const here=b.get(k),there=c.get(k),sample=here||there
  const next=useLocal.has(group(sample))?here:there
  if(next)merged.push(next)
  if(JSON.stringify(next?.body)!==JSON.stringify(there?.body))
    changes.push({kind:sample.kind,key:sample.key,body:next?.body??null})
 }
 return {merged,changes,conflicts}
}
export async function exchange(io,base,decision){
 const local=io.read()
 const snapshot=await io.pull(base.version)
 if(!base.owner||snapshot.owner!==base.owner||!Number.isSafeInteger(base.version)||base.version<0||
    !Number.isSafeInteger(snapshot.version)||snapshot.version<base.version||snapshot.from!==base.version||
    snapshot.complete!==true||snapshot.batches.length!==snapshot.version-base.version)throw Error('invalid cursor')
 const cloud=index(base.rows)
 let cursor=base.version
 for(const batch of snapshot.batches){
  if(batch.version!==++cursor)throw Error('sequence gap')
  const seen=new Set()
  for(const row of batch.changes){
   const key=syncKey(row)
   if(seen.has(key))throw Error('duplicate change')
   seen.add(key)
   if(row.body===null)cloud.delete(key)
   else cloud.set(key,row)
  }
 }
 const signature=JSON.stringify(local)
 const current=()=>io.enabled()&&JSON.stringify(io.read())===signature
 if(!current())return {status:'retry'}
 const choices=decision?.owner===base.owner&&decision.baseVersion===base.version&&decision.version===cursor&&decision.local===signature?decision.choices:undefined
 const plan=reconcile(base.rows,local,[...cloud.values()],choices)
 if(plan.conflicts.length)return {status:'conflict',owner:base.owner,baseVersion:base.version,version:cursor,local:signature,conflicts:plan.conflicts}
 io.validate(plan.merged)
 if(!plan.changes.length&&cursor===base.version)return {status:'unchanged'}
 await io.backup()
 if(!current())return {status:'retry'}
 if(plan.changes.length){
  const ack=await io.append(base.owner,cursor,plan.changes)
  if(!ack||ack.version!==cursor+1||ack.owner!==base.owner)return {status:'retry'}
  const verify=await io.pull(cursor)
  if(verify.owner!==base.owner||verify.complete!==true||verify.from!==cursor||verify.version!==cursor+1||
    verify.batches.length!==1||verify.batches[0].version!==cursor+1||
    JSON.stringify(verify.batches[0].changes)!==JSON.stringify(plan.changes))throw Error('unverified')
  cursor++
 }
 if(!current())return {status:'retry'}
 io.commit({owner:base.owner,version:cursor,rows:plan.merged})
 return {status:'synced',version:cursor}
}
// Staged only. The caller must derive owner from the gateway and validate the reconstructed state.
export async function appendBatch(db,owner,version,changes,validate){
 if(!owner||!Number.isSafeInteger(version)||version<0||!Array.isArray(changes)||!changes.length)throw Error('invalid batch')
 const encoded=JSON.stringify(changes)
 if(new TextEncoder().encode(encoded).length>1500000)throw Error('oversize')
 const seen=new Set()
 for(const row of changes){
  const k=syncKey(row)
  if(seen.has(k))throw Error('duplicate change')
  seen.add(k)
 }
 if(await validate(owner,version,JSON.parse(encoded))!==true)throw Error('invalid projection')
 return db.prepare('INSERT INTO sync_batches(owner,version,changes) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM revisions WHERE owner=?) AND COALESCE((SELECT MAX(version) FROM sync_batches WHERE owner=?),0)=? RETURNING owner,version').bind(owner,version+1,encoded,owner,owner,version).first()
}
export async function pullBatch(db,owner,from){
 if(!owner||!Number.isSafeInteger(from)||from<0)throw Error('invalid cursor')
 const {results}=await db.prepare('SELECT version,changes FROM sync_batches WHERE owner=? AND version>? ORDER BY version').bind(owner,from).all()
 const batches=results.map(r=>({version:r.version,changes:JSON.parse(r.changes)}))
 return {owner,from,version:batches.at(-1)?.version??from,complete:true,batches}
}
