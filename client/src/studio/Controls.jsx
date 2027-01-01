import {useState} from 'react'
import {ArrowDown,ArrowUp,Check,ImagePlus,Plus,Trash2,Undo2} from 'lucide-react'
import {directions,palettes,plans} from './planner.mjs'
import {asData,sectionNames,validEmail} from './site.mjs'

export function TextFields({site,edit,t}){
 const [error,warn]=useState(false)
 const fields=[
  ['name',60,t(['Business name','व्यवसाय का नाम','Business ka naam'])],
  ['headline',120,t(['Headline','शीर्षक','Headline'])],
  ['intro',500,t(['Introduction','परिचय','Introduction'])],
  ['action',40,t(['Button','बटन','Button'])],
  ['aboutTitle',100,t(['About heading','परिचय का शीर्षक','About heading'])],
  ['about',700,t(['Our story','हमारी कहानी','Hamari story'])],
  ['contact',90,t(['Contact heading','संपर्क शीर्षक','Contact heading'])],
  ['email',128,t(['Public email (optional)','सार्वजनिक ईमेल (वैकल्पिक)','Public email (optional)'])]
 ]
 async function upload(e){
  const file=e.target.files?.[0]
  e.target.value=''
  if(!file)return
  warn(false)
  try{
   if(!['image/webp','image/jpeg','image/png'].includes(file.type)||file.size>5000000)throw Error()
   const cover=await asData(file)
   const image=new Image()
   image.src=cover
   await image.decode()
   if(image.naturalWidth*image.naturalHeight>24000000)throw Error()
   edit({cover})
  }catch{warn(true)}
 }
 return <>
  <div className="gbsx-cover">
   <label><ImagePlus size={17}/>{t(['Cover photo','कवर फ़ोटो','Cover photo'])}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload}/></label>
   {site.cover&&<button type="button" onClick={()=>edit({cover:''})}><Undo2 size={16}/>{t(['Reset','हटाएँ','Reset'])}</button>}
  </div>
  {error&&<small role="alert">JPG, PNG, WebP · 5 MB</small>}
  {fields.map(([key,max,label])=>{
   const Tag=max>150?'textarea':'input'
   return <label key={key}>{label}<Tag autoComplete="off" maxLength={max} value={site[key]} onChange={e=>edit({[key]:e.target.value},key)}/></label>
  })}
  {site.email&&!validEmail(site.email)&&<small role="alert">{t(['Check your email.','ईमेल जाँचें।','Email check karein.'])}</small>}
  <label>{sectionNames(site.lang).work}
   <textarea value={site.items.join('\n')} rows={5} maxLength={3020} onChange={e=>edit({items:e.target.value.split('\n').slice(0,20)},'items')}/>
   <small>{t(['One item per line','हर लाइन में एक','Ek line mein ek item'])}</small>
  </label>
  {site.services?.map((row,i)=>site.items.includes(row.name)&&<label key={row.name}>{row.name}
   <textarea rows={3} maxLength={400} value={row.description} onChange={e=>edit({services:site.services.map((s,n)=>n===i?{...s,description:e.target.value}:s)},'service'+i)}/>
  </label>)}
  {site.faq.map(({question,answer},i)=><fieldset key={i}>
   <label>{t(['Question','सवाल','Sawaal'])} {i+1}<input value={question} maxLength={140} onChange={e=>edit({faq:site.faq.map((q,n)=>i===n?{...q,question:e.target.value}:q)},'q'+i)}/></label>
   <label>{t(['Answer','जवाब','Jawaab'])}<textarea value={answer} maxLength={400} onChange={e=>edit({faq:site.faq.map((q,n)=>i===n?{...q,answer:e.target.value}:q)},'a'+i)}/></label>
   <button type="button" onClick={()=>edit({faq:site.faq.filter((_,n)=>n!==i),order:site.faq.length===1?site.order.filter(k=>k!=='faq'):site.order})}><Trash2 size={15}/>{t(['Remove','हटाएँ','Hataayein'])}</button>
  </fieldset>)}
  {site.faq.length<5&&<button type="button" className="gbsx-light" onClick={()=>edit({faq:[...site.faq,{question:'',answer:''}],order:site.order.includes('faq')?site.order:[...site.order,'faq']})}><Plus size={16}/>FAQ</button>}
 </>
}

export function Design({site,t,edit}){
 return <>
  <label>{t(['Sample photography','नमूना फ़ोटो','Sample photos'])}
   <select value={site.category} onChange={e=>edit({category:e.target.value,cover:''})}>
    {directions.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
   </select>
  </label>
  <b>{t(['Layout','लेआउट','Layout'])}</b>
  <div className="gbsx-layouts">{plans.map(layout=>
    <button key={layout} data-mode={layout} aria-pressed={site.layout===layout} onClick={()=>edit({layout})}>
     <span><i/><i/></span>{layout}{site.layout===layout&&<Check size={16}/>}
    </button>)}</div>
  <b>{t(['Colours','रंग','Rang'])}</b>
  <div className="gbsx-layouts">{Object.entries(palettes).map(([key,row])=><button key={key} aria-pressed={site.palette===key} onClick={()=>edit({palette:key})}>
   <div>{row.map(c=><i style={{background:c}} key={c}/>)}</div>{key}{site.palette===key&&<Check size={16}/>}
  </button>)}</div>
 </>
}

export function Sections({site,t,edit}){
 const sections=sectionNames(site.lang)
 const {order}=site
 function move(i,n){
  const next=[...order]
  next.splice(n,0,next.splice(i,1)[0])
  edit({order:next})
 }
 return <>
  <small>{t(['Move or hide any section. Hidden content stays in the editor.','भागों का क्रम बदलें। छिपाया हुआ काम वापस जोड़ सकते हैं।','Order badlein ya sections chupayein. Baad mein wapas jod sakte hain.'])}</small>
  {order.map((key,i)=><div className="gbsx-row" key={key}><b>{sections[key]}</b>
   <button aria-label={sections[key]+' ↑'} onClick={()=>move(i,i-1)} disabled={!i}><ArrowUp size={17}/></button>
   <button aria-label={sections[key]+' ↓'} onClick={()=>move(i,i+1)} disabled={i===order.length-1}><ArrowDown size={17}/></button>
   <button aria-label={t(['Hide','छिपाएँ','Chhupayein'])+' '+sections[key]} disabled={order.length===1} onClick={()=>edit({order:order.filter(k=>k!==key)})}><Trash2 size={16}/></button>
  </div>)}
  {Object.keys(sections).filter(k=>!order.includes(k)&&(k!=='faq'||site.faq.length)).map(key=><button className="gbsx-light" key={key} onClick={()=>edit({order:[...order,key]})}><Plus size={16}/>{sections[key]}</button>)}
  {!site.faq.length&&<small>{t(['Add questions in Content to enable an FAQ section.','सवाल जोड़ने के लिए सामग्री खोलें।','FAQ ke liye Content mein sawaal likhein.'])}</small>}
 </>
}
