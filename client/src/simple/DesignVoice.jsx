import {useState} from 'react'
import {Mic,Square,Undo2} from 'lucide-react'
import useDictation from './useDictation'
import {spokenDesign,studioText} from './studio.mjs'
import {labels} from './copy.mjs'
import './studio.css'

export default function DesignVoice({studio,language,session,options,visible,selected,choose,disabled,finish,setFinish}){
 const [last,remember]=useState(null)
 const [notice,say]=useState('')
 const text=studioText(language),t=labels(language)
 function change(index){
   if(disabled)return
   if(index==null||!options[index])return say(text.unclear)
   remember(selected)
   choose(index)
   say(text.changed+' · '+t[options[index].design]+' · '+text[options[index].theme])
 }
 const {listening,speak}=useDictation({language,session,t,warn:say,
   write:(words,uncertain)=>change(uncertain?null:spokenDesign(words,options,visible,selected))})
 return <div className="ds-voice">
   <div><strong>{({trial:'Trial',starter:'Starter',growth:'Growth',agency:'Max',enterprise:'Enterprise'})[studio.plan]}</strong>
     <span>{text[studio.plan]}</span></div>
   <section>
     <button type="button" className="ds-mic" disabled={disabled} onClick={speak} aria-pressed={listening}>
       {listening?<Square/>:<Mic/>}{listening?t.stopMic:text.speak}
     </button>
     <div className="ds-swatches" role="group" aria-label={text.palette}>
       {['Forest','Plum','Ocean'].map(tone=><button type="button" data-tone={tone} key={tone}
         aria-label={text[tone]} title={text[tone]} aria-pressed={options[selected]?.theme===tone}
         disabled={disabled||listening} onClick={()=>change(spokenDesign(tone,options,visible,selected))}/>)}
     </div>
     {last!==null&&<button type="button" disabled={disabled||listening} aria-label={text.undo}
       onClick={()=>{choose(last);remember(null);say('')}}><Undo2/></button>}
   </section>
   <p role="status">{notice||text.hint}</p>
   {studio.finishes.length>1&&<section>{studio.finishes.map(key=>
     <button key={key} type="button" disabled={disabled} aria-pressed={finish===key} onClick={()=>setFinish(key)}>{text[key]}</button>)}</section>}
 </div>
}
