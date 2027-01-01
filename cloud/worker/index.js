const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"}
async function rehearsal(req,db,url){
 const page=(title,button=false,status=200)=>new Response(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RushFit Private</title>
 <style>body{background:#edf4ef;color:#143e35;font:16px/1.65 system-ui;margin:0}main{max-width:430px;margin:9vh auto;padding:24px}h1{font-size:25px}button{background:#073e35;color:white;width:100%;border:0;border-radius:16px;min-height:52px;font:inherit}</style>
 <main><small>RUSHFIT PRIVATE · 04.5.7</small><h1>${title}</h1>
 ${button?'<p>测试固定样本的写入、备份、修改、版本冲突和恢复。完成后清除样本，只保留通过标记。</p><form method="post" action="/rehearsal"><button name="run" value="0457">运行模拟测试</button></form>':''}
 <p>不读取手机记录，正式记录读写保持关闭。</p></main></html>`,{status,headers:{...headers,'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':headers['Content-Security-Policy']+"; form-action 'self'"}})
 if(req.method==='POST'&&(req.headers.get('origin')!==url.origin||req.headers.get('content-type')?.split(';')[0]!=='application/x-www-form-urlencoded'||await req.text()!=='run=0457'))return page('请求已拒绝',false,403)
 const verified=async()=>!!await db.prepare("SELECT 1 AS ok FROM rehearsal_0457 WHERE slot='receipt' AND value='verified' AND (SELECT COUNT(*) FROM rehearsal_0457)=1").first()
 if(await verified())return page('模拟测试通过，样本已清除')
 if(req.method==='GET')return page('私人库模拟验收',true)
 const sample="SELECT rev,value FROM rehearsal_0457 WHERE slot='sample'"
 const steps=[
  "INSERT INTO rehearsal_0457 VALUES('sample',1,'mock-a')",
  "INSERT INTO rehearsal_0457 SELECT 'backup',rev,value FROM rehearsal_0457 WHERE slot='sample'",
  "UPDATE rehearsal_0457 SET rev=2,value='mock-b' WHERE slot='sample' AND rev=1",
  sample,
  "UPDATE rehearsal_0457 SET rev=3,value='mock-a' WHERE slot='sample' AND rev=1 RETURNING rev",
  sample,
  "UPDATE rehearsal_0457 SET rev=3,value=(SELECT value FROM rehearsal_0457 WHERE slot='backup') WHERE slot='sample' AND rev=2",
  sample,
  "DELETE FROM rehearsal_0457 WHERE slot IN ('sample','backup')"
 ]
 const results=await db.batch(steps.map(sql=>db.prepare(sql)))
 const matches=(i,rev,value)=>results[i].results?.[0]?.rev===rev&&results[i].results[0].value===value
 if(!matches(3,2,'mock-b')||results[4].results?.length!==0||!matches(5,2,'mock-b')||!matches(7,3,'mock-a'))return page('校验未通过',false,503)
 await db.prepare("INSERT OR IGNORE INTO rehearsal_0457 SELECT 'receipt',3,'verified' WHERE NOT EXISTS(SELECT 1 FROM rehearsal_0457)").run()
 return await verified()?page('模拟测试通过，样本已清除'):page('请核对测试表',false,503)
}
export default {async fetch(req,env){
 const deny=status=>new Response(null,{status,headers})
 const user=req.headers.get('oai-authenticated-user-id')?.trim()
 if(!user||user.includes(','))return deny(401)
 const url=new URL(req.url)
 const scope=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user))),x=>x.toString(16).padStart(2,'0')).join('')
 if(req.method==='POST'&&['/app/sync','/import','/verify'].includes(url.pathname)&&req.headers.get('x-rushfit-scope')!==scope)return deny(403)
 if(url.pathname.startsWith('/app/'))return privateRoute(req,env.DB,user,url,scope)
 const importing=!url.search&&['/import','/verify','/check.js'].includes(url.pathname)
 if(!importing&&req.method!=='GET'&&!(url.pathname==='/rehearsal'&&req.method==='POST'))return deny(405)
 if(!importing&&(url.search||!['/','/status','/rehearsal'].includes(url.pathname)))return deny(404)
 try{
  const result=await env.DB.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE (type='table' AND name IN ('private_store','revisions')) OR (type='trigger' AND name IN ('first_import_only','keep_history','keep_deleted_history'))").first()
  if(result.n!==5)return deny(503)
  if(importing)return await migration(req,env.DB,user,url,scope)
  if(url.pathname==='/rehearsal')return await rehearsal(req,env.DB,url)
 }catch{return deny(503)}
 if(url.pathname==='/status')return Response.json({schemaReady:true,deviceSync:true,aiProposals:true,firstImport:true},{headers})
 return new Response(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RushFit Private</title>
 <style>body{background:#edf4ef;color:#143e35;font:16px/1.6 system-ui;margin:0}main{max-width:480px;margin:9vh auto;padding:18px}header{border-radius:24px;padding:24px;background:#063f36;color:white}small{color:#c6f7a3;letter-spacing:2px}h1{font-size:26px;margin:16px 0 0}section{margin-top:16px;background:white;border-radius:20px;padding:6px 22px}p{display:flex;justify-content:space-between}</style>
 <main><header><small>RUSHFIT</small><h1>个人云端</h1></header><section><p>首次使用，请从本机版导出完整备份，再选择导入。只在自己的私人站点操作。</p><p><a href="/import">首次导入与核验</a></p><p><a href="/app/">打开已同步的 RushFit</a></p></section></main></html>`,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}})
}}

async function migration(req,db,user,url,scope){
 const reply=(status,data={})=>Response.json(data,{status,headers})
 if(req.method==='GET'&&url.pathname==='/check.js')return new Response(clientCode,{headers:{...headers,'Content-Type':'text/javascript;charset=utf-8'}})
 if(req.method==='GET'&&url.pathname==='/import')return new Response(importPage.replace('__RF_SCOPE__',scope),{headers:{...headers,'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}})
 if(req.method!=='POST'||url.pathname==='/check.js'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply(403)
 let batch
 try{
  const raw=await req.text()
  if(new TextEncoder().encode(raw).length>8000000)return reply(413)
  batch=JSON.stringify(projectBackup(raw))
  if(new TextEncoder().encode(batch).length>1800000)return reply(413)
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(batch))
  if(req.headers.get('x-rushfit-check')!==Array.from(new Uint8Array(digest)).join('-'))return reply(422)
 }catch{return reply(422)}
 try{
  if(url.pathname==='/import'){
   await db.prepare(`INSERT INTO revisions(owner,kind,record_key,revision,body)
    SELECT ?,value->>'kind',value->>'key',1,value->>'payload' FROM json_each(?)
    WHERE NOT EXISTS (SELECT 1 FROM revisions WHERE owner=?)`).bind(user,batch,user).run()
  }
  const check=await db.prepare(`WITH expected AS (SELECT value->>'kind' k,value->>'key' id,value->>'payload' b FROM json_each(?))
   SELECT (SELECT count(*) FROM revisions WHERE owner=?) n,(SELECT count(*) FROM expected) wanted,
   (SELECT count(*) FROM expected e JOIN revisions r ON r.owner=? AND r.kind=e.k AND r.record_key=e.id AND r.body=e.b AND r.revision=1) matched`).bind(batch,user,user).first()
  if(check.n!==check.wanted||check.matched!==check.n)return reply(409,{empty:check.n===0})
  return reply(200,{verified:true,rows:check.n})
 }catch{return reply(503)}
}
const importPage=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RushFit · 首次迁移</title>
<style>body{background:#edf4ef;color:#143e35;font:16px/1.65 system-ui;margin:0}main{max-width:460px;margin:6vh auto;padding:20px}header{background:#063f36;color:white;border-radius:22px;padding:24px}small{color:#c6f7a3;letter-spacing:2px}h1{font-size:26px;margin:10px 0 0}section{margin-top:16px;background:white;padding:20px;border-radius:20px}button,input{font:inherit;width:100%;min-height:48px}button{background:#ccf89f;color:#073e34;border:0;border-radius:14px;font-weight:650}button:disabled{opacity:.5}#result{white-space:pre-line}</style>
<main><header><small>RUSHFIT / PRIVATE</small><h1>从手机迁移记录</h1>仅首次写入 · 保留手机原件</header>
<section>请在日常使用的 RushFit 中导出完整 JSON 备份。选择文件后仅在手机校验。<p><input aria-label="完整备份" type=file accept=".json,application/json"></p><div id=result data-scope="__RF_SCOPE__" role=status>等待选择文件</div></section>
<section>确认后完整备份会发送至私人库服务校验，仅保存业务记录及配置。历史不可直接删除，已有数据不会覆盖。请保留备份。<p><button disabled>确认首次迁移</button></p><p><a href="/app/">进入个人云端</a></p></section></main><script src="/check.js"></script></html>`
