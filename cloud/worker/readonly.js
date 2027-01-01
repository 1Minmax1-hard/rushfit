async function readOnlyMcp(req,db,user){
 if(req.method!=='POST')return new Response(null,{status:405,headers})
 if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return new Response(null,{status:415,headers})
 const m=await req.json().catch(()=>null)
 const id=typeof m?.id==='string'||Number.isSafeInteger(m?.id)?m.id:null
 const reply=(result,error)=>Response.json({jsonrpc:'2.0',id,...(error?{error}:{result})},{headers})
 if(!m||m.jsonrpc!=='2.0'||typeof m.method!=='string')return reply(null,{code:-32600,message:'Invalid request'})
 const tools=['knight','coach'].map(scope=>({
  name:'rushfit_'+scope,
  description:(scope==='knight'?'Daily plan and activity status only.':'Daily activity, training, nutrition, recovery and weight summary.')+' Local calendar date. Unknown is not rest. Plans do not prove completion. Latest synced data only.',
  inputSchema:{type:'object',properties:{date:{type:'string',pattern:'^20[0-9]{2}-[0-9]{2}-[0-9]{2}$'}},required:['date'],additionalProperties:false},
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}
 }))
 tools.push({
  name:'rushfit_propose',description:'Submit up to 20 changes for review in RushFit. No direct writes to records. Use current summary version. Water is total cups of 250 ml, weights in kg, activityDays accepts unlogged, intentional_rest or no_activity. Null requests deletion. Requires personal confirmation in RushFit within 10 minutes.',
  inputSchema:{type:'object',additionalProperties:false,required:['version','items'],properties:{
   version:{type:'integer',minimum:0},items:{type:'array',minItems:1,maxItems:20,items:{type:'object',additionalProperties:false,required:['kind','date','value'],properties:{
    kind:{type:'string',enum:['water','weights','activityDays']},date:{type:'string'},value:{anyOf:[{type:'number'},{type:'string'},{type:'null'}]}
   }}}
  }},annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false}
 })
 if(m.method==='server/discover')return reply({supportedVersions:['2026-07-28'],capabilities:{tools:{}}})
 if(m.method==='tools/list')return reply({tools})
 if(m.method!=='tools/call')return reply(null,{code:-32601,message:'Method not found'})
 const {name,arguments:a}=m.params??{}
 const fail=text=>reply({isError:true,content:[{type:'text',text}]})
 if(name==='rushfit_propose'){
  try{
   if(Object.keys(a).sort().join()!=='items,version')return fail('invalid_request')
   const patch=safePatch(a.items)
   const state=await snapshot(db,user)
   if(state.version!==a.version)return fail('version_conflict')
   const preview=await propose(db,user,state,'ai',patch)
   return reply({content:[{type:'text',text:JSON.stringify(preview)}]})
  }catch{return fail('proposal_rejected')}
 }
 if(!tools.some(t=>t.name===name)||!a||Object.keys(a).join()!=='date'||typeof a.date!=='string'||!/^20\d\d-\d\d-\d\d$/.test(a.date)||!Number.isFinite(Date.parse(a.date))||new Date(a.date).toISOString().slice(0,10)!==a.date)return fail('invalid_request')
 try{
  const data=dailyBrief(await scopedDay(db,user,a.date,name.slice(8)),a.date,name.slice(8))
  return reply({content:[{type:'text',text:JSON.stringify(data)}]})
 }catch{return fail('summary_unavailable')}
}

// One SQLite statement gives a consistent source version and latest body per requested key.
// The metadata row distinguishes an existing account with no activity from an absent account.
async function scopedDay(db,user,date,scope){
 const monday=new Date(date),i=(monday.getUTCDay()+6)%7
 monday.setUTCDate(monday.getUTCDate()-i)
 const plan=monday.toISOString().slice(0,10)+'/'+i
 const kinds=scope==='knight'?"'activityDays','logs','cardio','dailySnapshots'":"'activityDays','logs','cardio','dailySnapshots','trainingFeedback','wellness','water','weights'"
 const where="((kind IN ("+kinds+") AND k=?2) OR (kind='plans' AND k=?3)"+(scope==='coach'?" OR (kind='nutritionLedger' AND substr(k,1,11)=?2||'/')":"")+")"
 const q=`WITH base AS (
 SELECT kind,record_key k,body,0 v FROM revisions WHERE owner=?1 AND revision=1
 ), edits AS (
 SELECT j.value->>'kind' kind,j.value->>'key' k,j.value->'body' body,s.version v
 FROM sync_batches s,json_each(s.changes) j WHERE s.owner=?1
 ), selected AS (
 SELECT * FROM base WHERE ${where} UNION ALL SELECT * FROM edits WHERE ${where}
 ), ranked AS (
 SELECT *,row_number() OVER(PARTITION BY kind,k ORDER BY v DESC) rn FROM selected
 )
 SELECT 'meta' kind,'' k,count(*) body,coalesce(max(version),0) v FROM sync_batches WHERE owner=?1
 HAVING EXISTS(SELECT 1 FROM revisions WHERE owner=?1)
 UNION ALL SELECT kind,k,body,v FROM ranked WHERE rn=1 AND body<>'null'`
 const {results}=await db.prepare(q).bind(user,date,plan).all()
 const meta=results[0]
 if(!meta||meta.kind!=='meta'||meta.v!==meta.body)throw Error('missing history')
 const rows=results.slice(1).map(r=>({kind:r.kind,key:r.k,body:JSON.parse(r.body)}))
 return {version:meta.v,rows,complete:true}
}
