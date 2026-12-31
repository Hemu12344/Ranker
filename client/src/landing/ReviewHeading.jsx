import {useEffect,useRef,useState} from 'react'
import {ArrowDownRight,ArrowRight,Sparkles,UserRoundCheck} from 'lucide-react'
import {useDemoMotion} from './useDemoMotion'
import {roleExamples} from './reviewExamples.mjs'
import './humanReview.css'

function showReview(){
  const panel=document.getElementById('human-review')
  if(!panel)return
  panel.focus({preventScroll:true})
  panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}

export function ReviewLink({t}){
  return <button type="button" className="gb-try-review" onClick={showReview}>
    <UserRoundCheck size={18}/>
    {t(['Review a sample','खुद जाँचकर देखें','Khud review karein'])}
    <ArrowDownRight size={18}/>
  </button>
}

export default function ReviewHeading({intent,t,example,custom}){
  const ref=useRef(null)
  const moving=useDemoMotion(ref)
  const [position,setPosition]=useState(0)
  const frames=[{role:'intro',heading:example.heading,accent:example.accent},...roleExamples(intent)]
  const count=frames.length
  useEffect(()=>{
    if(!moving||custom)return
    const timer=setInterval(()=>{
      if(!ref.current?.closest('.gb-copy')?.querySelector('.gb-try:focus-within'))setPosition(p=>(p+1)%count)
    },3600)
    return ()=>clearInterval(timer)
  },[moving,custom,count])
  const index=moving&&!custom?position:0
  const {role}=frames[index]
  const human=t(['Human in the loop','फ़ैसला आपका','Human in the loop'])
  const ai=t(['AI models','AI मॉडल','AI models'])
  return <div className="gb-role-heading" data-role={role} ref={ref}>
    <button type="button" className="gb-role-link" onClick={showReview} aria-controls="human-review">
      <span><Sparkles size={16}/>{ai}</span>
      <ArrowRight size={16}/>
      <span><UserRoundCheck size={17}/>{human}<ArrowDownRight size={15}/></span>
    </button>
    {custom?<h1 className="gb-custom">{custom}</h1>:
      <h1 className="gb-changing" aria-label={t(example.heading)+' '+t(example.accent)}>
        {frames.map((frame,i)=><span aria-hidden="true" key={i} data-show={index===i}
          data-model={frame.model} data-intro={i===0}>
          <span>{frame.model||t(frame.heading)}</span><em>{t(frame.accent)}</em>
        </span>)}
      </h1>}
  </div>
}
