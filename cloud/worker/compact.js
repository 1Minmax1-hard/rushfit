// Compact views contain no user-supplied names, notes, raw identifiers or profile defaults.
export const views=['daily','activity','training','nutrition','recovery','weight','plan','changes']
const round2=n=>Math.round(n*100)/100
function activity(day){
 const mark=day.activityDays
 const lift=!!day.logs?.items.some(it=>it.sets.some(s=>s.done))
 const cardio=!!day.cardio?.length
 const status=lift||cardio?'activity_logged':mark?.status??'unconfirmed'
 const result={status}
 if(mark?.status==='unlogged')result.details=lift||cardio?'partial':'missing'
 if(mark?.status==='deferred')result.deferredTo=mark.to
 if((lift||cardio)&&mark&&['intentional_rest','no_activity'].includes(mark.status)){
   result.needsReview=true
   result.userStatus=mark.status
 }
 return result
}
function training(day){
 let sets=0,volume=0,reps=0,seconds=0,bodyweightReps=0,unknown=0
 for(const item of day.logs?.items??[])for(const s of item.sets){
   if(!s.done)continue
   sets++
   if(!(s.r>0))continue
   if(item.measure==='timed')seconds+=s.r
   else if(item.measure==='bodyweight')bodyweightReps+=s.r
   else if(item.measure==='external'&&s.w>0){volume+=s.r*s.w;reps+=s.r}
   else unknown++
 }
 const out={}
 if(sets)out.completedSets=sets
 if(reps)Object.assign(out,{externalReps:reps,volumeKg:round2(volume),weightedMeanKg:round2(volume/reps)})
 if(seconds)out.seconds=seconds
 if(bodyweightReps)out.bodyweightReps=bodyweightReps
 if(unknown)out.unclassifiedSets=unknown
 if(day.cardio?.length){
   const times=day.cardio.map(row=>row.min)
   out.cardioMin=times.every(n=>Number.isFinite(n)&&n>0)?times.reduce((a,b)=>a+b,0):null
   // Energy expenditure belongs to the daily model; no second calorie contribution here.
 }
 if(day.trainingFeedback?.length){
   const scored=day.trainingFeedback.filter(x=>x.minutes>0&&x.rpe>0)
   if(scored.length)out.sessionLoadAU=scored.reduce((n,x)=>n+x.minutes*x.rpe,0)
 }
 return Object.keys(out).length?out:null
}
function nutrition(day){
 const entries=day.nutritionLedger??[],out={}
 for(const [key,name] of [['kcal','kcal'],['p','proteinG'],['c','carbsG'],['f','fatG'],['fiber','fiberG'],['sugar','sugarG'],['sodium','sodiumMg']]){
   const known=entries.some(e=>e.kind==='food'||(e.kind==='manual'&&(key!=='kcal'||e.energySource!=='not_recorded'))||
     (e.kind==='adjustment'&&e.name===key)||Number.isFinite(e[key])&&e[key]!==0)
   if(known)out[name]=Math.round(entries.reduce((n,e)=>n+(e[key]??0),0)*1e6)/1e6
 }
 if(Number.isSafeInteger(day.water))out.waterMl=day.water*250
 return Object.keys(out).length?out:null
}
function recovery(day){
 const v=day.wellness
 if(!v)return null
 const out={}
 if(v.sleep!=null)out.sleepMin=v.sleep
 if(v.fatigue!=null)out.fatigueOf5=v.fatigue
 if(v.sore!=null)out.sorenessOf3=v.sore
 if(v.spots?.length)out.discomfortAreas=v.spots.length
 return Object.keys(out).length?out:null
}
function plan(day){
 const p=day.plan
 if(!p||p.historyUnknown)return {planned:'unknown'}
 return {planned:p.type,...(p.type==='train'?{exercises:p.exercises?.length??0}:{})}
}
const reducers={activity,training,nutrition,recovery,weight:day=>day.weights==null?null:{kg:day.weights},plan}
export function summarize(day,view){
 if(view==='daily')return Object.fromEntries(Object.entries(reducers).map(([k,fn])=>[k,fn(day)]))
 if(!Object.hasOwn(reducers,view))throw Error('invalid view')
 return {[view]:reducers[view](day)}
}
