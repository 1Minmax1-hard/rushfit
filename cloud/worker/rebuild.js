function restoreRows(rows,source){
 const copy=JSON.parse(JSON.stringify(source))
 for(const fields of Object.values(RushProjection.groups))for(const field of fields.split(' '))delete copy[field]
 for(const k of RushProjection.dated)copy[k]={}
 copy.plans={};copy.nut={};copy.mealsLog={}
 const unique=new Set()
 for(const {kind,key,body} of rows){
  const id=JSON.stringify([kind,key])
  if(unique.has(id)||body==null||!key||key.includes('\0')||key.length>256)throw Error('key')
  unique.add(id)
  if(Object.hasOwn(RushProjection.groups,kind)){
   if(key!=='current'||Object.keys(body).some(f=>!RushProjection.groups[kind].split(' ').includes(f)))throw Error('config')
   Object.assign(copy,body)
  }else if(kind==='plans'&&/^\d{4}-\d\d-\d\d\/[0-6]$/.test(key)){
   const [week,day]=key.split('/');(copy.plans[week]??={})[day]=body
  }else if(kind==='nutritionLedger'){
   if(!validDay(body.date)||!Number.isInteger(body.position)||body.position<0||body.position>=rows.length)throw Error('ledger')
   ;(copy.nutritionLedger[body.date]??=[])[body.position]=body.entry
  }else if(RushProjection.dated.includes(kind)&&validDay(key))copy[kind][key]=body
  else throw Error('kind')
 }
 const result=readBackup(JSON.stringify(copy))
 const diff=migrationPlan(RushProjection.project(result),rows.map(r=>({...r,revision:1})))
 if(diff.same!==rows.length||diff.create||diff.cloudOnly)throw Error('round trip')
 return result
}
