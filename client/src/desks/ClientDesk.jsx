import {Link} from 'react-router-dom'
import {Layers,ArrowUpRight,Download} from 'lucide-react'
import {businessLink} from '../experienceTools.mjs'
import {Pending} from './GrowthDesk'
import {useDesk,languageCopy} from './useDesk'
import './desk.css'

function download(report){
  const doc=document.implementation.createHTMLDocument('Growbhaya · Weekly review')
  doc.documentElement.lang='en'
  const add=(tag,content,parent=doc.body)=>{
    const node=doc.createElement(tag)
    node.textContent=content
    parent.append(node)
    return node
  }
  const meta=add('meta','',doc.head)
  meta.setAttribute('charset','utf-8')
  const viewport=add('meta','',doc.head)
  viewport.name='viewport'
  viewport.content='width=device-width,initial-scale=1'
  const policy=add('meta','',doc.head)
  policy.httpEquiv='Content-Security-Policy'
  policy.content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
  add('style','body{max-width:680px;margin:8% auto;padding:24px;font:16px/1.55 system-ui;color:#18224a;overflow-wrap:anywhere}h1{font-size:2rem;line-height:1.1}small{color:#5842ab;font-weight:bold}p{color:#495771}dl{margin:32px 0}div{display:flex;justify-content:space-between;border-top:1px solid #dadceb;padding:12px 0}dd{font-weight:bold}',doc.head)
  add('small','Growbhaya  /  Weekly business review')
  add('h1',report.name)
  add('p',report.category+' · '+report.city)
  add('h2',report.from+' – '+report.through+' UTC')
  const metrics=add('dl','')
  for(const [name,value] of [['Website leads',report.leads.current],['Previous 7 days',report.leads.previous],
    ['New leads now marked won',report.leads.won],['Competitors tracked',report.trackedCompetitors],['Open recommendations',report.openActions]]){
    const group=add('div','',metrics)
    add('dt',name,group)
    add('dd',String(value),group)
  }
  add('p','Leads include CRM records marked Website, grouped by creation date. Won status, competitor count and recommendations reflect the time of export.')
  const url=URL.createObjectURL(new Blob(['<!doctype html>',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}))
  const link=document.createElement('a')
  link.href=url
  link.download='growbhaya-review-'+report.through+'.html'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export default function ClientDesk({b,lang,owner,portfolio}){
  const t=languageCopy(lang)
  return <section className="gd-desk gd-team">
    <header><div><small><Layers size={16}/>{t('Client portfolio','क्लाइंट पोर्टफ़ोलियो','Client portfolio')}</small>
      <h2>{t('Weekly review','साप्ताहिक समीक्षा','Hafte ka review')}</h2></div>
      <Link to="/dashboard/team">{t('Team','टीम','Team')} <ArrowUpRight size={15}/></Link>
    </header>
    {portfolio?<Reports {...{b,t,owner}}/>:<div className="gd-work">
      <h3>{b.name} · {b.city}</h3>
      <p>{t('Start with one client. Combined views and signed-off reports require Max or Enterprise.','एक क्लाइंट से शुरू करें। संयुक्त व्यू और मंज़ूर रिपोर्ट के लिए Max या Enterprise चाहिए।','Ek client se shuru karein. Combined view aur approved reports Max ya Enterprise par hain.')}</p>
      <footer><Link to={businessLink('geo',b._id)}>{t('Check visibility','उपस्थिति देखें','Visibility dekhein')}</Link>
      <Link to={businessLink('competitors',b._id)}>{t('Competitors','प्रतिस्पर्धी','Competitors')}</Link></footer>
    </div>}
  </section>
}
function Reports({b,t,owner}){
  const path='/tools/client-reports'
  const {data,busy,send,error,reload}=useDesk(path)
  if(!data||error)return <Pending {...{error,reload,t}}/>
  const selected=data.items.find(row=>row.id===b._id)
  const report=selected?.snapshot
  async function decide(action,label){
    if(!window.confirm(label+' · '+report.name+' · '+report.city+' · '+report.through+'?'))return
    const outcome=await send({action,revision:selected.revision,digest:selected.digest,approved:true},path+'/'+selected.id)
    if(outcome?.report)download(outcome.report)
  }
  const approve=t('Approve report','रिपोर्ट मंज़ूर करें','Report approve karein')
  const withdraw=t('Withdraw approval','मंज़ूरी वापस लें','Approval hatayein')
  const save=t('Download report','रिपोर्ट डाउनलोड करें','Report download karein')
  return <>
    <p>{t('Website leads over 7 complete UTC days compared with the previous 7.','पिछले 7 पूरे UTC दिन की वेबसाइट लीड की तुलना उससे पहले के 7 दिनों से।','Pichhle 7 poore UTC din ki website leads ka usse pehle ke 7 din se comparison.')}</p>
    {data.limited&&<p role="status">{t('Showing first 100 businesses.','पहले 100 व्यवसाय।','Pehle 100 businesses.')}</p>}
    <div className="gd-clients">{data.items.map(({id,snapshot:s})=>
      <Link key={id} aria-current={id===b._id?'true':undefined} to={businessLink('overview',id)}>
        <span><strong>{s.name}</strong><small>{s.city} · {s.category}</small></span>
        <b>{s.leads.current}<small>{t('Previous','पिछले','Pehle')} · {s.leads.previous}</small></b>
        <ArrowUpRight size={17}/>
      </Link>)}</div>
    {report&&<div className="gd-work">
      <small>{selected.ready?t('Approved','मंज़ूर','Approved'):t('Private preview','निजी पूर्वावलोकन','Private preview')}</small>
      <h3>{report.name} · {report.city}</h3>
      <p>{report.from} – {report.through} UTC</p>
      <p>{t('Website leads','वेबसाइट लीड','Website leads')} · {report.leads.current} / {report.leads.previous} {t('previously','पहले','pehle')} · {report.leads.won} {t('won','सफल','won')}</p>
      <p>{report.trackedCompetitors} {t('competitors tracked','प्रतिस्पर्धी','competitors')} · {report.openActions} {t('open recommendations','बाकी सुझाव','pending suggestions')}</p>
      <p>{t('Export includes only this business. Withdrawal blocks future downloads.','सिर्फ़ इस व्यवसाय का डेटा जाएगा। मंज़ूरी वापस लेने से आगे के डाउनलोड रुकेंगे।','Sirf is business ka data jayega. Approval hatane se aage ke downloads rukenge.')}</p>
      <footer>
        {selected.ready&&<button disabled={busy} onClick={()=>decide('export',save)}><Download size={15}/>{save}</button>}
        {owner&&<button disabled={busy} onClick={()=>selected.ready?decide('withdraw',withdraw):decide('approve',approve)}>{selected.ready?withdraw:approve}</button>}
        <Link to={businessLink('competitors',b._id)}>{t('Competitors','प्रतिस्पर्धी','Competitors')}</Link>
        <Link to={businessLink('tools',b._id,'portfolio')}>{t('AI benchmarks','AI तुलना','AI comparison')}</Link>
      </footer>
    </div>}
  </>
}
