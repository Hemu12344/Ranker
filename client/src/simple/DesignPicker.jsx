import LayoutBuild from '../v2/LayoutBuild'
import {useReveal} from '../v2/useReveal'
import {ModelChoice} from '../v2/ModelChoice'
import {chosenModel} from '../v2/modelChoice.mjs'
import Mini from './DesignCard'
import {artLabels} from './artLabels.mjs'
import {localDirection} from './artDirection.mjs'
import {useEffect,useRef,useState} from 'react'
import {ChevronDown,Mic,Sparkles,Square} from 'lucide-react'
import api from '../src/services/api'
import {sameSession} from '../sessionPolicy.mjs'
import {labels} from './copy.mjs'
import {firstWords} from './firstWords.mjs'
import {spokenDesign,studioText} from './studio.mjs'
import {validWork} from './firstWebsite.mjs'
import {products} from './merchantAnswers.mjs'
import {providerName} from './designStudio.mjs'
import {designLabels,localChoices,validSet,validPresentation} from './presentation.mjs'
import useDictation from './useDictation'
import './designPicker.css'

export default function DesignPicker({language,session,channel,work,name,businessId,current,provider:legacy,options,items=products(work),city,onBusy,initial,disabled,photo,onPick,refresh,recent,remember}){
 const d=designLabels(language),t=labels(language)
 const [selected,select]=useState(recent?.provider)
 const choice=chosenModel(options,selected)
 const provider=options?choice?.provider:legacy
 const store=channel==='store'
 const names=items.filter(Boolean)
 const shared=store&&options?[...new Set(names.filter(s=>s.length<=50&&validWork(s)))].slice(0,8):[]
 const context=JSON.stringify(shared)
 // Only the most recent successful set, in this component's owner session.
 // Going back to compare choices must never trigger another paid request.
 const previous=recent&&recent.businessId===businessId&&recent.work===work&&recent.channel===channel&&
  recent.language===language&&recent.provider===provider&&recent.context===context?recent:null
 const [change,setChange]=useState(previous?.text||'')
 const [choices,setChoices]=useState(()=>previous?.choices||localChoices(work,channel))
 const [manual,customize]=useState(current)
 const [source,setSource]=useState(previous?.source||'')
 const [message,warn]=useState('')
 const [busy,lock]=useState(false)
 const request=useRef(null)
 const [manualOpen,showManual]=useState(false)
 const [revision,reveal]=useState(0)
 const results=useReveal(revision)
 useEffect(()=>()=>request.current?.abort(),[])
 const locked=busy||disabled
 const {listening,speak}=useDictation({language,session,t,warn,write:(words,uncertain)=>{
  if(request.current||disabled)return
  const short=words.toLowerCase().replace(/[.,!?।]/gu,' ').trim()
  const index=spokenDesign(short,choices,[0,1,2],0)
  const pick=/^(?:(?:option|design|number|विकल्प|डिज़ाइन) )?(?:[123१२३]|one|two|three|first|second|third|pehla|dusra|doosra|teesra|पहला|दूसरा|तीसरा|एक|दो|तीन)(?: (?:design|one|wala|वाला|डिज़ाइन|डिजाइन))?$/u.test(short)
  if((manualOpen||source||!choice)&&!uncertain&&pick&&index!==null&&validPresentation(choices[index]))return onPick({...choices[index],direction:choices[index].direction||localDirection(work,index)})
  if(provider)setChange(words)
  if(uncertain||!provider)warn(studioText(language).unclear)
 }})
 async function generate(){
  if(request.current||locked||!provider||listening)return
  if(!sameSession(session,localStorage.getItem('rankai_token')))return warn(t.expired)
  const text=change.trim()
  if(text&&!validWork(text))return warn(t.sensitive)
  const via=providerName(provider)
  const details=shared.length?'\n'+d.products+' · '+shared.join(' · '):''
  if(!confirm(d.notice+' '+via+'?\n'+work+details+(text?'\n'+text:'')+(current?.invitation?'\n'+current.invitation:'')+'\n'+d.privacy+' · '+d.cost))return
  const controller=new AbortController()
  request.current=controller
  lock(true);onBusy?.(true);warn('')
  try{
   const consent=choice?{work,...(store?{products:shared}:{}),approval:{...choice,consent:true}}:{provider,consent:true}
   const payload={channel,language,...consent,...(businessId?{businessId}:{work}),
    ...(current?{current}:{}),...(text?{change:text}:{})}
   const {data}=await api.post('/experience/simple/action-design',payload,
    {expectedSession:session,signal:controller.signal,timeout:25000})
   if(controller.signal.aborted||!sameSession(session,localStorage.getItem('rankai_token')))return
   if(!validSet(data.data?.choices)||(store&&choice&&(!data.data.choices.every(p=>p.cover&&p.spacing&&p.art&&p.invitation)||
     new Set(data.data.choices.map(p=>p.cover)).size!==3)))throw Error()
   reveal(i=>i+1)
   remember?.({work,language,channel,businessId,provider,context,source:via,text,choices:data.data.choices})
   setChoices(data.data.choices);setSource(via)
  }catch(err){
   if(!controller.signal.aborted)warn(err.response?.status===429?d.limit:err.response?.status===400?t.sensitive:err.response?.status===409?d.retry:d.failed)
  }finally{
   if(!controller.signal.aborted){
    request.current=null;lock(false);onBusy?.(false)
    refresh?.()
   }
  }
 }
 return <section className="ap-panel" aria-busy={busy} lang={language==='hi'?'hi':'en'}>
   {session&&<div className="ap-brief">
     {options&&name&&<div className="ap-store-name"><b dir="auto">{name}</b>{city&&<span dir="auto">{city}</span>}</div>}
     {options?.length>1&&<ModelChoice options={options} selected={selected} choose={select} disabled={locked||listening}/>}
     <label>{store&&options&&provider?d.storeAi:initial?d.title:d.edit}
       {provider&&<input type="text" maxLength={180} disabled={locked||listening} value={change}
         placeholder={store&&options?d.storeHint:d.hint} onChange={e=>{setChange(e.target.value);warn('')}}/>}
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
   {busy?<LayoutBuild {...{language,name,work,store}} items={names}/>:options&&provider&&!manualOpen&&!source?
    <button className="ap-manual" type="button" disabled={locked} onClick={()=>showManual(true)}>{d.manualPick}<ChevronDown size={15}/></button>:<>
   <p role="status" ref={results}>{source?source+' · '+d.review:artLabels(language)('manual')}</p>
   {current&&!source&&<div className="ap-current">
     <Mini index={null} style={manual} website={channel==='website'} {...{language,photo,work,name,onPick,items:names,city}}
       disabled={locked||listening} customize={customize}/>
   </div>}
   <div className="ap-options" key={revision} data-reveal={!!source}>
     {choices.map((item,index)=><Mini key={item.design} style={item} website={channel==='website'}
      {...{index,language,photo,work,name,onPick,items:names,city}} disabled={locked||listening}
      customize={next=>setChoices(choices.map((row,i)=>i===index?next:row))}/>)}
   </div></>}
 </section>
}
