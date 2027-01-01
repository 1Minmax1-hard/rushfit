const input=document.querySelector('input'),out=document.querySelector('#result'),button=document.querySelector('button')
let pending
input.onchange=async()=>{
 pending=null;button.disabled=true
 const file=input.files[0]
 if(!file)return
 input.disabled=true
 try{
  if(file.size>8000000)throw Error()
  const raw=await file.text(),rows=projectBackup(raw),batch=new TextEncoder().encode(JSON.stringify(rows))
  if(batch.length>1800000)throw Error()
  const digest=await crypto.subtle.digest('SHA-256',batch)
  const dates=rows.map(r=>r.key.slice(0,10)).filter(k=>/^\d{4}-/.test(k)).sort()
  pending={raw,hash:Array.from(new Uint8Array(digest)).join('-'),count:rows.length}
  out.textContent='本机恢复校验通过 · '+rows.length+' 条（含配置）\n'+dates[0]+' 至 '+dates.at(-1)+'\n请核对日期和文件来源，尚未上传。'
  button.disabled=false
 }catch{out.textContent='无法迁移。请检查是否为有日期记录的完整备份，或文件过大、版本不兼容。未上传。'}
 finally{input.disabled=false}
}
button.onclick=async()=>{
 if(!pending)return
 input.disabled=button.disabled=true
 out.textContent='正在提交并逐条核对…'
 const send=path=>fetch(path,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-RushFit-Check':pending.hash,'X-RushFit-Scope':out.dataset.scope},body:pending.raw})
 try{
  let res=await send('/import')
  if(res.status===409){out.textContent='云端内容不同，未覆盖。请保留文件并核对。';return}
  if(res.status===422||res.status===413){out.textContent='服务器校验未通过，未写入。请保留原文件。';return}
  if(!res.ok)throw Error()
  res=await send('/verify')
  const check=await res.json()
  if(!res.ok||!check.verified||check.rows!==pending.count)throw Error()
  out.textContent='迁移核对通过 · '+check.rows+' 条一致。请保留手机原件。'
 }catch{out.textContent='尚未确认结果。请重新选择同一文件重试，已有记录不会覆盖。'}
 finally{pending=null;input.value='';input.disabled=false}
}
