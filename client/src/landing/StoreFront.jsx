import {ArrowRight,Heart,Menu,Search,X} from 'lucide-react'
import {useState} from 'react'
import {visualVars} from '../simple/businessStudio.mjs'
import {photo} from './storeThemes.mjs'

// The chooser and customer view use exactly the same layout, copy and media.
export default function StoreFront({model,t,preview=false,ask}){
 const {theme,tone,grid,items,name,headline,action,cover}=model
 const [search,find]=useState(null)
 const [saved,save]=useState([])
 const [favourites,filter]=useState(false)
 const [menu,toggle]=useState(false)
 const Tag=preview?'button':'span'
 const click=(fn,label)=>preview?{type:'button',onClick:fn,'aria-label':label}:{}
 const visible=items.map((item,index)=>({...item,index})).filter(({title,index})=>
   (!favourites||saved.includes(index))&&(!search||title.toLowerCase().includes(search.trim().toLowerCase())))
 const heading=t(['Featured products','खास प्रोडक्ट','Featured products'])
 const all=t(['All products','सभी प्रोडक्ट','Saare products'])
 const wishlist=t(['Saved items','पसंदीदा प्रोडक्ट','Saved items'])
 const browse=()=>{toggle(false);filter(false);find('')}
 const listOnly=preview&&(search!==null||favourites)
 const reset=()=>{filter(false);find(null);toggle(false)}
 const like=i=>save(previous=>previous.includes(i)?previous.filter(n=>n!==i):[...previous,i])
 return <div className="sg-front" data-look={theme} data-live={preview} data-tone={tone} style={visualVars({tone})}>
  <div className="sg-bar">
   <Tag {...click(()=>toggle(!menu),t(['Menu','मेन्यू','Menu']))}>{menu?<X/>:<Menu/>}</Tag>
   <strong dir="auto">{name}</strong>
   <Tag {...click(browse,t(['Search products','प्रोडक्ट खोजें','Products dhoondhein']))}><Search/></Tag>
   <Tag {...click(()=>{toggle(false);filter(!favourites);find(null)},wishlist)}><Heart fill={favourites?'currentColor':'none'}/>{saved.length>0&&<sup>{saved.length}</sup>}</Tag>
  </div>
  {menu&&<div className="sg-nav">
    <button type="button" onClick={reset}>{t(['Home','होम','Home'])}</button>
    <button type="button" onClick={browse}>{all}</button>
    <button type="button" onClick={()=>{toggle(false);find(null);filter(true)}}>{wishlist} ({saved.length})</button>
  </div>}
  {!listOnly&&<div className="sg-hero">
   <img alt="" src={photo(cover)} draggable="false"/>
   <div className="sg-tagline">
    <strong dir="auto">{headline}</strong>
    <Tag className="sg-buy" {...click(()=>ask(null),action)}><span>{action}</span><ArrowRight/></Tag>
   </div>
  </div>}
  <div className="sg-line">
    <b>{favourites?wishlist:search!==null?all:heading}</b>
    <Tag {...click(listOnly?reset:browse)}>{listOnly?t(['Back','वापस','Back']):t(['View all','सभी देखें','Sab dekhein'])}</Tag>
  </div>
  {search!==null&&<input className="sg-search" type="search" autoComplete="off" maxLength={90} aria-label={t(['Search','खोजें','Search'])}
     placeholder={t(['Search products','प्रोडक्ट खोजें','Products dhoondhein'])} value={search} onChange={e=>find(e.target.value)}/>}
  <div className="sg-items" data-grid={grid}>
   {visible.slice(0,preview?visible.length:2).map(({title,image,price,index})=>
    <div className="sg-item" key={index}>
     <Tag className="sg-product" {...click(()=>ask(index),title)}>
      <img alt="" src={photo(image)} draggable="false"/>
      <span><b dir="auto">{title}</b>{price!==''&&<small>₹{Number(price).toLocaleString('en-IN')}</small>}</span>
     </Tag>
     {preview&&<button type="button" aria-label={wishlist+' · '+title} aria-pressed={saved.includes(index)}
       className="sg-like" onClick={()=>like(index)}><Heart size={17} fill={saved.includes(index)?'currentColor':'none'}/></button>}
    </div>)}
  </div>
  {!visible.length&&<div className="sg-empty">{favourites?t(['Tap a heart to save a product.','दिल दबाकर प्रोडक्ट सहेजें।','Heart dabakar product save karein.']):t(['No products found','कुछ नहीं मिला','Kuch nahi mila'])}</div>}
 </div>
}
