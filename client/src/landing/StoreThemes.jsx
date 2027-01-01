import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Check,ChevronDown,ChevronLeft,ChevronRight,SlidersHorizontal,X} from 'lucide-react'
import {enquiryGuide} from '../simple/enquiryGuide.mjs'
import {localChoices} from '../simple/presentation.mjs'
import {photo,collectionFor,collections,merchandise,themes} from './storeThemes.mjs'
import ShopEditor from './ShopEditor'
import StoreFront from './StoreFront'
import './storeThemes.css'

function Gallery({models,index,select,use,t}){
 const track=useRef(null)
 const cards=useRef([])
 function align(n,instant=false){
  const el=track.current
  if(!el||el.scrollWidth<=el.clientWidth)return
  const card=cards.current[n]
  const left=card.offsetLeft+(card.offsetWidth-el.clientWidth)/2
  el.scrollTo({left,behavior:instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 useLayoutEffect(()=>{
  // Return to the chosen theme after editing or rotating the phone.
  const el=track.current
  const restore=()=>align(Number(el.dataset.index),true)
  restore()
  let width=el.clientWidth
  const observer=new ResizeObserver(()=>{
   if(el.clientWidth!==width){width=el.clientWidth;restore()}
  })
  observer.observe(el)
  return ()=>observer.disconnect()
 },[])
 function move(n){
  select(n)
  align(n)
 }
 function swiped(e){
  const el=e.currentTarget
  if(el.scrollWidth<=el.clientWidth)return
  const center=el.scrollLeft+el.clientWidth/2
  const distance=card=>Math.abs(card.offsetLeft+card.offsetWidth/2-center)
  const nearest=cards.current.reduce((best,card,i)=>distance(card)<distance(cards.current[best])?i:best,0)
  select(nearest)
 }
 return <>
  <div className="sg-rail" ref={track} onScroll={swiped} data-index={index} role="group"
    aria-label={t(['Store themes','दुकान की थीम','Store themes'])}
    onKeyDown={e=>{
     if(!['ArrowLeft','ArrowRight'].includes(e.key))return
     e.preventDefault()
     const n=(index+(e.key==='ArrowLeft'?-1:1)+models.length)%models.length
     cards.current[n].focus({preventScroll:true})
     move(n)
    }}>
   {models.map((m,i)=><button type="button" key={m.theme} className="sg-card" ref={node=>{cards.current[i]=node}}
     aria-pressed={i===index} aria-label={m.theme+' · '+(i+1)+' / '+models.length}
     onClick={()=>i===index?use():move(i)}>
    <span className="sg-mock" aria-hidden="true"><StoreFront model={m} t={t}/></span>
    <span className="sg-card-name">{i===index&&<Check size={15}/>}{m.theme}</span>
   </button>)}
  </div>
  <div className="sg-picker">
   <button type="button" aria-label={t(['Previous theme','पिछली थीम','Pichhli theme'])} onClick={()=>move((index+models.length-1)%models.length)}><ChevronLeft size={20}/></button>
   <div aria-live="polite"><strong>{models[index].theme}</strong>
    <div className="sg-dots">{models.map(({theme},i)=><button type="button" key={theme} aria-label={theme} aria-pressed={index===i} onClick={()=>move(i)}><i/></button>)}</div>
   </div>
   <button type="button" aria-label={t(['Next theme','अगली थीम','Agli theme'])} onClick={()=>move((index+1)%models.length)}><ChevronRight size={20}/></button>
  </div>
 </>
}

export default function StoreThemes({name,work,t,language,back,close,onContinue}){
 const [collection,pick]=useState(()=>collectionFor(work,name))
 const [index,select]=useState(0)
 const [screen,view]=useState('gallery')
 const [drafts,save]=useState({})
 const [question,ask]=useState(undefined)
 const urls=useRef(new Set())
 const title=useRef(null)
 const gallery=screen==='gallery'
 const edit=screen==='edit'
 const intent=localChoices(work||name,'store')[0].intent
 const guide=enquiryGuide({studioLanguage:language,presentation:{intent}})
 const id=collection.id
 const custom=drafts[id]
 const models=themes.map(({name:theme,tone,grid},i)=>{
  const original=collection.covers[i]
  return {
   theme,original,images:collection.images,
   name:custom?.name||name||collection.brand,
   headline:custom?.headline||(work?t(['Our collection','हमारा कलेक्शन','Hamara collection']):
    t([['New arrivals','नया कलेक्शन','New arrivals'],['The edit','खास चयन','The edit'],['Just in','अभी आए','Just in']][i])),
   action:custom?.action||(intent==='browse'?t(['Enquire now','अभी पूछें','Abhi poochein']):guide.action),
   items:custom?.items||merchandise(collection,work,language).map(item=>({...item,original:item.image})),
   cover:custom?.cover||original,
   tone:custom?.styles?.[theme]?.tone||tone,grid:custom?.styles?.[theme]?.grid||grid
  }
 })
 const current=models[index]
 function apply({name,headline,action,items,cover,original,theme,tone,grid}){
  save({...drafts,[id]:{name:name.trim(),headline:headline.trim(),action:action.trim(),items,cover:cover===original?null:cover,
   styles:{...custom?.styles,[theme]:{tone,grid}}}})
  view('preview')
 }
 useLayoutEffect(()=>{
  title.current.focus({preventScroll:true})
  title.current.closest('.sg').scrollTop=0
 },[screen,question])
 useEffect(()=>{
  const active=urls.current
  return ()=>{for(const url of active)URL.revokeObjectURL(url);active.clear()}
 },[])
 async function makePhoto(file){
  if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>5*1024*1024)throw Error('image')
  const image=new Image()
  const url=URL.createObjectURL(file)
  urls.current.add(url)
  image.src=url
  try{
   await image.decode()
   if(image.naturalWidth*image.naturalHeight>24000000)throw Error('dimensions')
   return url
  }catch(e){urls.current.delete(url);URL.revokeObjectURL(url);throw e}
 }
 function previous(){
  if(question!==undefined)ask(undefined)
  else if(gallery)back()
  else view('gallery')
 }
 const enquiry=question!==undefined
 return <section className="sg" data-screen={screen}>
  <div className="sg-toolbar">
   <button type="button" onClick={previous} aria-label={t(['Back','वापस','Back'])}><ChevronLeft size={25}/></button>
   <h2 ref={title} tabIndex={-1} id="sg-title">{gallery?t(['Choose a theme','थीम चुनें','Theme chunein']):
    edit?t(['Edit theme','थीम बदलें','Theme edit karein']):
    enquiry?guide.demo:t(['Store preview','दुकान की झलक','Dukaan ka preview'])}</h2>
   <button type="button" onClick={close} aria-label={t(['Close','बंद करें','Band karein'])}><X size={21}/></button>
  </div>
  {gallery?<div className="sg-samples">
    {onContinue&&<span>2 / 3 ·</span>}<span>{t(['Sample photos','नमूना फ़ोटो','Sample photos'])}</span>
    <label><span>{t(collection.title)}</span><ChevronDown size={15}/>
      <select aria-label={t(['Photo category','फ़ोटो की श्रेणी','Photo category'])} value={id}
        onChange={e=>pick(collections.find(c=>c.id===e.target.value))}>
       {collections.map(c=><option key={c.id} value={c.id}>{t(c.title)}</option>)}
      </select>
    </label>
  </div>:!edit&&<div className="sg-note">{enquiry?guide.example:t(['Sample store · Only in this tab','नमूना दुकान · सिर्फ़ इस टैब में','Sample store · Sirf is tab mein'])}</div>}
  {gallery?<Gallery {...{models,index,select,t}} use={()=>view('preview')}/>:
   edit?<ShopEditor model={current} {...{t,language,makePhoto}} done={apply}/>:
    <div className="sg-viewport">
     <div hidden={enquiry}><StoreFront model={current} t={t} preview ask={ask}/></div>
     {enquiry&&<div className="sg-question">
      {question!==null&&<img src={photo(current.items[question].image)} alt=""/>}
      <b dir="auto">{current.items[question]?.title||current.name}</b>
      {guide.questions.map(q=><span key={q}>{q}</span>)}
     </div>}
    </div>}
  {!edit&&<div className="sg-footer">
   <button type="button" className="sg-primary" onClick={gallery?()=>view('preview'):onContinue&&!enquiry?()=>onContinue({...current,category:t(collection.title)}):previous}>
    {gallery?t(['Use this theme','यह थीम चुनें','Yeh theme chunein']):enquiry?t(['Back to store','दुकान पर वापस','Dukaan par lautein']):onContinue?t(['Review store','दुकान जाँचें','Dukaan check karein']):t(['Compare themes','थीम फिर देखें','Themes phir dekhein'])}
   </button>
   {!enquiry&&<button type="button" className="sg-edit" onClick={()=>view('edit')}><SlidersHorizontal size={17}/>{t(['Customise theme','थीम बदलें','Theme badlein'])}</button>}
  </div>}
 </section>
}
