import {useEffect,useId,useRef,useState} from 'react'
import {useSearchParams} from 'react-router-dom'
import {publicRollout} from '../simple/startChoice.mjs'
import {ArrowRight,PanelsTopLeft} from 'lucide-react'
import {inspectAddress,publicLabel} from './freeTools.mjs'
import {toolCopy,unsafe} from './toolsCopy.mjs'
import './freeTools.css'

export default function FreeTools({intent,t,cta}){
  const [text,write]=useState('')
  const [result,show]=useState(null)
  const [invalid,flag]=useState(false)
  const input=useRef(null)
  const shortcut=useRef(null)
  const id=useId()
  const labels=toolCopy[intent]
  const [loading,busy]=useState(false)
  const [failed,setFailed]=useState(false)
  const Editor=result?.Editor
  const [query,setQuery]=useSearchParams()
  const shop=intent==='local'&&publicRollout(import.meta.env.VITE_PUBLIC_DESIGN_STUDIO)
  const direct=shop&&query.get('themes')==='store'
  useEffect(()=>{
    if(!direct)return
    let active=true
    import('./Workbench').then(({default:Editor})=>{
      if(active)show({value:'',Editor,themes:true})
    }).catch(()=>{if(active)setFailed(true)})
    return ()=>{active=false}
  },[direct])
  function close(){
    show(null)
    if(direct)setQuery(old=>{const next=new URLSearchParams(old);next.delete('themes');return next},{replace:true})
    requestAnimationFrame(()=>(result.themes?shortcut:input).current?.focus({preventScroll:true}))
  }
  async function submit(e,themes=false){
    e.preventDefault()
    const value=intent==='web'?inspectAddress(text):publicLabel(text)
    const sample=themes&&!text.trim()
    flag(!value&&!sample)
    setFailed(false)
    if(!value&&!sample)return input.current.focus()
    busy(true)
    try{
      const {default:Editor}=await import('./Workbench')
      show({value,Editor,themes})
    }catch{setFailed(true)}
    finally{busy(false)}
  }
  return <>
    <form className="gb-try" id="free-preview" onSubmit={submit} autoComplete="off">
      <label htmlFor={id}>{t(labels.prompt)} <small>{t(['No signup','बिना साइनअप','Bina signup'])}</small></label>
      <div><input ref={input} id={id} value={text} readOnly={loading} placeholder={t(labels.hint)} inputMode={intent==='web'?'url':'text'}
        maxLength={intent==='web'?200:60} aria-invalid={invalid} aria-describedby={invalid?id+'-warning':undefined} spellCheck={false}
        onChange={e=>{flag(false);write(e.target.value)}}/>
        <button type="submit" disabled={loading}>{loading?t(['Opening…','खुल रहा है…','Khul raha hai…']):t(labels.action)}<ArrowRight size={16}/></button>
      </div>
      {invalid&&<small id={id+'-warning'} role="alert">{t(intent==='web'?['Use a public domain and path. Leave out logins, query strings and private links.',
        'सार्वजनिक URL दें। लॉगिन, निजी लिंक और ? के बाद का भाग हटाएँ।','Public URL dein. Login, private link aur ? ke baad ka hissa hata dein.']:unsafe)}</small>}
      {failed&&<small role="alert">{t(['Could not open the tool. Refresh and try again.','टूल नहीं खुला। पेज फिर से खोलें।','Tool nahi khula. Page refresh karein.'])}</small>}
    </form>
    {shop&&<button type="button" className="gb-browse-store" ref={shortcut} disabled={loading} onClick={event=>submit(event,true)}>
      <PanelsTopLeft size={17}/>{t(['Browse store themes','दुकान की थीम देखें','Store themes dekhein'])}<ArrowRight size={15}/>
    </button>}
    {Editor&&<Editor {...{intent,t,cta,close}} value={result.value} themes={result.themes}/>}
  </>
}
