import {summarize} from '../worker/compact.js'
export function dailyBrief(snapshot,date,audience){
 if(!['knight','coach'].includes(audience)||!/^20\d\d-\d\d-\d\d$/.test(date)||
    !Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('invalid request')
 if(!Number.isSafeInteger(snapshot.version)||snapshot.version<0||!Array.isArray(snapshot.rows)||(!snapshot.rows.length&&snapshot.complete!==true))throw Error('missing snapshot')
 const d=new Date(date),i=(d.getUTCDay()+6)%7
 d.setUTCDate(d.getUTCDate()-i)
 const keyPlan=d.toISOString().slice(0,10)+'/'+i
 const day={},seen=new Set()
 let plan,frozen
 for(const {kind,key,body} of snapshot.rows){
  if(body==null||seen.has(kind+'/'+key))throw Error('invalid snapshot')
  seen.add(kind+'/'+key)
  if(kind==='plans'&&key===keyPlan)plan=body
  if(kind==='dailySnapshots'&&key===date)frozen=body.plan
  if(key===date&&['activityDays','logs','cardio','trainingFeedback','wellness','water','weights'].includes(kind))day[kind]=body
  if(audience==='coach'&&kind==='nutritionLedger'&&key.startsWith(date+'/')){
   if(body.date!==date||key!==date+'/'+body.entry.id)throw Error('ledger mismatch')
   ;(day.nutritionLedger??=[]).push(body.entry)
  }
 }
 day.plan=frozen??plan
 const {activity,training,nutrition,recovery,weight,plan:planned}=summarize(day,'daily')
 const result={date,version:snapshot.version,activity,plan:planned}
 return audience==='knight'?result:{...result,training,nutrition,recovery,weight}
}
