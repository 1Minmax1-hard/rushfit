const out='dist'
import {cpSync} from 'node:fs'
import {mkdirSync,copyFileSync} from 'node:fs'
for(const [folder,src,dest] of [['server','worker/index.js','index.js'],['.openai','.openai/hosting.json','hosting.json']]){
 mkdirSync(out+'/'+folder,{recursive:true});copyFileSync(src,out+'/'+folder+'/'+dest)
}

cpSync('drizzle',out+'/.openai/drizzle',{recursive:true})
import {readFileSync,appendFileSync} from 'node:fs'
const validator=readFileSync('worker/validator.js','utf8')
appendFileSync(out+'/server/index.js','\n'+validator+'\nconst clientCode='+JSON.stringify(validator+readFileSync('worker/client.js','utf8'))+';\n')
import {readFileSync as read,cpSync as copy,readdirSync} from 'node:fs'
import vm from 'node:vm'
const txt=p=>read(p,'utf8').replaceAll('\r\n','\n')
const sync=txt('worker/sync.js').replaceAll('export ','')
const rebuild=txt('worker/rebuild.js')
const validate=txt('worker/validator.js').replace('function projectBackup(raw)','function validateRows(rows)').split('const checked=checkRecoveryCopy')[0]+rebuild+'\nreturn restoreRows(rows,S);}'

const assets={}
const base=fsExists('shell/index.html')?'shell':'..'
import {existsSync as fsExists} from 'node:fs'
let page=txt(base+'/index.html').replaceAll('rushfit.v1','rushfit.account.__RF_SCOPE__.v1').replaceAll('fitos.v1','fitos.account.__RF_SCOPE__.v1')
 .replace('if(!commitCandidate(data))', 'if(!approveReplacement(data))return; if(!commitCandidate(data))')
 .replace('if(!commitCandidate(d,true))','if(!approveReplacement(d))return; if(!commitCandidate(d,true))')
 .replace('baseRaw=next;}','baseRaw=next;schedulePrivate();}')
 .replace('html += publicCloudInfo();','')
 .replace('var html = reportEntry();', 'var html = privatePanel() + reportEntry();')
 .replace('if(!commitCandidate(candidate))','if(!approveReplacement(candidate))return false; if(!commitCandidate(candidate))')
 .replace("if(!location.pathname.endsWith('/index-guide.html')","if(false")
 .replace('claimWriter(function(){',()=>txt('worker/projection.js')+'\nclaimWriter(function(){')
 .replace("if (a === 'aiReport')", "if(['privateSync','local','cloud'].includes(a)){runPrivate(a==='privateSync'?undefined:a);return;} if (a === 'aiReport')")
 .replace('if (Guide.should()){','if(false){')
 .replace('claimWriter(function(){',()=>sync+'\n'+rebuild+'\n'+txt('worker/device.js')+'\nclaimWriter(function(){')
 .replace('  init();\n});', `  startPrivate().catch(()=>{document.body.innerHTML='<main style="padding:24px"><h2>同步尚未开启</h2><p>请确认已登录并联网。首次使用，请先导入完整备份。已有记录不会自动覆盖。</p><a href="/import">导入与核验</a> · <a href="/app/">重试</a></main>'});\n});`)
 .replace("var REST_KEY = 'rushfit.rest';","var REST_KEY = KEY+'.rest';")
 .replace('Records stay in this browser.','Records are stored on this device and synced to your personal site.')
 .replace('数据全部存在 localStorage','数据保存在本机并同步到个人云端')
 .replace('记录保存在本机浏览器中。','私人版记录保存在本机并同步到私人库。')
{
 page=page.replace('立即同步</button>', '立即同步</button><button class="btn" data-action="historyReview">修改与备份</button>')
 .replace("if(['privateSync'", "if(a==='historyReview'){openHistory();return;} if(['privateSync'")
 .replace('function privatePanel(){',()=>txt('worker/history-ui.js')+'\nfunction privatePanel(){')
}
if(!['data-action="historyReview"', 'openHistory();return;'].every(q=>page.includes(q)))throw Error('missing review controls')
if(!page.includes('var RushProjection=')||!page.includes('function publicBrief(')||!page.includes('startPrivate().catch')||!page.includes('baseRaw=next;schedulePrivate();')||!page.includes('privatePanel() + reportEntry()'))throw Error('integration')
if(!page.includes('if(!approveReplacement(data))')||!page.includes('if(!approveReplacement(d))'))throw Error('missing private restore gate')
new vm.Script(page.split('<script>')[1].split('</script>')[0])
assets['index.html']=['text/html;charset=utf-8',page]
// No cross-account offline shell.
assets['manifest.webmanifest']=['application/manifest+json',JSON.stringify({...JSON.parse(txt(base+'/manifest.webmanifest')),name:'RushFit 私人版',short_name:'RushFit',description:'私人训练与营养同步'})]
for(const icon of readdirSync(base+'/icons'))assets['icons/'+icon]=['image/png',read(base+'/icons/'+icon).toString('base64')]
appendFileSync(out+'/server/index.js','\n'+sync+'\n'+validate+'\n'+txt('worker/private.js')+'\nconst shell='+JSON.stringify(assets)+';\n')
if(JSON.parse(readFileSync('.openai/hosting.json','utf8')).capabilities?.includes('mcp')){
 const manifest=JSON.parse(txt('.openai/hosting.json'))
 manifest.capabilities=['mcp']

 const {writeFileSync}=await import('node:fs')
 writeFileSync(out+'/.openai/hosting.json',JSON.stringify(manifest))
 const compact=txt('worker/compact.js').split('// Samples are Monday')[0].replaceAll('export ','')
 const brief=txt('scripts/brief.mjs').split('export function dailyBrief')[1]
 const server=txt(out+'/server/index.js').replace("if(url.pathname==='/rehearsal')return await rehearsal(req,env.DB,url)","if(url.pathname==='/rehearsal')return deny(404)").replace(' const url=new URL(req.url)'," const url=new URL(req.url)\n if(url.pathname==='/mcp'&&!url.search)return readOnlyMcp(req,env.DB,user)")
 writeFileSync(out+'/server/index.js',server+'\nconst dailyBrief=(()=>{\n'+compact+'\nreturn function dailyBrief'+brief+'\n})();\n'+txt('worker/readonly.js'))
}

appendFileSync(out+'/server/index.js','\n'+txt('worker/recovery.js'))
