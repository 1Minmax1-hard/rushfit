async function snapshot(db,user){
 const {results}=await db.prepare('SELECT kind,record_key AS key,body FROM revisions WHERE owner=? AND revision=1').bind(user).all()
 if(!results.length)throw Error('empty')
 const map=index(results.map(r=>({...r,body:JSON.parse(r.body)})))
 const history=await pullBatch(db,user,0)
 let version=0
 for(const batch of history.batches){
  if(batch.version!==++version)throw Error('history gap')
  applyChanges(map,batch.changes)
 }
 return {owner:user,version:history.version,rows:[...map.values()]}
}
function applyChanges(map,changes){
 for(const r of changes){
  if(Object.keys(r).sort().join()!=='body,key,kind')throw Error('fields')
  const k=syncKey(r)
  if(r.body===null)map.delete(k);else map.set(k,r)
 }
}
async function privateRoute(req,db,user,url,scope){
 const deny=status=>new Response(null,{status,headers})
 if(req.method==='GET'){
  const name=url.pathname.slice(5)||'index.html'
  if(!Object.hasOwn(shell,name))return deny(404)
  const [type,data]=shell[name]
  return new Response(type==='image/png'?Uint8Array.from(atob(data),c=>c.charCodeAt(0)):name==='index.html'?data.replaceAll('__RF_SCOPE__',scope):data,{headers:{'Content-Type':type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'"}})
 }
 if(req.method!=='POST'||url.pathname!=='/app/sync'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return deny(403)
 const reply=data=>Response.json(data,{headers})
 try{
  const args=await req.json()
  if(['history','review','confirm','reject','recover','undo'].includes(args.op))return await recovery(db,user,args)
  if(args.op==='start')return reply(await snapshot(db,user))
  if(args.owner!==user)return deny(403)
  if(args.op==='pull'){
   const data=await pullBatch(db,user,args.version)
   if(!data.batches.length){
    const last=await db.prepare('SELECT COALESCE(MAX(version),0) v FROM sync_batches WHERE owner=?').bind(user).first()
    if(last.v!==args.version)return deny(409)
   }
   return reply(data)
  }
  if(args.op!=='append')return deny(400)
  const current=await snapshot(db,user)
  if(current.version!==args.version)return deny(409)
  await protect(db,current,false)
  const ack=await appendBatch(db,user,args.version,args.changes,(_,v,changes)=>{
    const map=index(current.rows)
    applyChanges(map,changes)
    validateRows([...map.values()])
    return true
  })
  return ack?reply(ack):deny(409)
 }catch{return deny(422)}
}
