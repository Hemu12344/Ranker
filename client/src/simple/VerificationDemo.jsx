import {useEffect,useRef,useState} from 'react'
import {Bike,Building2,CakeSlice,CalendarCheck,ChartNoAxesCombined,
  FileChartColumn,KeyRound,Link2,Search,Sparkles,Store,TextCursorInput} from 'lucide-react'
import {useDemoMotion} from '../landing/useDemoMotion'
import {DemoPreference} from '../landing/ProductStories'
import {stories} from '../landing/stories.mjs'
import './verificationDemo.css'

const art={
  local:[Store,CakeSlice,CalendarCheck,Bike],
  web:[Sparkles,TextCursorInput,Link2,Search],
  team:[ChartNoAxesCombined,Building2,KeyRound,FileChartColumn],
}

export default function VerificationDemo({intent='local',language='en'}){
  const ref=useRef(null)
  const active=useDemoMotion(ref)
  const [index,setIndex]=useState(0)
  const i={en:0,hi:1,hinglish:2}[language]??0
  const [id,title,detail]=stories[intent][index]
  const Icon=art[intent][index]
  useEffect(()=>{
    if(!active)return
    const timer=setInterval(()=>setIndex(n=>(n+1)%stories[intent].length),5500)
    return ()=>clearInterval(timer)
  },[active,intent])
  return <aside className="gb-otp-demo" ref={ref} data-motion={active} data-story={id}>
    <div className="gb-otp-scene" key={id} aria-live="off">
      <div className="gb-otp-meta"><Sparkles size={15}/>{['Growbhaya demo','ग्रोभाया का उदाहरण','Growbhaya demo'][i]}
        <div aria-hidden="true">{stories[intent].map(([key],n)=><i key={key} data-current={n===index}/>)}</div>
      </div>
      <div className="gb-otp-line">
        <div className="gb-otp-icon" aria-hidden="true"><Icon size={25}/></div>
        <div><strong>{title[i]}</strong><div>{detail[i]}</div></div>
      </div>
    </div>
    <DemoPreference language={language}/>
  </aside>
}
