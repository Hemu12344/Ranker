import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowUpRight,Check,Monitor,Smartphone,Undo2,X} from 'lucide-react'
import {brandTokens,compositions,crops,faces,imagePath,pictures} from './artDirection.mjs'
import {designLabels} from './presentation.mjs'
import ArtCover from './ArtCover'
import './artDesk.css'

import {artLabels} from './artLabels.mjs'
const swatches=['#182a24','#482220','#efe8d9','#273554','#131313','#eec7bb','#5d3b27']
function Options({field,label,options,direction,update,t}){
 return <fieldset><legend>{t(label)}</legend><div className="at-switch">
  {options.map(key=><button key={key} type="button" aria-pressed={direction[field]===key} onClick={()=>update(field,key)}
   style={field==='face'?{fontFamily:key==='sans'?'system-ui':'Georgia,serif',fontStyle:key==='italic'?'italic':'normal'}:{}}>{t(key)}</button>)}
 </div></fieldset>
}

export default function ArtDesk({style,work,name,city,language,photo,items,website,close,onChoose,disabled}){
 const t=artLabels(language)
 const d=designLabels(language)
 const [mobile,device]=useState(()=>window.innerWidth<760)
 const [history,remember]=useState([style.direction])
 const direction=history.at(-1)
 const dialog=useRef(null)
 useEffect(()=>{
  const element=dialog.current
  element.showModal()
  const overflow=document.body.style.overflow
  document.body.style.overflow='hidden'
  return ()=>{element.close();document.body.style.overflow=overflow}
 },[])
 function update(field,value){
  remember(stack=>stack.at(-1)[field]===value?stack:[...stack.slice(-29),{...stack.at(-1),[field]:value}])
 }
 const props={direction,update,t}
 const desktop=!mobile
 const action=style.invitation||d[style.intent]
 return createPortal(<dialog ref={dialog} className="at-dialog" aria-label={t('preview')} onCancel={e=>{e.preventDefault();close()}}>
   <div className="at-shell">
    <div className="at-tools">
     <button type="button" onClick={close} aria-label={t('close')}><X size={20}/></button>
     <b>{t('working')}</b>
     <div className="at-switch">
      <button type="button" aria-label={t('phone')} aria-pressed={mobile} onClick={()=>device(true)}><Smartphone size={18}/></button>
      <button type="button" aria-label={t('wide')} aria-pressed={desktop} onClick={()=>device(false)}><Monitor size={18}/></button>
     </div>
     <button type="button" disabled={history.length===1} aria-label={t('undo')} onClick={()=>remember(history.slice(0,-1))}><Undo2 size={18}/></button>
    </div>
    <div className="at-canvas" data-device={mobile?'phone':'desktop'}>
     <div className="at-sheet" style={brandTokens(direction)}>
       <div className="at-wordmark" dir="auto">{name||work}</div>
       <ArtCover name={name||work} description={website&&name?work:''} {...{direction,city,style,photo}} store={!website} action={action}>
        <span>{action}<ArrowUpRight size={16}/></span>
       </ArtCover>
       {!!items.length&&<section className="at-teaser">
        <strong>{t(website?'services':'items')}</strong>
        <div data-grid={style.grid}>{items.slice(0,4).map((item,i)=><span key={i} dir="auto">{item}</span>)}</div>
       </section>}
     </div>
    </div>
    <div className="at-settings">
     <Options {...props} field="composition" label="layout" options={compositions}/>
     <Options {...props} field="face" label="type" options={faces}/>
     <fieldset><legend>{t('paper')}</legend>
      <div className="at-chips">{swatches.map(color=><button type="button" key={color} style={{backgroundColor:color}} aria-label={color}
       aria-pressed={color===direction.paper} onClick={()=>update('paper',color)}/>)}
       <label><input type="color" aria-label={t('paper')} value={direction.paper} onChange={e=>update('paper',e.target.value)}/>{direction.paper.toUpperCase()}</label>
      </div>
     </fieldset>
     {!photo?<fieldset><legend>{t('photo')}</legend>
       <div className="at-photos">
        {['graphic',...pictures.filter(k=>k!=='graphic')].map(id=><button key={id} type="button" aria-label={id==='graphic'?t('art'):id}
          aria-pressed={direction.image===id} onClick={()=>update('image',id)}>
         {id==='graphic'?t('art'):<img src={imagePath(id)} loading="lazy" alt=""/>}
         {direction.image===id&&<Check size={16}/>}
        </button>)}
       </div>
       {direction.image!=='graphic'&&<p>{t('tip')}</p>}
     </fieldset>:<b>{t('own')}</b>}
     {(photo||direction.image!=='graphic')&&<Options {...props} field="crop" label="crop" options={crops}/>}
    </div>
    <div className="at-apply">
     <button type="button" onClick={close}>{t('close')}</button>
     <button type="button" disabled={disabled} onClick={()=>{onChoose({...style,direction});close()}}>{t('choose')} <Check size={17}/></button>
    </div>
   </div>
 </dialog>,document.body)
}
