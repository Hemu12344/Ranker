import {useState} from 'react'
import {ArrowRight,PanelsTopLeft,Store} from 'lucide-react'
import DesignPicker from '../simple/DesignPicker'
import {validWork,workFamily,workMark} from '../simple/firstWebsite.mjs'
import {products} from '../simple/merchantAnswers.mjs'
import {dress} from '../simple/presentation.mjs'
import {enquiryGuide} from '../simple/enquiryGuide.mjs'
import StudioCover from '../simple/StudioCover'
import {Catalogue} from '../simple/Market'
import {marketText} from '../simple/marketText.mjs'
import {unsafe} from './toolsCopy.mjs'

// This lives only inside the guest dialog. No URL, storage, session or AI calls.
export default function FreeDesign({t,value,language}){
 const [text,type]=useState('')
 const [channel,setChannel]=useState('website')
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
    <button key={id} type="button" aria-pressed={channel===id} onClick={()=>{setChannel(id);change(null)}}>
      <Icon size={18}/>{t(label)}</button>)}
  </div>
  {!valid?<p role="alert">{t(unsafe)}</p>:choice?<>
   {channel==='store'?<div className="mk">
     <Catalogue t={marketText(language)} listing={{name:value,language,city:'',presentation:choice,
       items:catalogue.map(name=>({name,price:null}))}}/>
   </div>:<>
    <StudioCover p={profile} actions={<button type="button" aria-expanded={ask} onClick={()=>open(!ask)}>{guide.action}<ArrowRight size={16}/></button>}/>
    {ask&&<div className="gb-questions" role="status"><b>{guide.example}</b>{guide.questions.map(q=><p key={q}>{q}</p>)}</div>}
   </>}
   <button type="button" className="gb-more-designs" onClick={()=>change(null)}>{t(['Compare designs','डिज़ाइन फिर देखें','Designs phir dekhein'])}</button>
  </>:<DesignPicker key={channel+work} initial name={value} {...{work,channel,language}} onPick={change}/>}
 </section>
}
