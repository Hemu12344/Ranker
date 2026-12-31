import {Link} from 'react-router-dom'
import {ArrowUpRight,Globe,RefreshCw} from 'lucide-react'
import {businessLink} from '../experienceTools.mjs'
import {useDesk} from './useDesk'
import './desk.css'

export function languageCopy(lang){
  return (en,hi,hinglish)=>lang==='hi'?hi:lang==='hinglish'?hinglish:en
}
export function Pending({error,reload,t}){
  return <div className="gh-panel" role={error?'alert':'status'}>{error?<>{t('Unable to confirm. Reload before retrying.','पुष्टि नहीं हुई। दोबारा लोड करें।','Confirm nahi hua. Pehle reload karein.')}
    <button type="button" onClick={reload}>{t('Reload','फिर लोड करें','Reload karein')}</button></>:t('Checking latest results…','नतीजे देख रहे हैं…','Naye results dekh rahe hain…')}</div>
}
export default function GrowthDesk({b,lang,owner}){
  const t=languageCopy(lang)
  const path='/tools/outcomes/'+b._id
  const {data,busy,send,reload,error}=useDesk(path)
  if(!data||error)return <Pending {...{error,reload,t}}/>
  const {leads,profile,answers,hits,audit,review,revision}=data
  const check=audit?.ok&&audit.checks[0]
  const link=page=>businessLink(page,b._id)
  const confirmAction=(msg,body,target)=>{
    if(window.confirm(msg))void send(body,target)
  }
  const status={
    waiting:t('Waiting for a new check','नई जाँच बाकी है','Naya check baaki hai'),
    open:t('Still needs attention','अभी सुधार बाकी है','Abhi fix baaki hai'),
    verified:t('Passed on recheck','दोबारा जाँच सफल','Dobara check mein pass hua'),
    changed:t('Checks cannot be compared','जाँच की तुलना संभव नहीं','Dono checks alag hain'),
  }
  return <section className="gd-desk gd-growth" aria-busy={busy}>
    <header><div><small><Globe size={15}/>{t('Website growth','वेबसाइट की प्रगति','Website growth')}</small>
      <h2>{b.website||b.name}</h2></div>
      <button type="button" disabled={busy} onClick={reload}><RefreshCw size={15}/>{t('Refresh','फिर देखें','Refresh')}</button>
    </header>
    <div className="gd-score">
      <Link to={link('leads')}><span>{t('Website leads','वेबसाइट से लीड','Website se leads')}</span>
        <strong>{leads.current}</strong><small>{t('Previous week','पिछले हफ़्ते','Pichhle hafte')} · {leads.previous}</small></Link>
      <Link to={link('seo')}><span>{t('SEO profile','SEO प्रोफ़ाइल','SEO profile')}</span>
        <strong>{profile.passed}/{profile.totalChecks}</strong><small>{t('Checks passed','सफल जाँच','Checks pass')}</small></Link>
      <Link to={link('geo')}><span>{t('AI mentions','AI में ज़िक्र','AI mein zikr')}</span>
        <strong>{answers?hits+'/'+answers:'—'}</strong><small>{answers?t('Unbranded answers','बिना ब्रांड के जवाब','Bina brand wale jawab'):t('No eligible answers','जवाब नहीं मिले','Abhi data nahi')}</small></Link>
    </div>
    <p>{t('Leads cover the last 7 complete UTC days. AI uses up to 20 recent scans.','लीड पिछले 7 पूरे UTC दिन की हैं। AI में हाल के 20 स्कैन तक शामिल हैं।','Leads pichhle 7 poore UTC din ki hain. AI mein 20 tak recent scans hain.')}</p>
    <div className="gd-work">
      <small>{review?status[review.status]:t('Next step','अगला कदम','Agla step')}</small>
      <h3>{review?.title||check?.title||(!b.website?t('Connect a website','वेबसाइट जोड़ें','Website jodein'):
        !data.allowed?t('Review your business profile','प्रोफ़ाइल देखें','Business profile dekhein'):
        !audit?t('Save your first website check','पहली वेबसाइट जाँच करें','Pehla website check karein'):
        !audit.ok?t('Check website availability','वेबसाइट की उपलब्धता जाँचें','Website check karein'):
        t('Review your visibility','ऑनलाइन मौजूदगी देखें','Visibility dekhein'))}</h3>
      {(review||check)&&<p>{review?.action||check?.action}</p>}
      {audit&&<p>{t('Last check','आखिरी जाँच','Last check')} · {new Date(audit.at).toLocaleString('en-IN')}</p>}
      <footer>
        {!data.allowed?<Link to={link(b.website?'seo':'businesses')}>{t('Open','खोलें','Kholein')} <ArrowUpRight size={15}/></Link>:<>
          {owner&&check&&!review&&<button disabled={busy} onClick={()=>confirmAction(t('Approve tracking this fix? Make the change on your own site, then run another check.','सुधार की निगरानी मंज़ूर करें? अपनी साइट पर बदलाव करके जाँच दोहराएँ।','Is fix ko track karein? Apni website par badlav karke dobara check karein.'),
            {action:'track',baseline:audit.id,key:check.key,revision,approved:true})}>{t('Approve & track','मंज़ूर करके ट्रैक करें','Approve aur track karein')}</button>}
          <button disabled={busy} onClick={()=>confirmAction(t('Check the public website now?','अभी सार्वजनिक वेबसाइट जाँचें?','Public website abhi check karein?')+' '+b.website,{},'/tools/website/'+b._id)}>{busy?t('Working…','काम जारी है…','Kaam ho raha hai…'):audit?t('Recheck','फिर जाँचें','Dobara check karein'):t('Check website','वेबसाइट जाँचें','Website check karein')}</button>
          {owner&&review&&<button disabled={busy} onClick={()=>confirmAction(t('Stop tracking this check?','जाँच की निगरानी बंद करें?','Tracking band karein?'),{action:'close',approved:true,revision})}>{t('Close review','समीक्षा बंद करें','Review band karein')}</button>}
          <Link to={businessLink('tools',b._id,'website_audit')}>{t('Audit history','पुरानी जाँच','Purane checks')} <ArrowUpRight size={15}/></Link>
        </>}
      </footer>
    </div>
  </section>
}
