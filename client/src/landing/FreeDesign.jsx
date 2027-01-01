import {useState} from 'react'
import {ArrowRight,ChevronDown,PanelsTopLeft,Store} from 'lucide-react'
import {designLabels,fields,localChoices,validInvitation} from '../simple/presentation.mjs'
import {visualVars} from '../simple/businessStudio.mjs'
import {labels} from '../simple/copy.mjs'
import {trades} from '../simple/tradeDirections.mjs'
import WorkArt from '../simple/WorkArt'
import TradeArt from '../simple/TradeArt'
import BusinessArt from '../simple/BusinessArt'
import Ceramics from '../simple/Ceramics'
import {ShopArt as BasicArt} from '../simple/StudioCover'
import '../simple/designPicker.css'
import {validWork,workFamily,workMark} from '../simple/firstWebsite.mjs'
import {products} from '../simple/merchantAnswers.mjs'
import {dress} from '../simple/presentation.mjs'
import {enquiryGuide} from '../simple/enquiryGuide.mjs'
import {unsafe} from './toolsCopy.mjs'

function ShopArt({kind,mark,style}){
 if(kind==='other')return <WorkArt mark={mark} style={style}/>
 if(trades[kind])return <TradeArt kind={kind}/>
 if(['beauty','fitness','learn','care','service'].includes(kind))return <BusinessArt kind={kind}/>
 if(kind==='craft')return <Ceramics style={style}/>
 return <BasicArt kind={kind}/>
}

function Mini({style,index,work,name,language,photo,onPick,customize,disabled,website}){
 const d=designLabels(language)
 const t=labels(language)
 const controls=[...(index===null?['design']:[]),'intent','tone','grid',...(website?['frame']:[])]
 const invalid=style.invitation!==undefined&&!validInvitation(style.invitation)
 const parts=products(work).slice(0,3)
 function update(field,value){
  const next={...style,[field]:value}
  if(field==='intent'||(field==='invitation'&&!value))delete next.invitation
  customize(next)
 }
 return <div className="ap-option" style={visualVars(style)}>
   <button disabled={disabled||invalid} type="button" className="ap-use" onClick={()=>onPick(style.invitation?{...style,invitation:style.invitation.trim()}:style)}>
     <span className="ap-sample" data-design={style.design} data-shape={style.frame}>
       <span className="ap-main">
         <strong dir="auto">{name||work}</strong>
         <span>{style.invitation||d[style.intent]} <ArrowRight size={13}/></span>
       </span>
       <span className="ap-glyph" aria-hidden="true">{photo?<img src={photo} alt=""/>:<ShopArt kind={workFamily(work)} mark={workMark(work)} detailed style={style.design}/>}</span>
     </span>
     <span className="ap-base">
       <b>{index===null?d.current:index+1} · {t[style.design]||style.design}</b>
       <span>{d[style.grid]}</span>
       <span className="ap-bars" aria-hidden="true" data-style={style.grid}>{parts.map(part=><i key={part}>{part}</i>)}</span>
       <strong>{d.choose}<ArrowRight size={16}/></strong>
     </span>
   </button>
   <details><summary>{d.controls}<ChevronDown size={16}/></summary>
     {controls.map(field=><label key={field}>{d[field]}
       <select disabled={disabled} value={style[field]} onChange={e=>update(field,e.target.value)}>
         {fields[field].map(id=><option key={id} value={id}>{d[id]||t[id]||id}</option>)}
       </select>
     </label>)}
     <label>{d.invitation}
       <input value={style.invitation||''} disabled={disabled} maxLength={40} placeholder={d[style.intent]} aria-invalid={invalid}
         onChange={e=>update('invitation',e.target.value)}/>
     </label>
     {invalid&&<p role="alert">{d.invalid}</p>}
   </details>
 </div>
}

// Keep the comparison mounted while previewing, so manual choices survive going back.
function DesignPicker({name,channel,work,language,onPick}){
 const [choices,set]=useState(()=>localChoices(work,channel))
 return <div className="ap-panel"><div className="ap-options">
   {choices.map((style,index)=><Mini key={style.design} {...{style,index,work,name,language,onPick}} website={channel==='website'}
     customize={next=>set(previous=>previous.map((old,i)=>i===index?next:old))}/>)}
 </div></div>
}

// This lives only inside the guest dialog. No URL, storage, session or AI calls.
export default function FreeDesign({t,value,language,openShop}){
 const [text,type]=useState('')
 const channel='website'
 const [choice,apply]=useState(null)
 const [ask,open]=useState(false)
 const work=text.trim()||value
 const valid=validWork(work)
 const catalogue=products(work)
 const profile=dress({name:value,about:value===work?'':work,catalogue,industry:workFamily(work),
   studioMark:workMark(work),studioLanguage:language},choice)
 const guide=choice&&enquiryGuide(profile)
 const change=next=>{apply(next);open(false)}
 return <section className="gb-free-design">
  <label>{t(['What do you offer?','आप क्या काम करते हैं?','Aap kya kaam karte hain?'])}
   <input maxLength={180} autoComplete="off" value={text} placeholder={t(['e.g. Repair and restore musical instruments',
    'जैसे सितार और तबले की मरम्मत','Jaise sitar aur tabla repair'])}
    onChange={e=>{type(e.target.value);change(null)}}/>
  </label>
  <div className="gb-select-work">
   {[[PanelsTopLeft,'website',['Website','वेबसाइट','Website']],[Store,'store',['Store','दुकान','Dukaan']]].map(([Icon,id,label])=>
    <button key={id} type="button" aria-pressed={channel===id} disabled={id==='store'&&!valid} onClick={()=>id==='store'?openShop({work:text.trim()}):change(null)}>
      <Icon size={18}/>{t(label)}</button>)}
  </div>
  {!valid?<p role="alert">{t(unsafe)}</p>:<>
   <div hidden={!!choice}>
    <DesignPicker key={channel+work} name={value} {...{work,channel,language}} onPick={change}/>
   </div>
   {choice&&<>
    <article className="gb-sample-page" data-channel={channel} data-design={choice.design} data-shape={choice.frame} style={visualVars(choice)}>
     <div className="gb-design-stage">
      <div><h3 dir="auto">{value}</h3>
       {profile.about&&<p dir="auto">{profile.about}</p>}
       <div className="ds-cta">
        <button type="button" aria-expanded={ask} onClick={()=>open(!ask)}>{guide.action}<ArrowRight size={16}/></button>
       </div>
      </div>
      <div className="gb-sample-art"><ShopArt kind={profile.industry} mark={profile.studioMark} style={choice.design}/></div>
     </div>
     <ul className="mk-list" data-style={choice.grid} aria-label={guide.title}>
      {catalogue.map((item,index)=><li key={item}><span>{index+1}</span><b dir="auto">{item}</b></li>)}
     </ul>
    </article>
    {ask&&<div className="gb-questions" role="status"><b>{guide.example}</b>{guide.questions.map(q=><p key={q}>{q}</p>)}</div>}
    <button type="button" className="gb-more-designs" onClick={()=>change(null)}>{t(['Compare designs','डिज़ाइन फिर देखें','Designs phir dekhein'])}</button>
   </>}
  </>}
 </section>
}
