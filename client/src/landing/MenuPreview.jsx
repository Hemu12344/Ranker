import {useEffect, useRef, useState} from 'react'
import {Check, Globe2, Link2, Mail, MessageCircle, Package, Search, Store, UsersRound} from 'lucide-react'
import {useDemoMotion} from './useDemoMotion'
import './menuPreview.css'

// Small animated interface examples, drawn at menu scale. No movie requests.
const groups = ['local','web','team']
const labels = {local:['Shop','दुकान','Dukaan'], web:['Growth','ग्रोथ','Growth'], team:['Agency','एजेंसी','Agency']}

function NewLink() {
  return <g>
    <rect x="16" y="63" width="220" height="74" rx="12" fill="#fff"/>
    <path d="M16 65h220l-9-24H25Z" fill="#ef947c"/>
    {[0,1,2,3,4,5,6,7].map(i=><rect key={i} x={16+i*27.5} y="55" width="27.5" height="23" rx="8" fill={i%2?'#ffd7ae':'#e67b64'}/>)}
    <text x="31" y="116">asha.example</text>
    <g className="gm-in"><circle cx="205" cy="109" r="19" fill="#176f5b"/><Link2 x={193} y={97} color="#fff"/></g>
  </g>
}
function PageIndex() {
  return <g>
    <rect x="17" y="43" width="218" height="44" rx="22" fill="#fff"/>
    <Globe2 x={30} y={53} color="#235ee7"/>
    <text x="65" y="71">Site index</text>
    {[0,1,2].map(i=><g key={i} className="gm-in" style={{animationDelay:(.5+i*.52)+'s'}}>
      <rect x={27+72*i} y="98" width="53" height="39" rx="8" fill="#bdf7df"/>
      <Check x={41+72*i} y={106} color="#115e4d" strokeWidth={3}/>
    </g>)}
  </g>
}
function Inbox() {
  return <g>
    <Mail x={20} y={57} width={63} height={63} strokeWidth={1.45} color="#ddd8ff"/>
    {['Brief','Assets','Feedback'].map((label,i)=><g key={i} className="gm-in" style={{animationDelay:(.22+i*.64)+'s'}}>
      <rect x="97" y={38+i*36} width="138" height="31" rx="9" fill="#fff"/>
      <text x="114" y={60+36*i}>{label}</text>
    </g>)}
  </g>
}
function Stock() {
  return <g>
    <Package x={24} y={48} width={51} height={51} color="#ffe5bf" strokeWidth={1.7}/>
    <text className="gm-white" x="90" y="81">Stock low</text>
    {Array.from({length:8},(_,i)=><rect className={i>1?'gm-restock':''} key={i}
      x={24+26*i} y="109" rx="4" height="23" width="20" fill="#ffe5bf"/>)}
  </g>
}
function Reviews() {
  return <g>
    <rect x="16" y="42" width="219" height="40" rx="12" fill="#fff"/>
    {[0,1,2,3,4].map(i=><path key={i} className="gm-in" style={{animationDelay:(i*.22)+'s'}}
      transform={'translate('+(45+40*i)+' 62)'} fill="#ee8b09" d="M0 -14 4 -5 14 -4 7 3 9 13 0 8 -9 13 -7 3 -14 -4 -4 -5Z"/>)}
    <g className="gm-in" style={{animationDelay:'1.55s'}}>
      <MessageCircle x={29} y={102} color="#b1f4d9"/>
      <text x="68" y="122" className="gm-white">Reply draft</text>
    </g>
  </g>
}
function Assign() {
  return <g>
    <text className="gm-white" x="18" y="64">Assign a task</text>
    {['A','K','R'].map((n,i)=><g key={i}>
      <circle cx={44+i*78} cy="109" r="25" fill={['#fce1a0','#d5d7ff','#baf0eb'][i]}/>
      <text x={44+i*78} y="116" textAnchor="middle">{n}</text>
    </g>)}
    <g className="gm-in" style={{animationDelay:'1.1s'}}>
      <circle cx="140" cy="92" r="15" fill="#137960"/><Check x={129} y={81} size={22} color="#fff"/>
    </g>
  </g>
}
function Checklist() {
  return <g>
    {['Add photos','Set hours','Check prices'].map((label,i)=><g key={label}>
      <rect x="23" y={42+35*i} width="25" height="25" rx="7" fill="#ffffff33"/>
      <Check className="gm-in" style={{animationDelay:(.3+i*.85)+'s'}} x={24} y={42+35*i} color="#fff" strokeWidth={3}/>
      <text className="gm-white" x="65" y={62+35*i}>{label}</text>
    </g>)}
  </g>
}
function Questions() {
  return <g>
    <rect x="15" y="43" width="222" height="42" rx="10" fill="#fff"/>
    <Search x={27} y={52} color="#1e40b5"/><text x="65" y="71">Open late?</text>
    <g className="gm-in" style={{animationDelay:'1s'}}>
      <rect x="61" y="96" width="176" height="42" rx="12" fill="#abeed6"/>
      <text x="79" y="124">Until 9 pm</text>
    </g>
  </g>
}
function Credits() {
  return <g>
    <circle cx="65" cy="90" r="37" stroke="#ffffff33" strokeWidth="13" fill="none"/>
    <circle className="gm-ring" cx="65" cy="90" r="37" transform="rotate(-90 65 90)" stroke="#a4f2dc" strokeWidth="13" strokeLinecap="round" fill="none" strokeDasharray="140 240"/>
    <text className="gm-white" x="65" y="97" textAnchor="middle">60%</text>
    <text className="gm-white" x="123" y="84">Credits</text><text className="gm-white" x="123" y="112">used</text>
  </g>
}
const previews = {
  Products:[NewLink,PageIndex,Inbox],
  Solutions:[Stock,Reviews,Assign],
  Resources:[Checklist,Questions,Credits],
}
export default function MenuPreview({name,audience,language}) {
  const ref = useRef(null)
  const active = useDemoMotion(ref)
  const [offset, shift] = useState(0)
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => shift(n => (n+1)%groups.length), 4300)
    return () => clearInterval(timer)
  },[active])
  const i = (Math.max(0,groups.indexOf(audience))+offset)%groups.length
  const mode = groups[i]
  const lang = {hi:1,hinglish:2}[language] ?? 0
  const Icon = [Store,Globe2,UsersRound][i]
  const Graphic = previews[name][i]
  return <span className="gb-mini" ref={ref} data-active={active} data-audience={mode} aria-hidden="true">
    <svg key={mode} viewBox="0 0 252 151" fill="none" focusable="false">
      <Icon x={18} y={10} size={17} color="#fff"/>
      <text className="gm-label" x="42" y="24">{labels[mode][lang]} · {lang===1?'डेमो':'Demo'}</text>
      <Graphic/>
    </svg>
  </span>
}
