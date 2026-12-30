import api from '../src/services/api'
import {useState} from 'react'
import {Check,ChevronDown,Sparkles,Store,Scissors,Coffee,HeartPulse,GraduationCap,Dumbbell,Shirt,Wrench} from 'lucide-react'
import {labels} from './copy.mjs'
import {applyLook,businessKind,library,withCopy} from './styles.mjs'
import './assistant.css'

const icons={retail:Store,beauty:Scissors,food:Coffee,care:HeartPulse,learn:GraduationCap,fitness:Dumbbell,fashion:Shirt,service:Wrench,other:Store}

export default function SiteAssistant({b,setup,session,advanced,language,profile,Site,busy,note,save,edit,stored,registration}) {
  const t=labels(language)
  const [kind,setKind]=useState(()=>businessKind(b.category+' '+b.localOffer))
  const [selected,select]=useState(0)
  const [choosing,choose]=useState(!stored)
  const Icon=icons[kind]
  const options=library(kind,profile.website?.enabled)
  const [picks,setPicks]=useState(null)
  const [all,setAll]=useState(false)
  const visible=all?options.map((_,i)=>i):(picks||[0,1,2])
  const [copy,setCopy]=useState(null)
  const [writing,setWriting]=useState(false)
  const [failed,setFailed]=useState(false)
  const [balance,setBalance]=useState(setup.credits)
  const base=choosing?applyLook(profile,options[selected],b.localOffer):profile
  const candidate=choosing?withCopy(base,copy,advanced):base
  const locked=busy||writing
  async function chooseWithAI(){
    if(locked||!confirm(t.shareDesign+' '+setup.designAI+'?'))return
    setWriting(true)
    setFailed(false)
    try{
      const styles=options.map(({layout,theme,design})=>({layout,theme,design}))
      const {data}=await api.post('/experience/simple/styles',
        {businessId:b._id,kind,styles,provider:setup.designAI,consent:true},{expectedSession:session})
      setPicks(data.data.picks)
      // The recommendation changes the list. The owner selects a look explicitly.
      setAll(!data.data.picks.includes(selected))
    } catch {setFailed(true)}
    finally {await refreshBalance()}
  }
  async function refreshBalance(){
    try {setBalance((await api.get('/experience/simple/credits',{expectedSession:session})).data)}
    catch {setBalance(null)}
    setWriting(false)
  }
  async function generate(){
    if(locked||!confirm(t.shareCopy+' '+setup.websiteAI+'?'))return
    setWriting(true)
    setFailed(false)
    try{
      const {data}=await api.post('/growth/'+b._id+'/website-draft',
        {language:({hi:'Hindi',hinglish:'Hinglish'})[language]||'English',style:base.website.design,requirements:b.localOffer},
        {expectedSession:session,timeout:35000})
      setCopy(data.data)
    }catch{setFailed(true)}
    finally{await refreshBalance()}
  }
  async function approve(){
    if(!confirm(t.chooseSave))return
    if(await save('draft',candidate)){choose(false);setCopy(null)}
  }
  return <section className="gs-designer" lang={language==='hi'?'hi':'en'}>
    <div className="gs-maker"><Sparkles size={18}/>{t.assistant}</div>
    <h2>{choosing?t.chooseLook:t.checkSite}</h2>
    {choosing&&<>
      <div className="gs-industry"><Icon size={18}/><strong>{t[kind]}</strong>
        <label>{t.looks}<ChevronDown size={15}/><select aria-label={t.looks} value={kind} disabled={locked}
          onChange={e=>{setKind(e.target.value);select(0);setCopy(null);setPicks(null);setAll(false);setFailed(false)}}>
          {Object.keys(icons).map(k=><option key={k} value={k}>{t[k]}</option>)}
        </select></label>
      </div>
      <div className="gs-templates">
        {visible.map(i=>{const look=options[i];return <button type="button" key={look.theme+look.design} aria-pressed={i===selected} disabled={locked}
          onClick={()=>{select(i);setCopy(null)}}>
          <span className="gs-mini" data-style={look.design} data-ink={look.theme}>
            <span><Icon size={18}/>{b.name}</span><small>{b.city}</small>
            <span aria-hidden="true"><i/><i/><i/></span>
          </span>
          <strong>{t[look.design]}{i===selected&&<Check size={16}/>}</strong>
          {picks?.includes(i)?<small>AI #{picks.indexOf(i)+1}</small>:!picks&&i===0?<small>{t.recommend}</small>:null}
        </button>})}
      </div>
    </>}
    {choosing&&<div className="gs-approval">
      {options.length>3&&<button type="button" disabled={locked} onClick={()=>setAll(!all)}>{all?t.shortlist:t.allStyles}</button>}
      {balance&&(setup.websiteAI||setup.designAI)&&<small>{t.credits} {balance.remaining} / {balance.limit}</small>}
      {setup.designAI&&!picks&&<button type="button" disabled={locked||!balance?.remaining} onClick={chooseWithAI}>{writing?t.loading:t.rankStyles}</button>}
      {setup.websiteAI&&base.website?.enabled&&(copy?<><p>{t.reviewCopy}</p><button type="button" onClick={()=>setCopy(null)} disabled={locked}>{t.skipCopy}</button></>:
        <button type="button" disabled={locked||!balance?.remaining} onClick={generate}>{writing?t.loading:t.makeCopy}</button>)}
      {failed&&<p role="alert">{t.unavailableCopy}</p>}
    </div>}
    <p>{choosing?t.siteSafety:t.savedPage}</p>
    <div className="gs-full-site"><Site key={kind+selected} p={candidate}/></div>
    <div className="gs-approval">
      {choosing?<button type="button" disabled={locked} className="gs-save" onClick={approve}>{busy?t.loading:t.approvePage}</button>:
        <>
          <button type="button" disabled={locked} onClick={()=>choose(true)}>{t.chooseLook}</button>
          {registration||<button type="button" disabled={locked} className="gs-save" onClick={()=>save('publish')}>{t.continuePage}</button>}
        </>}
      <button type="button" disabled={locked} onClick={()=>edit(candidate)}>{t.changePage}</button>
      {note&&<p role="status">{note}</p>}
    </div>
  </section>
}
