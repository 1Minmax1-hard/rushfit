const privateKey=KEY+'.baseline'
let queued=false,busy=false,pendingDecision=null,privateTimer,privateNotice='等待同步',started=false
function note(msg){privateNotice=msg;const box=el('privateStatus');if(box){box.textContent=msg;box.closest('details').querySelector('summary').textContent='私人同步 · '+msg}}
function privatePanel(){
 return '<details class="card rf-sync"><summary>私人同步 · '+privateNotice+'</summary><div class="card-bd"><p id="privateStatus" role="status">'+privateNotice+'</p><button class="btn" data-action="privateSync">立即同步</button>'+(pendingDecision?'<p>仅处理有冲突的记录。其他修改自动合并。</p><button class="btn" data-action="local">保留本机冲突项</button><button class="btn" data-action="cloud">保留云端冲突项</button>':'')+'</div></details>'
}
async function rpc(args){
 const res=await fetch('/app/sync',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-RushFit-Scope':'__RF_SCOPE__'},body:JSON.stringify(args),signal:AbortSignal.timeout(20000)})
 if(!res.ok)throw Error('request')
 return res.json()
}
function schedulePrivate(){
 if(!started)return
 if(busy){queued=true;return}
 clearTimeout(privateTimer);note('待同步')
 privateTimer=setTimeout(()=>runPrivate(),1800)
}
async function runPrivate(choice){
 if(!started||busy||sessionCursor||saveFailed||loadBlocked||conflicted)return
 if(pendingDecision&&!choice)return
 if(choice&&!pendingDecision)return
 if(choice&&pendingDecision&&!confirm('将对以下冲突项统一采用'+(choice==='local'?'本机':'云端')+'版本：\n'+pendingDecision.conflicts.map(k=>JSON.parse(k).join(' · ')).join('\n')))return
 busy=true
 try{
  const prior=localStorage.getItem(privateKey),base=JSON.parse(prior)
  if(!base||!base.rows.length)throw Error()
  const raw=baseRaw
  if(!raw||JSON.stringify(RushProjection.project(S))!==JSON.stringify(RushProjection.project(readBackup(raw)))){note('等待本机保存');return}
  const io={
   read:()=>RushProjection.project(readBackup(baseRaw)),
   enabled:()=>localStorage.getItem(privateKey)===prior&&baseRaw===raw&&localStorage.getItem(KEY)===raw&&!saveFailed&&!sessionCursor,
   pull:version=>rpc({op:'pull',owner:base.owner,version}),
   append:(owner,version,changes)=>rpc({op:'append',owner,version,changes}),
   validate:rows=>restoreRows(rows,S),
   backup(){localStorage.setItem(KEY+'.beforeSync',raw);if(localStorage.getItem(KEY+'.beforeSync')!==raw)throw Error()},
   commit(next){
    const same=!migrationPlan(io.read(),next.rows.map(r=>({...r,revision:1}))).conflict&&JSON.stringify(io.read().map(syncKey).sort())===JSON.stringify(next.rows.map(syncKey).sort())
    if(!same){
     if(JSON.stringify(RushProjection.project(S))!==JSON.stringify(io.read())||!commitCandidate(restoreRows(next.rows,S),false))throw Error()
     render()
    }
    localStorage.setItem(privateKey,JSON.stringify(next))
   }
  }
  if(choice&&pendingDecision)pendingDecision.choices=new Map(pendingDecision.conflicts.map(k=>[k,choice]))
  const result=await exchange(io,base,pendingDecision)
  const was=pendingDecision
  pendingDecision=result.status==='conflict'?result:null
  note(pendingDecision?'冲突 '+result.conflicts.length+' 项':result.status==='retry'?'待重试':'已同步')
  if((was||pendingDecision)&&S.ui.view==='plugins')render()
  if(pendingDecision)toast('同步冲突，请在插件页选择')
 }catch{note('未同步，请联网后重试')}
 finally{busy=false;if(queued){queued=false;schedulePrivate()}}
}
async function startPrivate(){
 if(!baseRaw&&!loadBlocked&&!localStorage.getItem(privateKey)){
  const base=await rpc({op:'start'})
  if(!base.owner||!base.rows.length||localStorage.getItem(KEY)!==null)throw Error()
  const state=restoreRows(base.rows,S)
  localStorage.setItem(privateKey,JSON.stringify(base))
  try{writeState(JSON.stringify(state))}catch(err){localStorage.removeItem(privateKey);throw err}
  location.reload()
  return
 }
 if(!baseRaw||loadBlocked||!localStorage.getItem(privateKey))throw Error()
 started=true;init()
 window.addEventListener('online',()=>runPrivate())
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)runPrivate()})
 setInterval(()=>{if(!document.hidden)runPrivate()},60000)
 runPrivate()
}

function approveReplacement(candidate){
 try{
  if(busy||sessionCursor||saveFailed||loadBlocked||conflicted||!baseRaw||localStorage.getItem(KEY)!==baseRaw)return false
  const prior=localStorage.getItem(privateKey)
  const base=JSON.parse(prior)
  if(!base?.owner||!Array.isArray(base.rows)||!base.rows.length)return false
  const before=RushProjection.project(S),after=RushProjection.project(candidate)
  const compare=rows=>migrationPlan(after,rows.map(r=>({...r,revision:1})))
  const device=compare(before),cloud=compare(base.rows)
  const msg='恢复后会自动同步。按最近同步版本估算：新增 '+cloud.create+' 条，修改 '+cloud.conflict+' 条，标记删除 '+cloud.cloudOnly+' 条。\n本机将替换 '+device.conflict+' 条，移除 '+device.cloudOnly+' 条。继续并同步？'
  return confirm(msg)&&localStorage.getItem(KEY)===baseRaw&&localStorage.getItem(privateKey)===prior
 }catch{return false}
}
