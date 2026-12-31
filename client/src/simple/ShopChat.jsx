import {addProducts,products,offerLimit} from './merchantAnswers.mjs'
import {privateInput} from '../landing/freeTools.mjs'
import useDictation from './useDictation'
import {useEffect,useRef,useState} from 'react'
import {ArrowRight,Mic,Square,Sparkles,Pencil,Plus,X} from 'lucide-react'
import api from '../src/services/api'
import {sameSession} from '../sessionPolicy.mjs'
import {validDetails} from './draft.mjs'
import {businessKind} from './styles.mjs'

const fields=['name','city','offer']
const limits={name:120,city:100,offer:180}
export default function ShopChat({draft,t,update,provider,session,credits,refresh,preview=false}) {
  const [answer,write]=useState('')
  const [edit,change]=useState('')
  const [error,warn]=useState('')
  const [busy,wait]=useState(false)
  const [items,setItems]=useState([])
  const basket=useRef([])
  function list(next){
    basket.current=next
    setItems(next)
  }
  const flight=useRef(null)
  const field=edit||fields.find(k=>!draft[k].trim())
  const multiple=field==='offer'
  const {listening,speak}=useDictation({language:draft.language,session,t,write:spoken,warn,preview,multiple})
  const canExtract=Boolean(!preview&&provider&&field==='name'&&!draft.name&&credits?.remaining)
  const current=()=>preview?!localStorage.getItem('rankai_token'):sameSession(session,localStorage.getItem('rankai_token'))
  useEffect(()=>()=>{flight.current?.abort()},[])
  function accept(values) {
    if (!current())return warn(t.expired)
    const next={...draft,...values}
    const ready=validDetails(next)
    const kind=businessKind(next.offer+' '+next.name)
    update({...values,category:kind==='other'?next.offer:t[kind],step:ready?'review':'details'})
    if(next.offer)list([])
    write('');change('');warn('')
  }
  const clean=answer.trim()
  const unsafe=/(?:\p{N}[\s-]*){10,}/u.test(clean)||/[<>@]/.test(clean)
  function add(value,finish=false){
    const result=value?addProducts(basket.current,value):{items:basket.current}
    if(result.error)return warn(t[result.error])
    if(!result.items.length)return warn(t.invalid)
    if(finish)return accept({offer:result.items.join(', ')})
    list(result.items);write('');warn('')
  }
  function spoken(value,uncertain){
    if(!field)return
    if(multiple){
      add([clean,value].filter(Boolean).join(', '))
      return
    }
    if(uncertain||edit||clean||value.length>limits[field]||!/\p{L}/u.test(value)||privateInput(value)){
      if(privateInput(value))return warn(t.sensitive)
      write(value);return
    }
    accept({[field]:value})
  }
  async function extract(){
    if(busy||!current()||!canExtract||unsafe||!clean||!confirm(t.share+' '+provider+'?'))return
    const controller=new AbortController()
    flight.current=controller
    wait(true);warn('')
    try {
      const {data}=await api.post('/experience/simple/brief',{text:clean,provider,consent:true},
        {expectedSession:session,signal:controller.signal})
      if(!controller.signal.aborted)accept(data.data)
    } catch {if(!controller.signal.aborted)warn(t.noDraft)}
    finally {if(!controller.signal.aborted){wait(false);refresh()}}
  }
  function send(){
    if(!field)return accept({})
    if(multiple)return add(clean,true)
    if(unsafe||(preview&&privateInput(clean)))return warn(t.sensitive)
    if(!clean||(preview&&!/\p{L}/u.test(clean))||clean.length>limits[field]||field==='city'&&!/\p{L}/u.test(clean))return warn(t.invalid)
    accept({[field]:clean})
  }
  return <div className="gs-chat">
    {fields.filter(k=>draft[k]).map(k=><button type="button" key={k} disabled={busy||listening}
      onClick={()=>{change(k);if(k==='offer')list(products(draft.offer));write(k==='offer'?'':draft[k]);warn('')}}><span><small>{t[k]}</small>{draft[k]}</span><Pencil size={16}/></button>)}
    {field&&<>
      <p aria-live="polite"><Sparkles size={18}/>{t['ask_'+field]}</p>
      {multiple&&<div className="gs-items">
        <small>{t.moreOffers}</small>
        <div aria-live="polite">
          {items.map((item,i)=><button type="button" key={item} disabled={listening}
            aria-label={t.removeOffer+' '+item} onClick={()=>{list(items.filter((_,n)=>n!==i));warn('')}}>
            {item}<X size={15}/></button>)}
        </div>
      </div>}
      <div className="gs-reply">
        <textarea autoComplete="off" rows="2" aria-label={t[field]} value={answer} maxLength={480} disabled={busy||listening}
          placeholder={canExtract?t.story:field==='offer'?t.example:t[field]}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(multiple&&clean)add(clean);else send()}}}
          onChange={e=>{write(e.target.value);warn('')}}/>
        <button type="button" aria-label={listening?t.stopMic:t.speak} aria-pressed={listening} disabled={busy} onClick={speak}>{listening?<Square/>:<Mic/>}</button>
      </div>
      {multiple&&<div className="gs-item-actions">
        <button type="button" disabled={!clean||listening} onClick={()=>add(clean)}><Plus size={16}/>{t.addOffer}</button>
        <small>{items.join(', ').length} / {offerLimit}</small>
      </div>}
      <small role="status">{listening?t.listening:t.safeTalk}</small>
      {canExtract&&<button type="button" disabled={busy||listening||!clean||unsafe} onClick={extract}><Sparkles size={17}/>{busy?t.loading:t.extract} · {provider}</button>}
    </>}
    {error&&<p role="alert">{error}</p>}
    <button type="button" className="gs-primary" onClick={send} disabled={listening||busy||Boolean(field&&!clean&&!(multiple&&items.length))}>{!field||field==='offer'?t.next:t.reply}<ArrowRight size={18}/></button>
  </div>
}
