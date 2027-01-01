async function openHistory(){
 const dialog=document.createElement('dialog')
 dialog.style.cssText='max-width:min(94vw,480px);width:100%;max-height:85dvh;border:0;border-radius:20px;padding:20px;background:var(--panel);color:var(--ink);overflow:auto'
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
 function line(text,tag='p'){
  const node=document.createElement(tag);node.textContent=text;node.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;margin:10px 0';dialog.append(node);return node
 }
 function button(label,fn){
  const b=line(label,'button');b.className='btn sm';b.style.cssText='min-height:46px;width:100%;margin:4px 0;white-space:normal'
  b.onclick=async()=>{b.disabled=true;try{await fn()}catch{reset();line('未确认结果。请重新读取历史，检查版本与网络。');button('重新读取',list)}finally{b.disabled=false}}
 }
 function reset(){dialog.replaceChildren();button('关闭',()=>dialog.close())}
 function value(k,v){
  if(v===null)return '无'
  if(k==='water')return v+' 杯（'+v*250+' ml）'
  if(k==='weights')return v+' kg'
  return JSON.stringify(v)
 }
 async function review(id){
  const x=await rpc({op:'review',id})
  reset();line('核对修改 · V'+x.version,'h3')
  for(const d of x.diff)line(d.key+' · '+d.kind+'\n'+value(d.kind,d.before)+' → '+value(d.kind,d.after))
  button('取消这项提议',async()=>{await rpc({op:'reject',id});await list()})
  button('确认写入 '+x.diff.length+' 项',async()=>{
   if(busy||sessionCursor||saveFailed||pendingDecision||loadBlocked||conflicted)throw Error()
   const base=JSON.parse(localStorage.getItem(privateKey))
   if(base.version!==x.version||baseRaw!==localStorage.getItem(KEY)||reconcile(base.rows,RushProjection.project(S),base.rows).changes.length){
    line('请关闭并先同步，再重新核对。');return
   }
   if(x.risk&&!confirm('包含删除、批量处理或恢复。再次确认写入？'))return
   const response=await rpc({op:'confirm',version:x.version,id,approve:true,extra:x.risk})
   reset();line('云端已核对 V'+response.version+'，请查看本机同步状态。');await runPrivate();button('查看历史',list)
  })
  button('返回',list)
 }
 async function list(before){
  const x=await rpc({op:'history',before})
  reset();line('待确认 · 10 分钟内有效','h3')
  if(!x.pending.length)line('暂无提议')
  for(const p of x.pending)button('查看 '+p.action+' · '+p.id.slice(0,8),()=>review(p.id))
  line('操作历史 · UTC','h3')
  for(const e of x.history){
   line('V'+e.version+' · '+e.source+' · '+e.n+' 项\n'+e.saved_at)
   if(e.source!=='device')button('预览撤销 V'+e.version,async()=>review((await rpc({op:'undo',version:e.version})).id))
  }
  if(x.history.length===30)button('更早记录',()=>list(x.history.at(-1).version))
  line('恢复点 · UTC','h3')
  for(const p of x.points)button('预览恢复 V'+p.version+' · '+p.saved_at,async()=>review((await rpc({op:'recover',version:p.version})).id))
 }
 try{await list()}catch{reset();line('暂时无法读取历史。')}
}
