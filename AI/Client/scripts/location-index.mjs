import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
export function indexPostal(raw,code){
 const tree=Object.create(null)
 for(const line of raw.split(/\r?\n/)){
  const [cc,pin,place,state,,district,,sub]=line.split('\t').map(v=>v.trim())
  if(cc!==code||!state||!place)continue
  const city=district||sub||place
  const towns=tree[state]??=Object.create(null)
  ;(towns[city]??=new Set()).add(place)
 }
 for(const towns of Object.values(tree))for(const city of Object.keys(towns))towns[city]=[...towns[city]].sort()
 return tree
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [code,file]=process.argv.slice(2)
 if(!/^[A-Z]{2}$/.test(code))throw Error('Invalid region')
 const tree=indexPostal(readFileSync(file,'utf8'),code)
 if(!Object.keys(tree).length)throw Error('No usable records')
 mkdirSync('client/public/locations',{recursive:true})
 writeFileSync('client/public/locations/'+code+'.json',JSON.stringify(tree))
 console.log(code,Object.keys(tree).length,'regions indexed')
}
