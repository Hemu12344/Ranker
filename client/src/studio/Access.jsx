import {useAuth} from '../src/context/authState'
import {clearGuestCanvas,offerGuestCanvas} from './entry.mjs'
import {labels} from './coauthor.mjs'
import ShareCard from './ShareCard'
import {useState} from 'react'
import {Link} from 'react-router-dom'
import {ArrowUpRight,LockKeyhole} from 'lucide-react'
import {token,path} from './useAccess'
import api,{previewOnly} from '../src/services/api'
import {sameSession,usableToken} from '../sessionPolicy.mjs'
import {premium,draftChange,readDraft,workspaceURL} from './workspace.mjs'

export function Picker({access,t,disabled,language='en',site}){
 const {user,eligible,rows,pick,loading,choose,error,refresh,page}=access
 const {refreshUser}=useAuth()
 const [status,report]=useState('')
 async function resume(){
  const session=token()
  if(!usableToken(session)||!offerGuestCanvas(site,session))return report('missing')
  report('waiting')
  const account=await refreshUser().catch(()=>null)
  if(!account){
   clearGuestCanvas()
   report('missing')
  }else setTimeout(clearGuestCanvas,1000)
 }
 if(loading)return <span role="status">…</span>
 if(!eligible)return <div className="gbsx-writer">
  <p>{t(['Preview and edit here for free. A paid owner or admin account unlocks hosted copy updates and HTML export.',
   'ड्राफ़्ट मुफ्त में बदलें। वेबसाइट का टेक्स्ट सेव करने और HTML डाउनलोड के लिए सशुल्क मालिक या एडमिन खाता चाहिए।',
   'Yahan free mein edit karein. Website ka text save karne aur HTML download ke liye paid owner ya admin account chahiye.'])}</p>
  {!previewOnly&&<Link target="_blank" rel="noopener" to={user?'/dashboard':'/login?start=web&lang='+language}><LockKeyhole size={16}/>{user?'Dashboard':t(['Sign in','लॉगिन','Login'])}</Link>}
  {!user&&!previewOnly&&<Link target="_blank" rel="noopener" to={'/login?mode=register&start=web&lang='+language}>{t(['Create an account','खाता बनाएँ','Account banayein'])}<ArrowUpRight size={15}/></Link>}
  {!user&&site&&!previewOnly&&<>
   <button className="gbsx-light" disabled={status==='waiting'} onClick={resume}>{t(['Continue after sign-in','लॉगिन के बाद जारी रखें','Login ke baad continue karein'])}</button>
   {status==='missing'&&<small role="status">{t(['Sign in first in the other tab. This preview is still here.','पहले दूसरे टैब में लॉगिन करें। आपका ड्राफ़्ट यहीं है।','Pehle doosre tab mein login karein. Preview yahin hai.'])}</small>}
  </>}
  <Link target="_blank" rel="noopener" to="/pricing">{t(['Compare plans','प्लान देखें','Plans dekhein'])}<ArrowUpRight size={15}/></Link>
 </div>
 return <>
  {rows?.length>0&&<label>{t(['Business','व्यवसाय','Business'])}<select value={pick} onChange={e=>choose(e.target.value)} disabled={disabled}>
   <option value="">—</option>{rows.map(b=><option key={b._id} value={b._id}>{b.name}</option>)}
  </select></label>}
  {error?<button type="button" className="gbsx-light" onClick={refresh}>{t(['Could not load. Try again','फिर कोशिश करें','Dobara try karein'])}</button>:
    !rows||pick&&!page?<span role="status">…</span>:!rows.length?<Link to="/dashboard/businesses">{t(['Add a business','व्यवसाय जोड़ें','Business jodein'])}</Link>:null}
 </>
}

export default function Account({access,site,t,apply,download,saving,onSaved}){
 const {business:b,page,session,eligible,pick,workspace}=access
 const [busy,wait]=useState(false)
 const [notice,say]=useState('')
 const [approved,approve]=useState(null)
 const [include,setInclude]=useState({})
 const checked=approved?.site===site&&approved?.revision===page?.revision&&approved?.include===include
 const optional=[
  ['visual',t(['Layout & supported colours','लेआउट और उपलब्ध रंग','Layout aur supported colours'])],
  ...(page?.websiteTier==='advanced'?[
   ...(site.faq.length?[['faq',t(['Replace FAQs','सवाल बदलें','FAQ replace karein'])]]:[]),
   ...(site.services?.length?[['services',t(['Match descriptions by catalogue name','सूची में समान नाम के विवरण','Catalogue mein same naam ki details'])]]:[])
  ]:[])
 ]
 const next=draftChange(b,page,site,{...include,faq:include.faq&&site.faq.length>0})
 const fields={headline:'Headline',intro:'Introduction',action:'Button',aboutTitle:'About heading',about:'Story'}
 async function save(){
  if(!next?.diff.length||busy||!checked||!sameSession(session,token()))return
  wait(true);say('');approve(null)
  try{
   const {data}=await api.put(path(pick),next.body,{expectedSession:session})
   if(!sameSession(session,token()))return
   setInclude({})
   access.update(data)
   onSaved(site,pick,data.revision)
   say(t(['Private draft saved. Review the hosted design before publishing.','ड्राफ़्ट सेव हुआ। प्रकाशित करने से पहले डिज़ाइन जाँचें।','Draft saved. Publish se pehle hosted design check karein.']))
  }catch(e){say(e.response?.data?.message||t(['Could not save. Reload the current version.','सेव नहीं हुआ। फिर लोड करें।','Save nahi hua. Dobara load karein.']))}
  finally{wait(false)}
 }
 return <>
  <ShareCard {...{site,t}}/>
  <Picker {...{access,t,site}} language={site.lang} disabled={busy}/>
  {eligible&&page&&b&&<>
   <strong>{workspace.plan} · {b.name}</strong>
   <a className="gbsx-light" href={workspaceURL(pick,'editor')} target="_blank" rel="noopener">{t(['Full editor & publishing','एडिटर और प्रकाशन','Full editor aur publish'])}<ArrowUpRight size={15}/></a>
   {!premium(page)?<>
    <p>{t(['Studio updates and export require a paid plan.','स्टूडियो अपडेट और डाउनलोड के लिए सशुल्क प्लान चाहिए।','Studio updates aur export ke liye paid plan chahiye.'])}</p>
    <button className="gbsx-light" onClick={access.refresh}>{t(['Check plan again','प्लान फिर जाँचें','Plan dobara check karein'])}</button>
    <a href="/dashboard/subscription" target="_blank" rel="noopener">{t(['View plan','प्लान देखें','Plan dekhein'])}</a>
   </>:<>
    <button className="gbsx-light" disabled={busy} onClick={()=>apply(readDraft(b,page,site.lang),b.name)}>{t(['Load business copy','व्यवसाय का टेक्स्ट लाएँ','Business ka text laayein'])}</button>
    <button className="gbsx-light" disabled={saving||busy} onClick={download}>{t(['Download preview HTML','HTML डाउनलोड करें','HTML download karein'])}</button>
    <p>{t(['Include optional updates in this draft. Review images, links and publishing in the full editor.',
     'इस ड्राफ़्ट में वैकल्पिक बदलाव चुनें। फ़ोटो, लिंक और प्रकाशन के लिए पूरा एडिटर खोलें।',
     'Optional changes chunein. Photos, links aur publish ke liye full editor kholein.'])}</p>
    {optional.map(([key,label])=><label key={key} className="gbsx-approve">
     <input type="checkbox" checked={!!include[key]} disabled={busy} onChange={e=>setInclude({...include,[key]:e.target.checked})}/>{label}
    </label>)}
    {include.visual&&['Ink','Clay'].includes(site.palette)&&<small>{t(['This colour is preview-only. Your hosted colour will stay the same.','यह रंग सिर्फ़ प्रीव्यू में है। वेबसाइट का रंग नहीं बदलेगा।','Ye colour sirf preview ke liye hai. Hosted colour same rahega.'])}</small>}
    {include.services&&site.services?.some(s=>!(page.draft||page.live||next?.body.profile)?.catalogue?.includes(s.name))&&<small>{t(['Unmatched items stay in the preview. Add their exact names in the full editor first.','सूची में न मिलने वाले नाम पहले पूरे एडिटर में जोड़ें।','Missing names pehle full editor mein jodein.'])}</small>}
    {notice&&<strong role="status">{notice}</strong>}
    {!next?<><small>{t(['Check FAQ entries and the 240-character intro or reload the latest version.',
     'ताज़ा टेक्स्ट लाएँ और परिचय 240 अक्षरों में रखें।','Latest text laayein aur intro 240 characters mein rakhein.'])}</small>
     <button className="gbsx-light" onClick={access.refresh}>Refresh</button></>:next?.diff.length?<>
     {next.diff.map(({field,from,to})=><div className="gbsx-diff" key={field}><strong>{fields[field]||t(labels[field])}</strong><del>{from||'—'}</del><ins>{to||'—'}</ins></div>)}
     <label className="gbsx-approve"><input type="checkbox" disabled={busy} checked={checked} onChange={e=>approve(e.target.checked?{site,revision:page.revision,include}:null)}/>
      {t(['I reviewed these changes for','मैंने बदलाव जाँच लिए हैं','Maine changes check kiye hain'])} {b.name}</label>
     <button className="gbsx-primary" onClick={save} disabled={!checked||busy}>{t(['Save private draft','निजी ड्राफ़्ट सेव करें','Private draft save karein'])}</button>
    </>:next&&!notice?<small>{t(['No copy changes','टेक्स्ट में बदलाव नहीं','Text mein koi change nahi'])}</small>:null}
   </>}
  </>}
 </>
}
