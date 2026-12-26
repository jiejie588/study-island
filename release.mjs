// Run from the project directory before deploying. Git may convert CRLF to LF.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const worker=await readFile('sw.js','utf8')
const version=worker.match(/^const version='([\d.]+)'/m)?.[1]
if(!version)throw Error('Missing worker version')
const files=['index.html','style.css','app.js','model.mjs','bank.mjs','b1.mjs','manifest.webmanifest','landscape.svg','icon.svg','icon-192.png','icon-512.png','apple.png','update.js','draft.mjs']
const hashes={}
for(const file of files){
 const bytes=await readFile(file)
 const data=file.endsWith('.png')?bytes:bytes.toString().replaceAll('\r\n','\n')
 hashes[file]=createHash('sha256').update(data).digest('hex')
}
if(!(await readFile('update.js','utf8')).includes("const currentVersion='"+version+"'"))throw Error('Version mismatch')
const json=JSON.stringify({version,hashes},null,2)+'\n'
if(process.argv.includes('--check')){
 if(json!==(await readFile('release.json','utf8')).replaceAll('\r\n','\n'))throw Error('Regenerate release.json')
}else await writeFile('release.json',json)
console.log('Release',version,files.length,'assets')
