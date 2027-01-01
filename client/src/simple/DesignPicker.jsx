import {useEffect,useRef,useState} from 'react'
import {ArrowRight,ChevronDown,Mic,Sparkles,Square} from 'lucide-react'
import api from '../src/services/api'
import {sameSession} from '../sessionPolicy.mjs'
import {labels} from './copy.mjs'
import {firstWords} from './firstWords.mjs'
import {spokenDesign,studioText} from './studio.mjs'
import {validWork,workFamily,workMark} from './firstWebsite.mjs'
import {products} from './merchantAnswers.mjs'
import {ShopArt} from './StudioCover'
import {providerName} from './designStudio.mjs'
import {visualVars} from './businessStudio.mjs'
import {designLabels,fields,localChoices,validInvitation,validSet,validPresentation} from './presentation.mjs'
import useDictation from './useDictation'
import './designPicker.css'

function Mini({style,index,work,name,language,photo,onPick,customize,disabled,website}){
 const d=designLabels(language)
 const t=labels(language)
 const controls=[...(index===null?['design']:[]),'intent','tone','grid',...(website?['first','frame']:[])]
 const invalid=style.invitation!==undefined&&!validInvitation(style.invitation)
 const parts=products(work).slice(0,3)
 function update(field,value){
  const next={...style,[field]:value}
  if(field==='intent'||(field==='invitation'&&!value))delete next.invitation
  customize(next)
 }
 return <div className="ap-option" style={visualVars(style)}>
   <button disabled={disabled||invalid} type="button" className="ap-use" onClick={()=>onPick(style.invitation?{...style,invitation:style.invitation.trim()}:style)}>
     <span className="ap-sample" data-design={style.design} data-shape={style.frame}>
       <span className="ap-main">
         <strong dir="auto">{name||work}</strong>
         <span>{style.invitation||d[style.intent]} <ArrowRight size={13}/></span>
       </span>
       <span className="ap-glyph" aria-hidden="true">{photo?<img src={photo} alt=""/>:<ShopArt kind={workFamily(work)} mark={workMark(work)} detailed style={style.design}/>}</span>
     </span>
     <span className="ap-base">
       <b>{index===null?d.current:index+1} · {t[style.design]||style.design}</b>
       <span>{d[style.grid]}{website?' · '+d[style.first]:''}</span>
       <span className="ap-bars" aria-hidden="true" data-style={style.grid}>{parts.map(part=><i key={part}>{part}</i>)}</span>
       <strong>{d.choose}<ArrowRight size={16}/></strong>
     </span>
   </button>
   <details><summary>{d.controls}<ChevronDown size={16}/></summary>
     {controls.map(field=><label key={field}>{d[field]}
       <select disabled={disabled} value={style[field]} onChange={e=>update(field,e.target.value)}>
         {fields[field].map(id=><option key={id} value={id}>{d[id]||t[id]||id}</option>)}
       </select>
     </label>)}
     <label>{d.invitation}
       <input value={style.invitation||''} disabled={disabled} maxLength={40} placeholder={d[style.intent]} aria-invalid={invalid}
         onChange={e=>update('invitation',e.target.value)}/>
     </label>
     {invalid&&<p role="alert">{d.invalid}</p>}
   </details>
 </div>
}

export default function DesignPicker({language,session,channel,work,name,businessId,current,provider,initial,disabled,photo,onPick,refresh,recent,remember}){
 const d=designLabels(language),t=labels(language)
 // Only the most recent successful set, in this component's owner session.
 // Going back to compare choices must never trigger another paid request.
 const previous=recent&&recent.businessId===businessId&&recent.work===work&&recent.channel===channel&&
  recent.language===language&&recent.provider===provider?recent:null
 const [change,setChange]=useState(previous?.text||'')
 const [choices,setChoices]=useState(()=>previous?.choices||localChoices(work,channel))
 const [manual,customize]=useState(current)
 const [source,setSource]=useState(previous?.source||'')
 const [message,warn]=useState('')
 const [busy,lock]=useState(false)
 const request=useRef(null)
 useEffect(()=>()=>request.current?.abort(),[])
 const locked=busy||disabled
 const {listening,speak}=useDictation({language,session,t,warn,write:(words,uncertain)=>{
  if(request.current||disabled)return
  const short=words.toLowerCase().replace(/[.,!?।]/gu,' ').trim()
  const index=spokenDesign(short,choices,[0,1,2],0)
  const pick=/^(?:(?:option|design|number|विकल्प|डिज़ाइन) )?(?:[123१२३]|one|two|three|first|second|third|pehla|dusra|doosra|teesra|पहला|दूसरा|तीसरा|एक|दो|तीन)(?: (?:design|one|wala|वाला|डिज़ाइन|डिजाइन))?$/u.test(short)
  if(!uncertain&&pick&&index!==null&&validPresentation(choices[index]))return onPick(choices[index])
  if(provider)setChange(words)
  if(uncertain||!provider)warn(studioText(language).unclear)
 }})
 async function generate(){
  if(request.current||locked||!provider||listening)return
  if(!sameSession(session,localStorage.getItem('rankai_token')))return warn(t.expired)
  const text=change.trim()
  if(text&&!validWork(text))return warn(t.sensitive)
  const via=providerName(provider)
  if(!confirm(d.notice+' '+via+'?\n'+work+(text?'\n'+text:'')+(current?.invitation?'\n'+current.invitation:'')+'\n'+d.privacy+' · '+d.cost))return
  const controller=new AbortController()
  request.current=controller
  lock(true);warn('')
  try{
   const payload={channel,language,provider,consent:true,...(businessId?{businessId}:{work}),
    ...(current?{current}:{}),...(text?{change:text}:{})}
   const {data}=await api.post('/experience/simple/action-design',payload,
    {expectedSession:session,signal:controller.signal,timeout:25000})
   if(controller.signal.aborted||!sameSession(session,localStorage.getItem('rankai_token')))return
   if(!validSet(data.data?.choices))throw Error()
   remember?.({work,language,channel,businessId,provider,source:via,text,choices:data.data.choices})
   setChoices(data.data.choices);setSource(via)
  }catch(err){
   if(!controller.signal.aborted)warn(err.response?.status===429?d.limit:err.response?.status===400?t.sensitive:d.failed)
  }finally{
   if(!controller.signal.aborted){
    request.current=null;lock(false)
    refresh?.()
   }
  }
 }
 return <section className="ap-panel" aria-busy={busy} lang={language==='hi'?'hi':'en'}>
   {session&&<div className="ap-brief">
     <label>{initial?d.title:d.edit}
       {provider&&<input type="text" maxLength={180} disabled={locked||listening} value={change}
         placeholder={d.hint} onChange={e=>{setChange(e.target.value);warn('')}}/>}
     </label>
     <div className="ap-tools">
       {provider&&<button type="button" disabled={locked||listening} onClick={generate}>
         <Sparkles size={17}/>{busy?d.pending:d.ai+' · '+providerName(provider)+' · '+d.cost}
       </button>}
       <button type="button" aria-pressed={listening} disabled={locked} onClick={speak}>
         {listening?<Square size={16}/>:<Mic size={17}/>}{listening?t.stopMic:provider?d.listen:firstWords(language).voicePick}
       </button>
     </div>
     <small>{provider?d.privacy:d.unavailable}</small>
     {message&&<p role="alert">{message}</p>}
   </div>}
   <p role="status">{source?source+' · '+d.review:d.manual}</p>
   {current&&<div className="ap-current">
     <Mini index={null} style={manual} website={channel==='website'} {...{language,photo,work,name,onPick}}
       disabled={locked||listening} customize={customize}/>
   </div>}
   <div className="ap-options">
     {choices.map((item,index)=><Mini key={item.design} style={item} website={channel==='website'}
      {...{index,language,photo,work,name,onPick}} disabled={locked||listening}
      customize={next=>setChoices(choices.map((row,i)=>i===index?next:row))}/>)}
   </div>
 </section>
}
