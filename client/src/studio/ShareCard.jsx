import {useEffect,useRef,useState} from 'react'
import {Download,Image as Picture} from 'lucide-react'
import {palettes} from './planner.mjs'
import {images} from './site.mjs'
import {photo} from '../landing/storeThemes.mjs'
import './share.css'

// Generate a flat poster locally. Exclude private contact details, the raw
// brief and account metadata. Preview the exact same pixels before export.
function paint(canvas,image,{brand,title,lines,colors,illustration},t){
 const ctx=canvas.getContext('2d')
 const [paper,ink,accent]=colors
 ctx.fillStyle=paper
 ctx.fillRect(0,0,1080,1350)
 const fit=(s,y,size,weight=570,color=ink,width=938,x=70)=>{
  ctx.fillStyle=color
  const face=n=>weight+' '+n+'px "DM Sans Variable",system-ui'
  ctx.font=face(size)
  while(ctx.measureText(s).width>width&&size>34)ctx.font=face(--size)
  ctx.fillText(s,x,y,width)
 }
 fit(brand,103,62,740)
 const scale=Math.max(940/image.naturalWidth,590/image.naturalHeight)
 const w=image.naturalWidth*scale,h=image.naturalHeight*scale
 ctx.save()
 ctx.beginPath();ctx.roundRect(70,158,940,590,[32,32,32,32]);ctx.clip()
 ctx.drawImage(image,540-w/2,453-h/2,w,h)
 ctx.restore()
 fit(title,873,78,700,accent)
 const list=lines.map(s=>s.trim()).filter(Boolean).slice(0,4)
 list.forEach((s,i)=>{
  fit(String(i+1).padStart(2,'0'),963+78*i,30,680,accent,65)
  fit(s,963+78*i,43,500,ink,850,154)
 })
 ctx.fillStyle=accent;ctx.fillRect(70,1240,940,2)
 fit('Growbhaya Studio',1302,32,630,ink,470)
 if(illustration)fit(t(['Sample image','नमूना फ़ोटो','Sample photo']),1302,29,500,ink,285,730)
}

export default function ShareCard({site,shop,t}){
 const [open,toggle]=useState(false)
 const [ready,done]=useState(null)
 const [failed,fail]=useState(null)
 const canvas=useRef(null)
 const item=shop||site
 const src=shop?photo(shop.cover):images(site)[0]
 const label=shop?t(['Free catalogue card','मुफ्त कैटलॉग कार्ड','Free catalogue card']):t(['Free business card','मुफ्त बिज़नेस कार्ड','Free business card'])
 useEffect(()=>{
  if(!open)return
  let active=true
  async function draw(){
   const image=new Image()
   image.src=src
   await Promise.all([image.decode(),document.fonts.ready])
   if(!active)return
   const data=shop?{brand:shop.name,title:shop.headline,lines:shop.items.map(row=>row.title+(row.price?'   ₹'+row.price:'')),
    colors:palettes[({Pulse:'Ink',Muse:'Clay'})[shop.theme]||'Moss'],illustration:!shop.cover.startsWith('blob:')}:
    {brand:site.name,title:site.headline,lines:site.items,colors:palettes[site.palette],illustration:!site.cover}
   paint(canvas.current,image,data,t)
   done(item)
  }
  draw().catch(()=>{if(active)fail(item)})
  return ()=>{active=false}
 },[item,open,site,shop,src,t])
 function download(){
  const link=document.createElement('a')
  link.href=canvas.current.toDataURL('image/png')
  link.download=shop?'Catalogue.png':'Business-card.png'
  link.click()
 }
 return <details className="gb-gift" onToggle={e=>toggle(e.currentTarget.open)}>
  <summary><Picture size={17}/>{label}</summary>
  {open&&<>
    <canvas width={1080} height={1350} ref={canvas} aria-label={label}/>
    {failed===item?<small role="alert">{t(['Image unavailable','फ़ोटो नहीं मिली','Photo nahi mili'])}</small>:
     <button type="button" disabled={ready!==item} onClick={download}><Download size={17}/>{t(['Download PNG','PNG डाउनलोड करें','PNG download karein'])}</button>}
    <small>{t(['First four items · No credit required','पहली चार चीज़ें · कोई क्रेडिट नहीं','Pehle 4 items · Koi credit nahi'])}</small>
  </>}
 </details>
}
