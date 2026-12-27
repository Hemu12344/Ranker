import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const list=v=>Array.isArray(v)?v:typeof v==='string'?v.split(','):[]
export function buildIndex(raw,translations={}){
 const result=new Map()
 const entries=raw.presets||raw
 const en=translations.en||translations
 const labels=en.presets?.presets||en.presets||{}
 for(const [id,p] of Object.entries(entries)){
  if(!/^(shop|office|craft|healthcare|amenity|tourism|leisure|industrial|sport)\//.test(id)||p.searchable===false)continue
  const t=labels[id]||{}
  const name=t.name||p.name
  if(typeof name!=='string'||name.startsWith('{')||!name.trim())continue
  const terms=[...new Set([...list(t.terms),...list(t.aliases),...list(p.terms),...list(p.aliases)].filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))]
  const prior=result.get(name)
  result.set(name,{name,terms:[...new Set([...(prior?.terms||[]),...terms])].slice(0,60)})
 }
 return [...result.values()].sort((a,b)=>a.name.localeCompare(b.name))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const base='https://cdn.jsdelivr.net/npm/@openstreetmap/id-tagging-schema@7/'
 async function read(path,json=true){
  const r=await fetch(base+path,{signal:AbortSignal.timeout(45000)})
  if(!r.ok)throw Error(path+': HTTP '+r.status)
  return json?r.json():r.text()
 }
 const raw=await read('dist/presets.min.json')
 let translations={}
 try{translations=await read('dist/translations/en.min.json')}catch(e){console.warn('English translation file unavailable; using preset names.')}
 let license
 for(const name of ['LICENSE.md','LICENSE']){try{license=await read(name,false);break}catch{}}
 if(!license)throw Error('Source license unavailable; catalogue not saved.')
 const data=buildIndex(raw,translations)
 if(data.length<100)throw Error('Unexpected category catalogue format: '+data.length)
 mkdirSync('client/public/catalogue',{recursive:true})
 writeFileSync('client/public/catalogue/categories.json',JSON.stringify(data))
 writeFileSync('client/public/catalogue/LICENSE.txt',license)
 console.log(data.length+' categories indexed')
}
