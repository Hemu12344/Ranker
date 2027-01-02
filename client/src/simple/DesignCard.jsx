import {useState} from 'react'
import {ArrowRight,ChevronDown,Maximize2} from 'lucide-react'
import ArtDesk from './ArtDesk'
import ArtCover from './ArtCover'
import {artLabels} from './artLabels.mjs'
import {localDirection} from './artDirection.mjs'
import {labels} from './copy.mjs'
import {workFamily} from './firstWebsite.mjs'
import {colorSets,visualVars} from './businessStudio.mjs'
import {designLabels,fields,storeFields,validInvitation} from './presentation.mjs'

export default function Mini({style,index,work,name,language,photo,items,city,onPick,customize,disabled,website}){
 const d=designLabels(language)
 const t=labels(language)
 const art=artLabels(language)
 const [editing,open]=useState(false)
 const direction=style.direction||localDirection(work,index??0)
 const styled={...style,direction}
 const select=next=>onPick(next.invitation?{...next,invitation:next.invitation.trim()}:next)
 const controls=[...(index===null?['design']:[]),'intent','tone','grid',...(website?['first']:[]),...(direction.composition==='poster'?['frame']:[]),...(style.cover?['cover','spacing']:[])]
 const invalid=style.invitation!==undefined&&!validInvitation(style.invitation)
 const parts=items.slice(0,3)
 function update(field,value){
  const next={...style,[field]:value}
  if(field==='first'&&direction.sequence)next.direction={...direction,sequence:[value,...direction.sequence.filter(k=>k!==value)]}
  if(field==='tone')next.direction={...direction,paper:colorSets[value][0]}
  if(field==='intent'||(field==='invitation'&&!value))delete next.invitation
  customize(next)
 }
 return <div className="ap-option" style={visualVars(style)}>
   <button disabled={disabled||invalid} type="button" className="ap-use" onClick={()=>select(styled)}>
     <span className="ap-sample at-micro" data-design={style.design} data-shape={style.frame}>
       <ArtCover mini name={name||work} store={!website} {...{style,city,direction,photo}} action={style.invitation||d[style.intent]}/>
     </span>
     <span className="ap-base">
       <b>{index===null?d.current:index+1} · {t[style.design]||style.design}</b>
       <span>{d[style.grid]}{website?' · '+d[style.first]:''}</span>
       <span className="ap-bars" aria-hidden="true" data-style={style.grid} data-spacing={style.spacing}>{parts.map((part,i)=><i key={i}>{part}</i>)}</span>
       <span className="at-stamp">{photo?art('own'):direction.image==='graphic'?art('art'):art('stock')}</span>
       <strong>{d.choose}<ArrowRight size={16}/></strong>
     </span>
   </button>
   <button type="button" className="at-edit" disabled={disabled||invalid} onClick={()=>open(true)}><Maximize2 size={16}/>{art('edit')}</button>
   {editing&&<ArtDesk style={styled} {...{work,name,city,language,photo,items,website,disabled}} close={()=>open(false)} onChoose={select}/>}
   <details><summary>{d.controls}<ChevronDown size={16}/></summary>
     {controls.map(field=><label key={field}>{d[field]}
       <select disabled={disabled} value={style[field]??workFamily(work)} onChange={e=>update(field,e.target.value)}>
         {(fields[field]||storeFields[field]).map(id=><option key={id} value={id}>{d[id]||t[id]||id}</option>)}
       </select>
     </label>)}
     <label>{d.invitation}
       <input value={style.invitation||''} disabled={disabled} maxLength={40} placeholder={d[style.intent]} aria-invalid={invalid}
         onChange={e=>update('invitation',e.target.value)}/>
     </label>
     {invalid&&<p role="alert">{d.invalid}</p>}
   </details>
 </div>
}
