import {tuneShop} from '../studio/shopEntry.mjs'
import {Sparkles,ImagePlus,Plus,Trash2,Undo2} from 'lucide-react'
import {useState} from 'react'
import {designLabels,fields} from '../simple/presentation.mjs'
import {photo,validShop} from './storeThemes.mjs'
import StoreFront from './StoreFront'

function Picture({src,change,reset,t,makePhoto,caption}){
 const [error,fail]=useState(false)
 async function upload(e){
  const file=e.target.files?.[0]
  e.target.value=''
  if(!file)return
  try{
   const url=await makePhoto(file)
   change(url)
   fail(false)
  }catch{fail(true)}
 }
 return <div className="sg-upload">
  <label><img src={photo(src)} alt=""/><ImagePlus size={17}/>{caption}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload}/></label>
  {src.startsWith('blob:')&&<button type="button" onClick={reset}><Undo2 size={16}/>{t(['Reset','हटाएँ','Reset'])}</button>}
  {error&&<span role="alert">{t(['Choose a JPG, PNG or WebP under 5 MB.','5 MB से छोटी JPG, PNG या WebP चुनें।','5 MB se chhoti JPG, PNG ya WebP chunein.'])}</span>}
 </div>
}

export default function ShopEditor({model,t,language,makePhoto,done}){
 const [draft,set]=useState(model)
 const d=designLabels(language)
 const update=change=>set(old=>({...old,...change}))
 const editItem=(i,change)=>set(old=>({...old,items:old.items.map((it,n)=>i===n?{...it,...change}:it)}))
 const [command,write]=useState('')
 const [feedback,say]=useState('')
 const [undo,remember]=useState(null)
 function run(text){
  const patch=tuneShop(draft,text,language)
  if(!patch)return say(t(['Try “dark grid” or use an exact item name and price.','“डार्क ग्रिड” या सामान का सही नाम और कीमत लिखें।','Dark grid ya exact naam aur price try karein.']))
  remember({before:draft,after:{...draft,...patch}})
  set({...draft,...patch});write('')
  say(t(['Preview updated. Check the changes below.','प्रीव्यू बदल गया। नीचे जाँचें।','Preview update hua. Neeche check karein.']))
 }
 const ok=validShop(draft)
 return <form className="sg-editor" autoComplete="off" onSubmit={e=>{e.preventDefault();if(ok)done(draft)}}>
  <div className="sg-mini"><StoreFront model={draft} t={t}/></div>
  <div className="sg-fields">
   <details className="sg-assist">
    <summary><Sparkles size={16}/>Growbhaya Agent</summary>
    <p>{t(['Edit this preview for free. Try an item and its price.','यह प्रीव्यू मुफ्त बदलें। सामान और कीमत लिखें।','Preview free mein edit karein. Naam aur price likhein.'])}</p>
    <input maxLength={180} placeholder={draft.items[0]?.title+' = 450'} aria-label="Store Agent" value={command}
     onChange={e=>{write(e.target.value);say('')}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();run(command)}}}/>
    <div>
     {['Dark grid','Green list',t(['New headline','नया शीर्षक','Nayi headline'])].map(v=><button type="button" key={v} onClick={()=>run(v)}>{v}</button>)}
     {command.trim()&&<button type="button" onClick={()=>run(command)}>{t(['Apply','बदलें','Badlein'])}</button>}
    </div>
    {feedback&&<small role="status">{feedback}</small>}
    {undo&&JSON.stringify(draft)===JSON.stringify(undo.after)&&<button type="button" onClick={()=>{set(undo.before);remember(null);say('')}}><Undo2 size={16}/>Undo</button>}
   </details>
   <label>{t(['Store name','दुकान का नाम','Dukaan ka naam'])}
    <input maxLength={60} value={draft.name} onChange={e=>update({name:e.target.value})}/></label>
   <label>{t(['Headline','शीर्षक','Headline'])}
    <input maxLength={60} value={draft.headline} onChange={e=>update({headline:e.target.value})}/></label>
   <Picture {...{t,makePhoto}} caption={t(['Change cover photo','कवर फ़ोटो बदलें','Cover photo badlein'])}
     src={draft.cover} change={cover=>update({cover})} reset={()=>update({cover:model.original})}/>
   <label>{d.invitation}<input maxLength={40} value={draft.action} onChange={e=>update({action:e.target.value})}/></label>
   <div className="sg-pair">
    {['tone','grid'].map(key=><label key={key}>{d[key]}
     <select value={draft[key]} onChange={e=>update({[key]:e.target.value})}>
      {(key==='tone'?['white',...fields.tone]:fields.grid).map(id=><option key={id} value={id}>{d[id]||t(['White','सफ़ेद','White'])}</option>)}
     </select>
    </label>)}
   </div>
   <strong>{t(['Products','प्रोडक्ट','Products'])}</strong>
   {draft.items.map(({title,image,price,original},i)=><fieldset key={i}>
     <div className="sg-pair">
      <label>{t(['Product','प्रोडक्ट','Product'])} {i+1}
       <input maxLength={180} value={title} onChange={e=>editItem(i,{title:e.target.value})}/></label>
      <label>{t(['Price','कीमत','Price'])} (₹)
       <input inputMode="numeric" maxLength={7} value={price} placeholder="—" onChange={e=>editItem(i,{price:e.target.value.replace(/\D/g,'')})}/></label>
     </div>
     <div className="sg-photo-row">
      <Picture {...{t,makePhoto}} caption={t(['Product photo','प्रोडक्ट फ़ोटो','Product photo'])} src={image} change={image=>editItem(i,{image})} reset={()=>editItem(i,{image:original})}/>
      {draft.items.length>1&&<button type="button" aria-label={t(['Remove','हटाएँ','Remove'])+' '+(i+1)}
       onClick={()=>update({items:draft.items.filter((_,n)=>i!==n)})}><Trash2 size={17}/></button>}
     </div>
    </fieldset>)}
   {draft.items.length<10&&<button type="button" onClick={()=>{
    const original=model.images[draft.items.length%model.images.length]
    update({items:[...draft.items,{title:'',price:'',image:original,original}]})
   }}><Plus size={16}/>{t(['Add product','प्रोडक्ट जोड़ें','Product jodein'])}</button>}
   {!ok&&<span role="alert">{t(['Fill all names and the headline. Use words for the button. Leave out links and personal details.',
     'नाम और शीर्षक लिखें। बटन में शब्द रखें। निजी जानकारी और लिंक न डालें।','Naam aur headline bharein. Button mein words likhein. Links ya personal details na daalein.'])}</span>}
   <small>{t(['Edits and photos stay in this preview until you close it.','बदलाव और फ़ोटो इस झलक को बंद करने तक रहेंगे।','Photos aur edits is preview ko band karne tak rahenge.'])}</small>
  </div>
  <div className="sg-editor-foot"><button className="sg-primary" type="submit" disabled={!ok}>{t(['Apply changes','बदलाव लागू करें','Badlav lagayein'])}</button></div>
 </form>
}
