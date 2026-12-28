import {useEffect,useRef,useState} from 'react'
import { Link } from 'react-router-dom'
import { MessageCircleQuestion, Send, X, ArrowUpRight } from 'lucide-react'
import { guideTopics, guideAnswer } from './helpGuide.mjs'
import './guide.css'

export default function GrovayaGuide({items,lang}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[history,setHistory]=useState([])
 const list=useRef(null),button=useRef(null),input=useRef(null)
 const hi=lang==='hi'
 useEffect(()=>{if(open)input.current?.focus()},[open])
 useEffect(()=>{if(open&&list.current)list.current.scrollTop=list.current.scrollHeight},[history,open])
 function close(){setOpen(false);button.current?.focus()}
 function ask(value,label=value){
  const question=value.trim();if(!question)return
  const result=guideAnswer(question,items,lang)
  setHistory(old=>[...old.slice(-9),{question:label,...result}]);setQuery('')
 }
 return <div className="gv-guide">
  {open&&<section className="gv-guide-panel" role="dialog" aria-label={hi?'Growbhaya सहायता':'Growbhaya guide'} onKeyDown={e=>{if(e.key==='Escape')close()}}>
   <header><div className="gv-guide-title"><MessageCircleQuestion size={22}/><div><strong>{hi?'Growbhaya गाइड':'Growbhaya Guide'}</strong><small>{hi?'सुविधाओं का उपयोग करें':'Learn how to use your workspace'}</small></div></div><button type="button" onClick={close} aria-label={hi?'बंद करें':'Close guide'}><X size={18}/></button></header>
   <div className="gv-guide-messages" ref={list} role="log" aria-live="polite">
    <div className="gv-guide-answer">{hi?'नमस्ते! आपका अगला काम क्या है? नीचे चुनें या सवाल लिखें।':'Hi! What would you like to do today? Choose a topic or type a question.'}</div>
    {history.map((h,i)=><div key={i} className="gv-guide-turn"><div className="gv-guide-user">{h.question}</div><div className="gv-guide-answer">{h.text}{h.links.map(l=><Link onClick={close} key={l.to} to={l.to}>{l.label}<ArrowUpRight size={13}/></Link>)}</div></div>)}
   </div>
   <div className="gv-guide-topics">{guideTopics(items,lang).map(t=><button key={t.id} type="button" onClick={()=>ask(t.id,t.label)}>{t.label}</button>)}</div>
   <form onSubmit={e=>{e.preventDefault();ask(query)}}><input ref={input} value={query} maxLength={200} onChange={e=>setQuery(e.target.value)} placeholder={hi?'अपना सवाल लिखें…':'Ask about a feature…'} aria-label={hi?'अपना सवाल':'Your question'}/><button type="submit" disabled={!query.trim()} aria-label={hi?'भेजें':'Send'}><Send size={18}/></button></form>
   <small className="gv-guide-foot">{hi?'उपयोग गाइड · कोई AI शुल्क नहीं':'Product guide · no AI requests or charges'}</small>
  </section>}
  <button ref={button} className="gv-guide-launch" type="button" aria-expanded={open} aria-label={hi?'सहायता गाइड':'Open help guide'} onClick={()=>open?close():setOpen(true)}><MessageCircleQuestion size={23}/><span>{hi?'सहायता':'Help'}</span></button>
 </div>
}
