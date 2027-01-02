import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowDown,ArrowUp,ArrowUpRight,Check,Download,Monitor,Redo2,Smartphone,Undo2,X} from 'lucide-react'
import {saveMark} from "./exportMark.mjs"
import {sections} from './pageComposition.mjs'
import {marks,buttons,displays,brandTokens,compositions,crops,faces,imagePath,pictures} from './artDirection.mjs'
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
 const [future,ahead]=useState([])
 const direction=history.at(-1)
 const order=[...new Set([...(direction.sequence||[]),style.first,...sections])].filter(k=>sections.includes(k))
 function move(i,step){
  const next=[...order]
  next.splice(i+step,0,...next.splice(i,1))
  update('sequence',next)
 }
 const dialog=useRef(null)
 useEffect(()=>{
  const element=dialog.current
  element.showModal()
  const overflow=document.body.style.overflow
  document.body.style.overflow='hidden'
  return ()=>{element.close();document.body.style.overflow=overflow}
 },[])
 function update(field,value){
  ahead([])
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
     <button type="button" disabled={history.length===1} aria-label={t('undo')} onClick={()=>{ahead([direction,...future]);remember(history.slice(0,-1))}}><Undo2 size={18}/></button>
     <button type="button" disabled={!future.length} aria-label={t('redo')} onClick={()=>{remember([...history,future[0]]);ahead(future.slice(1))}}><Redo2 size={18}/></button>
    </div>
    <div className="at-canvas" data-device={mobile?'phone':'desktop'}>
     <div className="at-sheet" style={brandTokens(direction)}>
       <div className="at-wordmark" dir="auto">{name||work}</div>
       <ArtCover name={name||work} description={website&&name?work:''} {...{direction,city,style,photo}} store={!website} action={action}>
        <span>{action}<ArrowUpRight size={16}/></span>
       </ArtCover>
       {!!items.length&&<section className="at-teaser" data-rhythm={direction.display}>
        <strong>{t(website?'services':'items')}</strong>
        <div data-grid={style.grid}>{items.slice(0,4).map((item,i)=><span key={i} dir="auto">{item}</span>)}</div>
       </section>}
     </div>
    </div>
    <div className="at-settings">
     <Options {...props} field="composition" label="layout" options={compositions}/>
     <Options {...props} field="mark" label="mark" options={marks}/>
     {direction.mark&&direction.mark!=='none'&&<button type="button" className="at-save-mark" onClick={()=>saveMark(direction,dialog.current.querySelector('.at-emblem'))}><Download size={17}/>{t('export')}</button>}
     <Options {...props} field="button" label="button" options={buttons}/>
     <Options {...props} field="display" label="display" options={displays}/>
     {website&&<fieldset className="at-flow"><legend>{t('order')}</legend>
      {order.map((key,i)=><div key={key}><span>{i+1} · {d[key]}</span>
       <button type="button" aria-label={t('up')+' '+d[key]} disabled={!i} onClick={()=>move(i,-1)}><ArrowUp size={16}/></button>
       <button type="button" aria-label={t('down')+' '+d[key]} disabled={i===order.length-1} onClick={()=>move(i,1)}><ArrowDown size={16}/></button></div>)}
      <p>{t('available')}</p>
     </fieldset>}
     <Options {...props} field="face"  label="type" options={faces}/>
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
     <button type="button" disabled={disabled} onClick={()=>{onChoose({...style,direction,...(website&&direction.sequence?{first:order[0]}:{})});close()}}>{t('choose')} <Check size={17}/></button>
    </div>
   </div>
 </dialog>,document.body)
}
