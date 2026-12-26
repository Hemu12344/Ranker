import {useEffect,useState} from 'react'
import {Pause,Play,BrainCircuit,Search,TrendingUp} from 'lucide-react'
import './landing-v3.css'
const scenes=[['neural','AI visibility','Understand how AI answers mention your business.',BrainCircuit],['search','Search rankings','Track organic positions on Google and Bing.',Search],['growth','Growth intelligence','Turn evidence into your next improvement.',TrendingUp]]
export default function LandingMotion(){
 const [active,setActive]=useState(0),[paused,setPaused]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 useEffect(()=>{if(paused)return;const timer=setInterval(()=>{if(!document.hidden)setActive(v=>(v+1)%scenes.length)},6000);return()=>clearInterval(timer)},[paused])
 const [file,title,description,Icon]=scenes[active]
 return <><div className="rankMotionBackdrop" aria-hidden="true">{!paused&&<video key={file} autoPlay muted loop playsInline preload="metadata" src={`${import.meta.env.BASE_URL}rankai-motion/${file}.mp4`}/>}</div><div className="rankMotionPanel"><div className="rankMotionText" key={file}><Icon size={21}/><div><strong>{title}</strong><small>{description}</small></div></div><div className="rankMotionControls">{scenes.map(([id,label],i)=><button key={id} type="button" aria-label={label} aria-pressed={i===active} onClick={()=>setActive(i)}>{String(i+1).padStart(2,'0')}</button>)}<button type="button" aria-label={paused?'Play animation':'Pause animation'} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button></div></div></>
}
