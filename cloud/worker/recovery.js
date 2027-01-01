// Never trust a client-supplied owner or inverse.
const checkpointHash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).join('-')
async function loadPoint(db,owner,v){
 const p=await db.prepare('SELECT data,digest FROM checkpoints WHERE owner=? AND version=?').bind(owner,v).first()
 if(!p||await checkpointHash(p.data)!==p.digest)throw Error('backup unavailable')
 const rows=JSON.parse(p.data)
 validateRows(rows)
 return rows
}
async function protect(db,state,force){
 const {owner,version,rows}=state
 if(!force){
  const found=await db.prepare("SELECT version FROM checkpoints WHERE owner=? AND version<=? AND version>? AND date(saved_at)=date('now') ORDER BY version DESC LIMIT 1").bind(owner,version,version-20).first()
  if(found){await loadPoint(db,owner,found.version);return}
 }
 const data=JSON.stringify(rows)
 if(new TextEncoder().encode(data).length>1800000)throw Error('backup too large')
 await db.prepare('INSERT OR IGNORE INTO checkpoints(owner,version,data,digest) VALUES(?,?,?,?)').bind(owner,version,data,await checkpointHash(data)).run()
 if(JSON.stringify(await loadPoint(db,owner,version))!==data)throw Error('backup mismatch')
}
function safePatch(items){
 if(!Array.isArray(items)||!items.length||items.length>20)throw Error('batch')
 const keys=new Set()
 return items.map(x=>{
  if(!x||Object.keys(x).sort().join()!=='date,kind,value')throw Error('fields')
  const {kind,date:key,value}=x
  if(!['weights','water','activityDays'].includes(kind)||typeof key!=='string'||!/^20\d\d-\d\d-\d\d$/.test(key)||new Date(key).toISOString().slice(0,10)!==key||keys.has(kind+key))throw Error('key')
  keys.add(kind+key)
  if(value===null)return {kind,key,body:null}
  if(kind==='activityDays'){
   if(!['unlogged','intentional_rest','no_activity'].includes(value))throw Error('status')
   return {kind,key,body:{status:value,updatedAt:Date.now(),reason:''}}
  }
  if(kind==='water'?(!Number.isSafeInteger(value)||value<0||value>100):(!Number.isFinite(value)||value<=0||value>600))throw Error('value')
  return {kind,key,body:value}
 })
}
function previewChanges(rows,patch){
 const map=index(rows),diff=[]
 for(const r of patch){
  const before=map.get(syncKey(r))?.body??null
  if(JSON.stringify(before)===JSON.stringify(r.body))continue

  diff.push({kind:r.kind,key:r.key,before,after:r.body})
 }
 if(!diff.length)throw Error('unchanged')
 applyChanges(map,patch)
 validateRows([...map.values()])
 return diff
}
async function propose(db,user,state,action,patch){
 if(action==='ai'&&patch.some(r=>r.kind==='activityDays'&&index(state.rows).get(syncKey(r))?.body.status==='deferred'))throw Error('linked plan')
 const diff=previewChanges(state.rows,patch)
 const id=crypto.randomUUID(),expires=Date.now()+600000
 await db.prepare('DELETE FROM proposals WHERE owner=? AND (expires<=? OR base<>?)').bind(user,Date.now(),state.version).run()
 await db.prepare('INSERT INTO proposals(owner,id,base,action,patch,expires) VALUES(?,?,?,?,?,?)').bind(user,id,state.version,action,JSON.stringify(patch),expires).run()
 return {id,action,version:state.version,expires,diff}
}
async function recovery(db,user,a){
 const reply=(v,s=200)=>Response.json(v,{status:s,headers})
 if(a.op==='history'){
  const history=await db.prepare('SELECT version,source,saved_at,json_array_length(changes) n FROM sync_batches WHERE owner=? AND version<? ORDER BY version DESC LIMIT 30').bind(user,a.before??Number.MAX_SAFE_INTEGER).all()
  const points=await db.prepare('SELECT version,saved_at FROM checkpoints WHERE owner=? ORDER BY version DESC LIMIT 30').bind(user).all()
  const pending=await db.prepare('SELECT id,action,base FROM proposals WHERE owner=? AND expires>? AND base=COALESCE((SELECT max(version) FROM sync_batches WHERE owner=?),0) ORDER BY expires DESC LIMIT 20').bind(user,Date.now(),user).all()
  return reply({history:history.results,points:points.results,pending:pending.results})
 }
 if(a.op==='reject'){
  await db.prepare('DELETE FROM proposals WHERE owner=? AND id=?').bind(user,a.id).run()
  return reply({closed:true})
 }
 const state=await snapshot(db,user)
 if(a.op==='undo'||a.op==='recover'){
  if(!Number.isSafeInteger(a.version)||a.version<0||a.version>state.version)return reply({},400)
  const undo=a.op==='undo'
  const original=await loadPoint(db,user,a.version-(undo?1:0))
  const target=index(original),now=index(state.rows)
  let ids=new Set([...target.keys(),...now.keys()])
  if(undo){
   const event=await db.prepare('SELECT changes FROM sync_batches WHERE owner=? AND version=? AND source<>?').bind(user,a.version,'device').first()
   if(!event)return reply({},409)
   const edits=JSON.parse(event.changes)
   ids=new Set(edits.map(syncKey))
   for(const r of edits)if(JSON.stringify(now.get(syncKey(r))?.body??null)!==JSON.stringify(r.body))return reply({},409)
  }
  const patch=[]
  for(const k of ids){
   const r=target.get(k),old=now.get(k)
   if(JSON.stringify(r?.body)!==JSON.stringify(old?.body))patch.push(r??{...old,body:null})
  }
  return reply(await propose(db,user,state,a.op+':'+a.version,patch))
 }
 const p=await db.prepare('SELECT * FROM proposals WHERE owner=? AND id=? AND expires>? AND base=?').bind(user,a.id,Date.now(),state.version).first()
 if(!p)return reply({},409)
 const patch=JSON.parse(p.patch),diff=previewChanges(state.rows,patch)
 const risk=diff.length>1||diff.some(x=>x.after===null)||p.action.startsWith('recover:')
 if(a.op==='review')return reply({id:p.id,action:p.action,version:p.base,diff,risk})
 if(a.op!=='confirm'||a.version!==p.base||a.approve!==true||(risk&&a.extra!==true))return reply({},403)
 if(new TextEncoder().encode(p.patch).length>1500000)return reply({},413)
 await protect(db,state,true)
 const ack=await db.prepare('INSERT INTO sync_batches(owner,version,changes,source,ticket) SELECT owner,base+1,patch,action,id FROM proposals WHERE owner=? AND id=? AND expires>? AND base=? AND base=COALESCE((SELECT max(version) FROM sync_batches WHERE owner=?),0) RETURNING version').bind(user,p.id,Date.now(),p.base,user).first()
 if(!ack)return reply({},409)
 const saved=await db.prepare('SELECT changes FROM sync_batches WHERE owner=? AND version=?').bind(user,ack.version).first()
 if(saved?.changes!==p.patch)throw Error('unverified')
 return reply({verified:true,version:ack.version})
}
