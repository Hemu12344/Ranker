import {useEffect,useState,useRef} from 'react'
import {Bookmark} from 'lucide-react'
import api from './src/services/api'
import './basket.css'

export default function SavedBasket({path,token,products,cart,restore,t,disabled}){
 const [data,show]=useState(),[loading,load]=useState(false),[message,note]=useState(''),[attempt,retry]=useState(0)
 const lock=useRef(false)
 const url=path+'/buyer/cart'
 useEffect(()=>{
  const c=new AbortController()
  api.get(url,{headers:{'X-Store-Session':token},signal:c.signal}).then(r=>{
   if(!c.signal.aborted)show(r.data)
  }).catch(()=>{if(!c.signal.aborted)show(null)})
  return ()=>c.abort()
 },[url,token,attempt])
 const saved=data?.revision
 const lines=data?.items||[]
 const ready=lines.filter(i=>i.available&&products?.some(p=>p._id===i.productId&&p.inStock&&p.priceMinor===i.priceMinor))
 const refresh=()=>{show(undefined);retry(n=>n+1)}
 const items=Object.entries(cart).map(([productId,quantity])=>({productId,quantity}))
 const busy=loading||disabled
 async function write(action){
  if(lock.current||busy||!data)return
  if(saved&&!confirm(action==='save'?t('Replace the previous saved cart?','पुराना सेव कार्ट बदलें?','Saved cart badlein?'):
    t('Remove the saved copy?','सेव की हुई कॉपी हटाएँ?','Saved copy hatayein?')))return
  lock.current=true;load(true);note('')
  try{
   const result=await api.post(url,{action,revision:data.revision,...(action==='save'?{items,approved:true}:{})},{headers:{'X-Store-Session':token}})
   show(result.data)
   note(action==='save'?t('Saved for 7 days.','7 दिनों के लिए सेव किया।','7 din ke liye saved.'):t('Saved copy deleted.','सेव कॉपी हटा दी।','Saved copy hata di.'))
  }catch(e){
   if(e.response?.status===409)refresh()
   note(e.response?.status===422?t('Check available items and quantities.','उपलब्ध सामान और मात्रा जाँचें।','Items aur quantity check karein.'):
    t('Check the latest saved copy before retrying.','दोबारा कोशिश से पहले सेव कार्ट जाँचें।','Pehle latest saved cart dekhein.'))
  }finally{lock.current=false;load(false)}
 }
 function apply(){
  if(items.length&&!confirm(t('Replace this cart with available saved items?','इस कार्ट को उपलब्ध सेव सामान से बदलें?','Is cart ko saved items se badlein?')))return
  restore(Object.fromEntries(ready.map(i=>[i.productId,i.quantity])))
  note(t('Review current prices before ordering.','ऑर्डर से पहले नई कीमतें देखें।','Order se pehle current prices dekhein.'))
 }
 if(data&&!saved&&!items.length&&!message)return null
 return <details className="saved-basket">
  <summary><Bookmark size={17}/>{saved?t('Saved cart','सेव कार्ट','Saved cart')+' · '+lines.length:t('Continue on another device','दूसरे फ़ोन पर जारी रखें','Dusre phone par continue karein')}</summary>
  <p>{t('Save your item list for 7 days. Sign in with the same email to restore it. Prices and availability can change.',
   'सामान की सूची 7 दिनों तक रखें। दूसरे फ़ोन पर उसी ईमेल से लॉग इन करें। कीमत और उपलब्धता बदल सकती हैं।',
   'List 7 din ke liye save karein. Wahi email use karein. Price aur stock badal sakte hain.')}</p>
  {lines.map(i=><div key={i.productId}>{i.quantity} × {products?.find(p=>p._id===i.productId)?.name||'—'}
   {!ready.includes(i)?t(' · Unavailable or changed',' · उपलब्ध नहीं या बदलाव',' · Badla ya unavailable'):i.changed?t(' · Price changed',' · कीमत बदली',' · Price badla'):''}</div>)}
  {message&&<p role="status">{message}</p>}
  {data===undefined?<p role="status">…</p>:data===null?<button type="button" onClick={refresh}>{t('Retry','फिर कोशिश करें','Retry')}</button>:<footer>
   {!!items.length&&<button type="button" disabled={busy} onClick={()=>write('save')}>{t('Save this cart','यह कार्ट सेव करें','Cart save karein')}</button>}
   {!!saved&&<><button type="button" disabled={busy||!ready.length} onClick={apply}>{t('Restore','वापस लें','Restore')} · {ready.length}</button>
    <button type="button" disabled={busy} onClick={()=>write('delete')}>{t('Delete copy','कॉपी हटाएँ','Copy hatayein')}</button></>}
  </footer>}
 </details>
}
