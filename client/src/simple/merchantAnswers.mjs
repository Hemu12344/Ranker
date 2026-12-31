import {privateInput} from '../landing/freeTools.mjs'
import {sensitive} from './entryDraft.mjs'

// Each recognizer has a single capture. Ignore interim hypotheses.
export function finalSpeech(event,separator=' '){
  const results=Array.from(event.results||[]).slice(event.resultIndex||0)
  const final=results.filter(r=>r?.isFinal!==false)
  if(!final.length)return null
  return {text:final.map(r=>r[0]?.transcript?.trim()).filter(Boolean).join(separator),
    uncertain:final.some(r=>r[0]?.confidence>0&&r[0].confidence<.65)}
}

export const offerLimit=180
export function products(text){
  const seen=new Set()
  const parts=text.split(/[,،;।\n]+|\s+(?:aur|और|and|or|एवं|तथा|&)\s+/iu)
  return parts.map(s=>s.trim().replace(/\s+/gu,' ')).filter(value=>{
    const key=value.normalize('NFKC').toLowerCase()
    if(!value||seen.has(key))return false
    seen.add(key)
    return true
  })
}

export function addProducts(current,input){
  if(privateInput(input.replace(/[\r\n]+/g,', '))||sensitive(input))return {error:'sensitive'}
  const incoming=products(input)
  if(!incoming.length||incoming.some(x=>!/\p{L}/u.test(x)))return {error:'invalid'}
  const items=products([...current,...incoming].join(', '))
  if(items.join(', ').length>offerLimit)return {error:'listFull'}
  return {items}
}
