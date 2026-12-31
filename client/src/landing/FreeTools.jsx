import {useId,useRef,useState} from 'react'
import {ArrowRight} from 'lucide-react'
import {inspectAddress,publicLabel} from './freeTools.mjs'
import {toolCopy,unsafe} from './toolsCopy.mjs'
import './freeTools.css'

export default function FreeTools({intent,t,cta}){
  const [text,write]=useState('')
  const [result,show]=useState(null)
  const [invalid,flag]=useState(false)
  const input=useRef(null)
  const id=useId()
  const labels=toolCopy[intent]
  const [loading,busy]=useState(false)
  const [failed,setFailed]=useState(false)
  const Editor=result?.Editor
  async function submit(e){
    e.preventDefault()
    const value=intent==='web'?inspectAddress(text):publicLabel(text)
    flag(!value)
    setFailed(false)
    if(!value)return input.current.focus()
    busy(true)
    try{
      const {default:Editor}=await import('./Workbench')
      show({value,Editor})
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
    {Editor&&<Editor {...{intent,t,cta}} value={result.value} close={()=>{show(null);requestAnimationFrame(()=>input.current?.focus({preventScroll:true}))}}/>}
  </>
}
