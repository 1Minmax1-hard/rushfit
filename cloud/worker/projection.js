var RushProjection=(function(){
'use strict'
// Only mapped fields participate in sync. The gateway supplies account identity.
const groups={
  settings:'goal goalConfigured nutritionProfileConfirmed actNeat actSess actMode carbMode watchTotal exKcal neat',
  profile:'profile',
  schedule:'weekly methodId templates excludePatterns',
  foods:'foodsOn variants customFoods foodEdits foodOrder quickPins quickGrams foodHidden'
}
const dated='logs activityDays cardio trainingFeedback wellness weights water dailySnapshots nutritionLedger bal'.split(' ')
const local='ui theme lang fs fsTouched plugs v migr activity'.split(' ')
const derived=['nut','mealsLog']
const mapped=[...Object.values(groups).flatMap(g=>g.split(' ')),...dated,'plans',...local,...derived]
function checkDate(key){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(key)||!Number.isFinite(Date.parse(key))||new Date(key).toISOString().slice(0,10)!==key)throw Error('invalid date')
}
function project(s,visit){
  const unknown=Object.keys(s).filter(k=>!mapped.includes(k))
  if(unknown.length)throw Error('unmapped fields: '+unknown.join(','))
  const rows=[]
  function add(kind,key,body){if(visit)visit(kind,key,body);else rows.push({kind,key,body:structuredClone(body)})}
  for(const [kind,fields] of Object.entries(groups)){
    const pairs=fields.split(' ').filter(k=>Object.hasOwn(s,k)).map(k=>[k,s[k]])
    if(pairs.length)add(kind,'current',Object.fromEntries(pairs))
  }
  for(const kind of dated)for(const [date,value] of Object.entries(s[kind]||{})){
    checkDate(date)
    if(kind==='water'&&(!Number.isSafeInteger(value)||value<0))throw Error('invalid cups')
    if(kind==='nutritionLedger'){
      value.forEach((entry,position)=>add(kind,date+'/'+entry.id,{date,position,entry}))
    }else add(kind,date,value)
  }
  for(const [week,plans] of Object.entries(s.plans)){
    checkDate(week)
    if(new Date(week).getUTCDay()!==1)throw Error('week must start Monday')
    for(const [day,plan] of Object.entries(plans)){
      if(!/^[0-6]$/.test(day))throw Error('invalid weekday')
      add('plans',week+'/'+day,plan)
    }
  }
  return rows
}
return {project,mapped,local,derived,groups:Object.freeze(groups),dated:Object.freeze(dated)}
})();
if(typeof module!=="undefined"&&module.exports)module.exports=RushProjection;


function migrationPlan(localRows,remoteRows){
  if(!Array.isArray(remoteRows))return null;
  var pending=new Map(),seen=new Set(),plan={create:0,same:0,conflict:0,cloudOnly:0};
  function index(row){
    if(!row||typeof row.kind!=='string'||typeof row.key!=='string'||!row.key||row.key.length>256||row.body==null)throw Error('invalid row');
    return JSON.stringify([row.kind,row.key]);
  }
  for(var row of remoteRows){
    var key=index(row);
    if(pending.has(key)||!Number.isSafeInteger(row.revision)||row.revision<1)throw Error('invalid remote snapshot');
    pending.set(key,row);
  }
  for(var item of localRows){
    var id=index(item);
    if(seen.has(id))throw Error('duplicate key');
    seen.add(id);
    var other=pending.get(id);
    if(!other)plan.create++;
    else if(JSON.stringify(item.body)===JSON.stringify(other.body))plan.same++;
    else plan.conflict++;
    pending.delete(id);
  }
  plan.cloudOnly=pending.size;
  return plan;
}
