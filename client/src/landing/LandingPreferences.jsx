import {useEffect,useId,useRef,useState} from 'react'
import {Cookie, X} from 'lucide-react'
import {Link} from 'react-router-dom'
import {preference,rememberLanding} from './preferences.mjs'
import './preferences.css'

export default function LandingPreferences({choice,ask}){
  const [visible,show]=useState(false)
  const [failed,setFailed]=useState(false)
  const id=useId()
  const link=useRef(null)
  const panel=useRef(null)
  const manual=useRef(false)
  const t=(en,hi,mix)=>choice.language==='hi'?hi:choice.language==='hinglish'?mix:en
  useEffect(()=>{
    if(!ask||preference())return
    const timer=setTimeout(()=>show(true),4200)
    return ()=>clearTimeout(timer)
  },[ask])
  useEffect(()=>{
    if(visible&&manual.current)panel.current?.focus()
  },[visible])
  function close(){
    show(false)
    if(manual.current)link.current?.focus({preventScroll:true})
    manual.current=false
  }
  function save(allow){
    if(rememberLanding(allow,choice))close()
    else setFailed(true)
  }
  return <>
    <button className="gb-cookie-settings" ref={link} type="button" aria-expanded={visible} aria-controls={id}
      onClick={()=>{manual.current=true;show(true);panel.current?.focus()}}>
      {t('Cookie settings','कुकी सेटिंग','Cookie settings')}
    </button>
    {visible&&<aside id={id} className="gb-notice" aria-labelledby={id+'-title'} ref={panel} tabIndex={-1}
      onKeyDown={e=>{if(e.key==='Escape')close()}}>
      <Cookie size={24} aria-hidden="true"/>
      <div>
        <strong id={id+'-title'}>{t('Your cookie choices','कुकी का चुनाव','Cookies ki pasand')}</strong>
        <p>{t('Allow a cookie to remember your language and starting point for 180 days?',
          '180 दिनों तक आपकी भाषा और चुना गया विकल्प याद रखने के लिए कुकी की अनुमति दें?',
          '180 din tak language aur shuruaat ka option yaad rakhne ke liye cookie allow karein?')}{' '}
          <Link to="/privacy">{t('Privacy','गोपनीयता','Privacy')}</Link></p>
        {failed&&<small role="status">{t('Browser storage is blocked. You can still continue.','कुकी बंद हैं। आप आगे बढ़ सकते हैं।','Cookies band hain. Aap aage badh sakte hain.')}</small>}
      </div>
      <div className="gb-notice-options">
        <button type="button" onClick={()=>save(false)}>{t('Essential only','सिर्फ़ ज़रूरी','Sirf zaroori')}</button>
        <button type="button" onClick={()=>save(true)}>{t('Remember choices','याद रखें','Yaad rakhein')}</button>
      </div>
      <button type="button" className="gb-dismiss" aria-label={t('Decide later','बाद में चुनें','Baad mein')} onClick={close}><X size={18}/></button>
    </aside>}
  </>
}
