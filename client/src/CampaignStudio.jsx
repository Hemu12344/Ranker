import {joinPhone,splitPhone,validPhone} from './phoneNumber.mjs'
import PhoneField from './PhoneField'
import {place as businessPlace} from './growthPlan.mjs'
import GrowthCheck from './GrowthCheck'
import {useEffect,useRef,useState} from 'react'
import {Download,Copy,Plus,Trash2,Send} from 'lucide-react'
import {useNavigate,useOutletContext,useLocation} from 'react-router-dom'
import api from './src/services/api'
import './campaign.css'

const themes={Indigo:['#201856','#afa1ff','#f5f0ff'],Citrus:['#562611','#ffae48','#fff7d6'],Forest:['#083d39','#67e2b9','#f3ffea']}
function starter(b,language='English',product=''){
 const what=product||b.services?.[0]||b.products?.[0]||b.category||b.name
 const place=businessPlace(b)
 const caption=language==='English'?
  'Looking for '+what+' in '+place+'? Contact '+b.name+' for pricing and availability. Message us with your requirements.':
  language==='Hindi'?place+' में '+what+' की तलाश है? कीमत और उपलब्धता के लिए '+b.name+' से संपर्क करें।':
  place+' mein '+what+' chahiye? Price aur availability ke liye '+b.name+' ko apni requirement message karein.'
 return {headline:what.slice(0,64),caption:caption.slice(0,650),contact:b.website?.length<=42?b.website:'',language,source:'WhatsApp',style:'Indigo',enquiries:0,sales:0}
}
function poster(canvas,b,d,photo){
 const c=canvas.getContext('2d'),[bg,accent,ink]=themes[d.style]
 c.fillStyle=bg;c.fillRect(0,0,1080,1080)
 c.save();c.translate(1020,105);c.rotate(-0.4)
 for(let i=0;i<8;i++){
  c.strokeStyle=accent;c.lineWidth=18;c.beginPath();c.ellipse(0,0,100+i*38,170+i*40,0,0,Math.PI*2);c.stroke()
 }
 c.restore()
 function line(text,y,max,size,color=ink){
  c.fillStyle=color;c.font='bold '+size+'px Arial,sans-serif'
  c.fillText(text,76,y,max)
 }
 if(photo){
  const side=Math.min(photo.width,photo.height)
  c.save();c.beginPath();c.arc(860,185,165,0,Math.PI*2);c.clip()
  c.drawImage(photo,(photo.width-side)/2,(photo.height-side)/2,side,side,695,20,330,330);c.restore()
 }
 line(b.name,112,550,48)
 line(b.city,173,500,35,accent)
 const words=d.headline.trim().split(/\s+/)
 let lines=[],s=''
 c.font='bold 112px Arial'
 for(const word of words){
  if(s&&c.measureText(s+' '+word).width>910){lines.push(s);s=''}
  s+=(s?' ':'')+word
 }
 lines.push(s)
 if(lines.length>3)lines=[...lines.slice(0,2),lines.slice(2).join(' ')]
 lines.forEach((v,i)=>line(v,665-(lines.length-1-i)*122,920,112))
 line(d.language==='English'?'Ask about pricing & availability':d.language==='Hindi'?'कीमत और उपलब्धता पूछें':'Price aur availability poochhein',790,925,44)
 c.fillStyle=accent;c.fillRect(0,878,1080,202)
 line(d.contact.trim()||(d.language==='English'?'Message us today':d.language==='Hindi'?'आज ही संदेश भेजें':'Aaj hi message karein'),998,925,52,bg)
}
export default function CampaignStudio({b,mode,onUpdate}){
 const {drafts}=useOutletContext()
 const navigate=useNavigate()
 function prepare(v){
  if(drafts.has(b._id)&&!confirm('Replace your unsaved campaign text with a new draft?'))return
  const draft=starter(b)
  drafts.set(b._id,{d:{...draft,caption:[draft.caption,v.quote,v.hours].filter(Boolean).join('\n').slice(0,650),contact:v.contact||draft.contact},photo:drafts.get(b._id)?.photo})
  navigate('/dashboard/marketing?business='+b._id+'#campaign-edit')
 }
 return <section className="gvstudio">{mode==='growth'?<GrowthCheck b={b} onUpdate={onUpdate} onPrepare={prepare}/>:<Editor key={b._id} b={b} drafts={drafts}/>}</section>
}
const contactMode=value=>!value||/^\+?[\d\s()-]+$/.test(value)?'phone':'other'
function normalizedContact(value,country){
 if(!value||contactMode(value)!=='phone')return value||''
 const parsed=splitPhone(value,country)
 return parsed?joinPhone(parsed.country,parsed.national):value
}
function Editor({b,drafts}){
 const dirty=useRef(drafts.has(b._id))
 const {hash}=useLocation()
 useEffect(()=>{
  const timer=setTimeout(()=>document.getElementById(hash.slice(1))?.scrollIntoView({block:'center'}),80)
  return()=>clearTimeout(timer)
 },[hash])
 const [d,set]=useState(()=>drafts.get(b._id)?.d||starter(b)),[items,list]=useState([]),[busy,lock]=useState(false),[note,notify]=useState(''),[failed,fail]=useState(false)
 const [contactType,setContactType]=useState(()=>contactMode(d.contact))
 const [photo,setPhoto]=useState(()=>drafts.get(b._id)?.photo||null)
 useEffect(()=>{
  if(dirty.current||photo) drafts.set(b._id,{d,photo})
  else drafts.delete(b._id)
 },[d,photo,b._id,drafts])
 const canvas=useRef(null),path='/campaigns/'+b._id
 useEffect(()=>{
  let live=true
  api.get(path).then(r=>{if(live)list(r.data.items)}).catch(()=>{if(live)fail(true)})
  return()=>{live=false}
 },[path])
 useEffect(()=>{poster(canvas.current,b,{...d,contact:contactType==='phone'?normalizedContact(d.contact,b.country):d.contact},photo)},[b,d,photo,contactType])
 const edit=v=>{dirty.current=true;set({...d,...v});notify('')}
 const change=v=>{if(!dirty.current||confirm('Discard unsaved changes?')){dirty.current=false;setPhoto(null);set(v);setContactType(contactMode(v.contact));notify('')}}
 const publicContact=contactType==='phone'?normalizedContact(d.contact,b.country):d.contact
 const text=[d.caption,publicContact].filter(Boolean).join('\n')
 const invalid=d.sales>d.enquiries||!d.caption.trim()||!d.headline.trim()||(contactType==='phone'&&!!publicContact&&!validPhone(publicContact))
 async function save(remove=false){
  if(remove&&!confirm('Delete this saved campaign and its totals?'))return
  lock(true)
  try{
   const {headline,caption,language,style,source,enquiries,sales}=d
   const body={headline,caption,contact:publicContact,language,style,source,enquiries,sales}
   const response=remove?await api.delete(path+'/'+d._id):d._id?await api.patch(path+'/'+d._id,{...body,revision:d.revision}):await api.post(path,body)
   const item=response.data
   list(prev=>remove?prev.filter(x=>x._id!==d._id):[item,...prev.filter(x=>x._id!==item._id)].slice(0,50))
   if(remove)setPhoto(null)
   set(remove?starter(b):item);setContactType(contactMode((remove?starter(b):item).contact));dirty.current=false;notify(remove?'Deleted':'Saved to this workspace')
  }catch(e){notify(e.response?.data?.message||'Could not save. Your draft is still here.')}
  finally{lock(false)}
 }
 return <>
 <h2 id="campaign-edit">Campaign editor</h2>
 <fieldset disabled={busy} className="gvwork">
 <div className="gvbar">
 <select aria-label="Saved campaign" value={d._id||''} onChange={e=>change(items.find(x=>x._id===e.target.value)||starter(b))}>
 <option value="">New campaign</option>{items.map(x=><option key={x._id} value={x._id}>{x.headline} · {x.source} · {new Date(x.updatedAt).toLocaleDateString()}</option>)}</select>
 <button onClick={()=>change(starter(b))}><Plus size={15}/>New</button></div>
 {failed&&<p role="alert">History unavailable. Check the server and reload.</p>}
 <div className="gvcolumns"><div className="gvedit">
 <div className="gvpair">
 <label>Channel<select value={d.source} onChange={e=>edit({source:e.target.value})}>{['WhatsApp','Instagram','Google Business Profile','Offline'].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Draft language<select value={d.language} onChange={e=>{const language=e.target.value;if(confirm('Rewrite the caption in '+language+'?'))edit({language,caption:starter(b,language,d.headline).caption})}}><option>English</option><option>Hinglish</option><option>Hindi</option></select></label></div>
 <label>Poster headline<input maxLength={64} value={d.headline} onChange={e=>edit({headline:e.target.value})}/></label>
 <label>Post caption<textarea rows={4} maxLength={650} value={d.caption} onChange={e=>edit({caption:e.target.value})}/></label>
 <label>Public contact type<select value={contactType} onChange={e=>{setContactType(e.target.value);edit({contact:''})}}><option value="phone">Mobile number</option><option value="other">Website or other contact</option></select></label>
 {contactType==='phone'?<PhoneField label="Business mobile number (optional)" defaultCountry={b.country} value={publicContact} onChange={contact=>edit({contact})}/>:<label>Website or other contact<input maxLength={42} placeholder="Add your business website or contact" value={d.contact} onChange={e=>edit({contact:e.target.value})}/></label>}
 <div className="gvrow"><button onClick={async()=>{try{await navigator.clipboard.writeText(text);notify('Caption copied')}catch{notify('Select the caption and copy manually.')}}}><Copy size={15}/>Copy caption</button>
 <a id="share-campaign" target="_blank" rel="noreferrer" href={'https://wa.me/?text='+encodeURIComponent(text)}><Send size={15}/>Share text</a></div></div>
 <div className="gvpreview"><label id="creative-photo">Poster photo · local preview and PNG only
 <input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{
 const file=e.target.files[0]
 e.target.value=''
 if(!file)return
 if(file.size>5000000||!['image/png','image/jpeg','image/webp'].includes(file.type))return notify('Use a JPG, PNG or WebP up to 5 MB.')
 try{setPhoto(await createImageBitmap(file))}catch{notify('Unable to read this photo.')}}
 }/></label>
 {photo&&<button onClick={()=>setPhoto(null)}>Remove photo</button>}
 <canvas ref={canvas} width="1080" height="1080" aria-label="Poster preview"/>
 <div className="gvrow">{Object.entries(themes).map(([key,v])=><button title={key} aria-label={key} aria-pressed={key===d.style} key={key} style={{background:v[1]}} onClick={()=>edit({style:key})}/>)}<button disabled={!d.headline.trim()} onClick={()=>{const a=document.createElement('a');a.download='campaign.png';a.href=canvas.current.toDataURL();a.click()}}><Download size={15}/>PNG</button></div></div></div>
 <div id="campaign-results" className="gvresults"><div><strong>Campaign results</strong><p>Enter actual totals after sharing. These are manual counts.</p></div>
 {['enquiries','sales'].map(k=><label key={k}>{k==='sales'?'Converted':'Enquiries'}<input type="number" min="0" max="10000000" value={d[k]} onChange={e=>edit({[k]:Math.min(10000000,Math.max(0,Math.floor(+e.target.value)))})}/></label>)}
 <div><small>Conversion</small><strong>{d.enquiries&&!invalid?(100*d.sales/d.enquiries).toFixed(1)+'%':'—'}</strong></div></div>
 <div className="gvbar"><span role="status">{d.sales>d.enquiries?'Converted cannot exceed enquiries.':note||'Save to keep your text after refresh. Photos stay in this session.'}</span>
 <div className="gvrow">{d._id&&<button onClick={()=>save(true)} aria-label="Delete campaign"><Trash2 size={16}/></button>}<button className="gvsave" disabled={invalid||busy} onClick={()=>save()}>{busy?'Saving…':'Save campaign'}</button></div></div>
 </fieldset></>
}
