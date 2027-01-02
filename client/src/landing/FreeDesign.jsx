import {useState} from 'react'
import {ArrowRight,PanelsTopLeft,Store} from 'lucide-react'
import {localChoices,dress} from '../simple/presentation.mjs'
import {visualVars} from '../simple/businessStudio.mjs'
import Mini from '../simple/DesignCard'
import ArtCover from '../simple/ArtCover'
import '../simple/designPicker.css'
import {validWork,workFamily,workMark} from '../simple/firstWebsite.mjs'
import {products} from '../simple/merchantAnswers.mjs'
import {enquiryGuide} from '../simple/enquiryGuide.mjs'
import {unsafe} from './toolsCopy.mjs'

// Keep the comparison mounted while previewing, so manual choices survive going back.
function DesignPicker({name,channel,work,language,onPick}){
 const [choices,set]=useState(()=>localChoices(work,channel))
 return <div className="ap-panel"><div className="ap-options">
   {choices.map((style,index)=><Mini key={style.design} items={products(work)} {...{style,index,work,name,language,onPick}} website={channel==='website'}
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
     <ArtCover name={value||work} description={profile.about} style={choice} direction={choice.direction}>
       <button type="button" aria-expanded={ask} onClick={()=>open(!ask)}>{guide.action}<ArrowRight size={16}/></button>
     </ArtCover>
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
