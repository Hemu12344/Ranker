import {useEffect,useState,useMemo} from 'react'
import {fields,norm,update,choices} from './locationLogic.mjs'
const labels=['Country','State / region','District / city','Locality (optional)']
const empty={}
function useIndex(key){
 const [result,set]=useState({})
 useEffect(()=>{
  if(!key)return
  const controller=new AbortController()
  fetch(import.meta.env.BASE_URL+'locations/'+key+'.json',{signal:controller.signal})
   .then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(data=>{if(!controller.signal.aborted)set({key,data})})
   .catch(()=>{if(!controller.signal.aborted)set({key,error:true})})
  return ()=>controller.abort()
 },[key])
 return result.key===key?result:{loading:!!key}
}
export default function SetupSuggestions({business:b,setBusiness}){
 const list=useIndex('countries')
 const countries=list.data||empty
 const code=Object.keys(countries).find(k=>norm(countries[k])===norm(b.country))
 const result=useIndex(code)
 const tree=result.data||empty
 const options=useMemo(()=>({country:Object.values(countries).sort(),...choices(tree,{state:b.state,city:b.city})}),[countries,tree,b.state,b.city])
 const [presence,setPresence]=[b.presence,value=>setBusiness(old=>({...old,presence:value}))]
 let note='Choose a suggestion or type the exact name.'
 if(list.loading||result.loading)note='Loading suggestions…'
 else if(list.error||result.error)note='Suggestions unavailable here. Enter the address manually.'
 else if(b.city.trim())note=options.area.length?options.area.length+' postal places available. Type to filter.':'No matching district. Enter locality manually.'
 else if(b.state.trim()&&!options.city.length)note='Select a matching state for district suggestions, or type manually.'
 return <>
 <div className="gv-location">
 {fields.map((key,i)=><label key={key} className="onboarding-field">
 <span>{labels[i]}{i===0||i===2?' *':''}</span>
 <input name={key} list={'gv-'+key} autoComplete="off" value={b[key]} required={i===0||i===2}
 disabled={i===1?!b.country.trim():i===2?!b.country.trim():i===3?!b.city.trim():false}
 placeholder={['Search country','Search state','Search district or enter city','Search neighbourhood'][i]}
 onChange={e=>{const value=e.target.value;setBusiness(old=>update(old,key,value))}}/>
 <datalist id={'gv-'+key}>{options[key].filter(v=>norm(v).includes(norm(b[key]))).slice(0,80).map(v=><option key={v} value={v}/>)}</datalist>
 </label>)}
 </div>
 <div className="gv-note"><span role="status">{note}</span> <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · adapted</div>
 <label className="onboarding-field full"><span>Online presence (optional)</span>
 <select value={presence} onChange={e=>setPresence(e.target.value)}>
 <option value="">Choose an option</option><option value="none">Not online yet</option><option value="listing">Listing or social profile only</option><option value="website">Website</option><option value="unknown">Unsure</option></select>
 <small>{presence==='none'?'Leave the website blank. Start with your service area and contact details.':presence==='listing'?'Check your listing name and address before continuing.':presence==='website'?'Add your website above for future checks.':'You can continue without a website.'}</small></label>
 </>
}
