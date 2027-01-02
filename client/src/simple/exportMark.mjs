import {inkFor,validDirection} from './artDirection.mjs'
export function saveMark(direction,node){
 if(!validDirection(direction)||!direction.mark||direction.mark==='none')return
 if(!node)return
 const symbol=node.cloneNode(true)
 symbol.setAttribute('color',inkFor(direction.paper))
 symbol.removeAttribute('class')
 const text=new XMLSerializer().serializeToString(symbol)
 const url=URL.createObjectURL(new Blob([text],{type:'image/svg+xml'}))
 const a=document.createElement('a')
 a.href=url;a.download='symbol-'+direction.mark+'.svg';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),10000)
}
