import {useEffect,useRef,useState} from 'react'
import {Camera,Check,ChevronRight,LockKeyhole,Mic,Square,Trash2,X} from 'lucide-react'
import {sameSession} from '../sessionPolicy.mjs'
import {additions,photoSize,validBatch} from './catalogue.mjs'
import useDictation from './useDictation'
import './capture.css'

export default function CatalogueCapture({existing,session,language,t,apply,close}) {
  const [text,write]=useState('')
  const [names,review]=useState(null)
  const [reading,progress]=useState(null)
  const [error,warn]=useState('')
  const [skipped,omit]=useState(0)
  const {listening,speak}=useDictation({language,session,t,write,warn})
  const dialog=useRef(null),input=useRef(null),task=useRef(null)
  const current=()=>sameSession(session,localStorage.getItem('rankai_token'))
  const busy=reading!==null
  useEffect(()=>{
    const modal=dialog.current
    modal.showModal()
    return ()=>{modal.close();task.current?.abort()}
  },[])
  function parse(value,source){
    if(!current())return warn(t.expired)
    const result=additions(existing,value,source)
    omit(result.skipped)
    if(!result.names.length)return warn(t.noneRead)
    warn('')
    review(result.names)
  }
  async function read(file){
    if(!file||busy||listening)return
    if(!current())return warn(t.expired)
    if(!['image/jpeg','image/png'].includes(file.type)||file.size>6*1024*1024)return warn(t.photoIssue)
    const controller=new AbortController()
    task.current=controller
    const signal=controller.signal
    progress(0);warn('')
    const timer=setTimeout(()=>{
      if(task.current===controller){controller.abort();warn(t.cannotRead);progress(null)}
    },45000)
    try{
      photoSize(file.type,new Uint8Array(await file.slice(0,512*1024).arrayBuffer()))
      signal.throwIfAborted()
      const {readList}=await import('./readList.mjs')
      const value=await readList(file,signal,progress)
      if(!signal.aborted)parse(value,'photo')
    }catch(e){
      if(!signal.aborted)warn(e.message==='Unsupported photo'?t.photoIssue:t.cannotRead)
    }finally{
      clearTimeout(timer)
      if(!signal.aborted)progress(null)
    }
  }
  const valid=names&&validBatch(existing,names)
  return <dialog ref={dialog} aria-labelledby="capture-heading" className="gs-capture" onCancel={close}>
    <div className="gc-top"><span>{t.assistant}</span><button type="button" onClick={close} aria-label={t.dismissList}><X size={20}/></button></div>
    <h2 id="capture-heading">{names?t.reviewList:t.addList}</h2>
    {names?<div>
      <p>{t.checkNames}</p>
      {skipped>0&&<p role="status">{t.skippedNames} {skipped}</p>}
      {names.map((name,i)=><div className="gc-item" key={i}>
        <span>{i+1}</span>
        <input value={name} aria-label={t.itemName+' '+(i+1)} maxLength={150}
          onChange={e=>review(names.map((n,j)=>i===j?e.target.value:n))}/>
        <button type="button" aria-label={t.removeName+' '+(i+1)} onClick={()=>review(names.filter((_,j)=>j!==i))}><Trash2 size={17}/></button>
      </div>)}
      {!valid&&<p role="alert">{t.fixNames}</p>}
      <button type="button" className="gc-next" disabled={!valid}
        onClick={()=>current()?apply(names.map(n=>n.trim())):warn(t.expired)}><Check size={18}/>{t.useList} ({names.length})</button>
      <button type="button" className="gc-back" onClick={()=>{review(null);warn('')}}>{t.tryList}</button>
    </div>:<>
      <p>{t.nameHints}</p>
      <input hidden ref={input} type="file" accept="image/png,image/jpeg" onChange={e=>{read(e.target.files?.[0]);e.target.value=''}}/>
      <button type="button" className="gc-photo" disabled={busy||listening||!!text.trim()} onClick={()=>input.current.click()}>
        <Camera size={23}/><span>{t.choosePhoto}<small>{t.photoHints}</small></span><ChevronRight size={17}/>
      </button>
      {busy?<p role="status">{t.readingList} {reading>0?reading+'%':''}</p>:<>
        <div className="gc-text">
          <textarea aria-label={t.typeList} value={text} rows={3} maxLength={480}
            onChange={e=>{write(e.target.value);warn('')}} disabled={listening} placeholder={t.typeList}/>
          <button type="button" aria-label={listening?t.stopMic:t.speak} aria-pressed={listening}
            disabled={!!text.trim()&&!listening} onClick={speak}>{listening?<Square size={18}/>:<Mic size={21}/>}</button>
        </div>
        {listening&&<p role="status">{t.listening}</p>}
        <button type="button" className="gc-next" disabled={!text.trim()||listening} onClick={()=>parse(text,'list')}>{t.reviewList}<ChevronRight size={18}/></button>
      </>}
      <p className="gc-data"><LockKeyhole size={16}/>{t.photoPrivacy}</p>
    </>}
    {error&&<p role="alert">{error}</p>}
  </dialog>
}
