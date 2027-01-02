import {DesignInbox} from './DesignInbox'
import {jobWords,startJob} from './inbox.mjs'
import {themeRequest} from './themeQueue.mjs'
import LayoutBuild from '../v2/LayoutBuild'
import {useReveal} from '../v2/useReveal'
import {ModelChoice} from '../v2/ModelChoice'
import {chosenModel} from '../v2/modelChoice.mjs'
import Mini from './DesignCard'
import {artLabels} from './artLabels.mjs'
import {localDirection} from './artDirection.mjs'
import {useEffect,useRef,useState} from 'react'
import {Mic,Sparkles,Square} from 'lucide-react'
import api from '../src/services/api'
import {sameSession} from '../sessionPolicy.mjs'
import {labels} from './copy.mjs'
import {spokenDesign,studioText} from './studio.mjs'
import {validWork} from './firstWebsite.mjs'
import {products} from './merchantAnswers.mjs'
import {providerName} from './designStudio.mjs'
import {designLabels,localChoices,validBatch,validPresentation} from './presentation.mjs'
import useDictation from './useDictation'
import './designPicker.css'

export default function DesignPicker({samplePreview,language,session,channel,work,name,businessId,current,provider:legacy,options,items=products(work),city,onBusy,initial,disabled,photo,onPick,refresh,recent,remember}){
 const d=designLabels(language),t=labels(language)
 const [selected,select]=useState(recent?.provider)
 const choice=chosenModel(options,selected)
 const provider=options?choice?.provider:legacy
 const store=channel==='store'
 const names=items.filter(Boolean)
 const shared=store&&options?[...new Set(names.filter(s=>s.length<=50&&validWork(s)))].slice(0,8):[]
 const context=JSON.stringify(shared)
 // Keep client-side batches in memory. The optional encrypted inbox has a 24 hour TTL.
 // Going back to compare choices must never trigger another paid request.
 const previous=recent&&recent.businessId===businessId&&recent.work===work&&recent.channel===channel&&
  recent.language===language&&recent.provider===provider&&recent.context===context?recent:null
 const [change,setChange]=useState(previous?.text||'')
 const [sets,setBatches]=useState(()=>previous?.sets||[])
 const [selectedSet,showSet]=useState(previous?.selectedSet??0)
 const [manual,customize]=useState(current)
 const [samples,showSamples]=useState([])
 const batch=sets[selectedSet]
 const choices=batch?.rows||samples
 const source=batch?.source
 const briefInput=useRef(null)
 const saveBatches=(next,index,text=change,model=provider)=>{
  setBatches(next);showSet(index)
  remember?.({work,language,channel,businessId,provider:model,context,sets:next,selectedSet:index,text})
 }
 function openSamples(){
  const rows=localChoices(work,channel)
  showSamples([...rows,...rows].map((row,i)=>({...row,direction:{...localDirection(work,i),
   composition:['panorama','split','poster','orbit','folio','ribbon'][i],
   mark:['none','petal','facet','sun','loop','none'][i],display:['plain','journal','index','mosaic','index','plain'][i],
   button:['soft','pill','square'][i%3]}})))
 }
 function customizeRow(next){
  const rows=choices.map((row,i)=>i===next.index?next.value:row)
  if(!batch)return showSamples(rows)
  saveBatches(sets.map((b,i)=>i===selectedSet?{...b,rows}:b),selectedSet)
 }
 const [message,warn]=useState('')
 const [busy,lock]=useState(false)
 const [queue,waiting]=useState(0)
 const request=useRef(null)
 const [watchJob,watch]=useState('')
 const [revision,reveal]=useState(0)
 const results=useReveal(revision)
 useEffect(()=>()=>request.current?.abort(),[])
 const locked=busy||disabled||!!watchJob
 const {listening,speak}=useDictation({language,session,t,warn,write:(words,uncertain)=>{
  if(request.current||locked)return
  const short=words.toLowerCase().replace(/[.,!?।]/gu,' ').trim()
  const index=spokenDesign(short,choices,choices.map((_,i)=>i),0)
  const pick=/^(?:(?:option|design|number|विकल्प|डिज़ाइन) )?(?:[123456१२३४५६]|one|two|three|four|five|six|first|second|third|fourth|fifth|sixth|pehla|dusra|doosra|teesra|chautha|paanchva|chhatha|चार|पाँच|छह|चौथा|पाँचवाँ|छठा|पहला|दूसरा|तीसरा|एक|दो|तीन)(?: (?:design|one|wala|वाला|डिज़ाइन|डिजाइन))?$/u.test(short)
  if(choices.length&&!uncertain&&pick&&index!==null&&validPresentation(choices[index]))return onPick({...choices[index],direction:choices[index].direction||localDirection(work,index)})
  if(provider)setChange(words)
  if(uncertain||!provider)warn(studioText(language).unclear)
 }})
 function restore(job){
  if(!sameSession(session,localStorage.getItem('rankai_token')))return
  watch('');waiting(0);onBusy?.(false);lock(false)
  const rows=job.data?.choices
  if(!validBatch(rows))return warn(jobWords(language,'review'))
  const index=sets.findIndex(set=>set.id===job.id)
  if(index!==-1){showSet(index);return}
  reveal(i=>i+1);setChange('');warn('')
  saveBatches([...sets,{id:job.id,rows,source:providerName(job.provider),original:rows.map(row=>row.direction)}],sets.length,'')
  refresh?.()
 }
 async function generate(){
  if(request.current||locked||!provider||listening)return
  if(!sameSession(session,localStorage.getItem('rankai_token')))return warn(t.expired)
  const text=change.trim()
  if(text&&!validWork(text))return warn(t.sensitive)
  const via=providerName(provider)
  const details=shared.length?'\n'+d.products+' · '+shared.join(' · '):''
  const avoid=sets.slice(-3).flatMap(batch=>batch.original)
  const note=avoid.length?'\n'+d.prior:''
  if(!confirm(d.notice+' '+via+'?\n'+work+details+(text?'\n'+text:'')+(current?.invitation?'\n'+current.invitation:'') +note+(choice?.background?'\n'+jobWords(language,'notice'):'')+'\n'+d.privacy+' · '+d.cost))return
  const controller=new AbortController()
  request.current=controller
  waiting(0);lock(true);onBusy?.(true);warn('')
  try{
   const consent=choice?{work,...(store?{products:shared}:{}),approval:{provider:choice.provider,version:choice.version,consent:true}}:{provider,consent:true}
   const payload={channel,language,...consent,...(avoid.length?{avoid}:{}),...(businessId?{businessId}:{work}),
    ...(current?{current}:{}),...(text?{change:text}:{})}
   if(choice?.background){
    const id=await startJob(api,payload,controller.signal,session)
    if(!controller.signal.aborted&&sameSession(session,localStorage.getItem('rankai_token')))watch(id)
    return
   }
   const {data}=await themeRequest(body=>api.post('/experience/simple/action-design',body,
    {expectedSession:session,signal:controller.signal,timeout:50000}),payload,controller.signal,waiting)
   if(controller.signal.aborted||!sameSession(session,localStorage.getItem('rankai_token')))return
   if(!validBatch(data.data?.choices)||(store&&choice&&(!data.data.choices.every(p=>p.cover&&p.spacing&&p.art&&p.invitation)||
     new Set(data.data.choices.map(p=>p.cover)).size!==3)))throw Error()
   reveal(i=>i+1)
   const rows=data.data.choices
   saveBatches([...sets,{rows,source:via,original:rows.map(row=>row.direction)}],sets.length,'',provider)
   setChange('')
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
     <label>{source?d.feedback:store&&options&&provider?d.storeAi:initial?d.title:d.edit}
       {provider&&<input ref={briefInput} type="text" maxLength={180} disabled={locked||listening} value={change}
         placeholder={source?d.refine:store&&options?d.storeHint:d.hint} onChange={e=>{setChange(e.target.value);warn('')}}/>}
     </label>
     <div className="ap-tools">
       {provider&&<button type="button" disabled={locked||listening} onClick={generate}>
         <Sparkles size={17}/>{busy?d.pending:(source?d.more:d.ai)+' · '+providerName(provider)+' · '+d.cost}
       </button>}
       {provider&&<button type="button" aria-pressed={listening} disabled={locked} onClick={speak}>
         {listening?<Square size={16}/>:<Mic size={17}/>}{listening?t.stopMic:d.listen}
       </button>}
     </div>
     <small>{provider?d.privacy:d.unavailable}</small>
     {message&&<p role="alert">{message}</p>}
   </div>}
   {choice?.background&&<DesignInbox session={session} query={JSON.stringify({channel,language,work,...(businessId?{businessId}:{}),...(store?{products:shared}:{})})}
     language={language} active={watchJob} watch={watch} onResult={restore} disabled={disabled||busy||listening} shown={sets.map(set=>set.id)}/>}
   {busy||watchJob?<LayoutBuild background={!!watchJob} {...{language,name,work,store,queue}} items={names}/>:<>
   {samplePreview&&!choices.length&&!provider&&<button type="button" className="ap-manual" disabled={locked} onClick={openSamples}>{d.sample}</button>}
   <p role="status" ref={results} hidden={!choices.length}>{source?source+' · '+d.review:choices.length?artLabels(language)('manual'):''}</p>
   {sets.length>1&&<div className="at-batches">{sets.map((set,index)=><button type="button" key={index} disabled={locked}
    aria-pressed={index===selectedSet} onClick={()=>saveBatches(sets,index)}>{d.batchLabel} {index+1}</button>)}</div>}
   {current&&!source&&<div className="ap-current">
     <Mini index={null} style={manual} website={channel==='website'} {...{language,photo,work,name,onPick,items:names,city}}
       disabled={locked||listening} customize={customize}/>
   </div>}
   {!!choices.length&&<div className="ap-options" key={revision+'-'+selectedSet} data-reveal={!!source}>
     {choices.map((item,index)=><Mini key={index} style={item} website={channel==='website'}
      {...{index,language,photo,work,name,onPick,items:names,city}} disabled={locked||listening}
      customize={value=>customizeRow({index,value})}/>)}
   </div>}
   {source&&provider&&<button type="button" className="at-next" disabled={locked||listening}
     onClick={()=>{briefInput.current?.focus({preventScroll:true});briefInput.current?.scrollIntoView({block:'center'})}}><Sparkles size={16}/>{d.more} · {d.cost}</button>}
   </>}
 </section>
}
