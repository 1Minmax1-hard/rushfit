import {existsSync,mkdirSync,cpSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const dest=resolve(root,'../../RushFit-Personal-Cloud')
if(existsSync(dest))throw Error('Destination exists. Keep the existing deployment and use a clean staging directory.')
const source=existsSync(resolve(root,'shell/index.html'))?resolve(root,'shell'):resolve(root,'..')
mkdirSync(dest)
for(const name of ['scripts','worker','drizzle','README.md','README.en.md','package.json','.gitignore'])cpSync(resolve(root,name),resolve(dest,name),{recursive:true})
const manifest=JSON.parse((await import('node:fs')).readFileSync(resolve(root,'.openai/hosting.json'),'utf8'))
if(manifest.project_id)throw Error('Use an unbound template')
cpSync(resolve(root,'.openai/hosting.json'),resolve(dest,'.openai/hosting.json'))
for(const name of ['index.html','icons','manifest.webmanifest'])cpSync(resolve(source,name),resolve(dest,'shell',name),{recursive:true})
cpSync(resolve(root,existsSync(resolve(root,'LICENSE'))?'LICENSE':'../LICENSE'),resolve(dest,'LICENSE'))
console.log(dest)
