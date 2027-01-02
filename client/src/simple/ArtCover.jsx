import {ArrowUpRight} from 'lucide-react'
import {useState} from 'react'
import {brandTokens,imagePath} from './artDirection.mjs'
import {BrandMark} from './BrandMark'
import './artCover.css'

// The same cover renders in the picker, private draft and customer view.
// Photos explicitly supplied by the owner take priority over decorative art.
export default function ArtCover({direction,name:label,city,description,logo,photo,action,children,mini=false,store=false,style={}}){
 const name=String(label||description||'').trim()
 const [broken,fail]=useState(null)
 const src=photo||imagePath(direction.image)
 const Heading=mini?'strong':'h1'
 const Frame=mini?'span':'section'
 const mono=store&&style.cover==='monogram'
 const textOnly=store&&style.cover==='statement'
 return <Frame className={'at-frame '+(store?'gb-mast':'ds-cover')} data-cover={style.cover} data-cut={style.frame}
   data-design={style.design} data-shape={style.frame} data-mini={mini} style={brandTokens(direction)}>
   <span className="at-stage" data-format={direction.composition} data-font={direction.face} data-button={direction.button}>
    <span className="at-photo" aria-hidden="true">
     {src&&src!==broken?<img decoding="async" alt="" src={src} onError={()=>fail(src)}/>:
     <svg viewBox="0 0 440 510" preserveAspectRatio="xMidYMid slice">
      <rect width="440" height="510" fill="var(--at-paper)"/>
      <g stroke="var(--at-ink)" strokeWidth="1" opacity=".48" fill="none">
       {Array.from({length:43},(_,n)=><ellipse key={n} cx={195+n*1.5} cy={204+n*3} rx={172-n*2} ry={230-n*2} transform={'rotate('+(n*2+17)+' 220 260)'}/>)}
      </g>
      <circle cx="302" cy="160" r="52" fill="var(--at-ink)" opacity=".94"/>
     </svg>}
    </span>
    <span className="at-copy">
     {logo?<img className="at-logo" alt="" src={logo}/>:direction.mark&&direction.mark!=='none'?<BrandMark mark={direction.mark}/>:mono&&<span aria-hidden="true" className="at-initial">{Array.from(name.trim())[0]}</span>}
     {city&&<span className="at-location" dir="auto">{city}</span>}
     <Heading dir="auto" className="at-name" data-length={name.length>47?'long':name.length>19?'medium':'short'} data-heavy={textOnly}>{name}</Heading>
     {description&&description!==name&&<span className="at-description" dir="auto">{description}</span>}
     <span className={store||mini?'at-links':'at-links ds-cta'}>{children||<span>{action}<ArrowUpRight size={15}/></span>}</span>
    </span>
   </span>
 </Frame>
}
