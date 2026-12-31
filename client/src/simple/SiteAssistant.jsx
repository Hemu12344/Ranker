import StoreStart from './StoreStart'
import LaunchQuote from './LaunchQuote'
import CatalogueCapture from './CatalogueCapture'
import {appendLabels,pageLimit} from './catalogue.mjs'
import {ListPlus,ChevronRight,Undo2} from 'lucide-react'
import api from '../src/services/api'
import {useState} from 'react'
import {Check,ChevronDown,Sparkles,Store,Scissors,Coffee,HeartPulse,GraduationCap,Dumbbell,Shirt,Wrench} from 'lucide-react'
import {labels} from './copy.mjs'
import {applyLook,businessKind,library,withCopy,manualStore,shoppingLooks} from './styles.mjs'
import './assistant.css'

const icons={retail:Store,beauty:Scissors,food:Coffee,care:HeartPulse,learn:GraduationCap,fitness:Dumbbell,fashion:Shirt,service:Wrench,other:Store}

export default function SiteAssistant({history,manage,quotePilot,revision,b,setup,session,advanced,language,profile,Site,busy,note,save,edit,stored,registration,catalogueStart,live}) {
  const t=labels(language)
  const [kind,setKind]=useState(()=>profile.industry||businessKind(b.category+' '+b.localOffer))
  const [selected,select]=useState(()=>stored?0:Math.max(0,library(kind,false).findIndex(look=>look.design===b.preferredDesign)))
  const [choosing,choose]=useState(!stored)
  const Icon=icons[kind]
  const [shop,setShop]=useState(()=>['manual','online'].includes(profile.website?.commerce?.mode)||Boolean(!stored&&advanced&&profile.website?.enabled&&b.siteChoices?.includes('orders')))
  const [preference,prefer]=useState('any')
  const canShop=advanced&&profile.website?.enabled
  const options=canShop?shoppingLooks(kind,shop):library(kind,profile.website?.enabled)
  const layoutName=look=>look.shopLayout==='fashion'?t.fashionLayout:look.shopLayout==='menu'?t.menuLayout:t.grocery
  function resetPicks(){
    setPicks(null);setAll(false);setFailed(false);setCopy(null)
  }
  const [picks,setPicks]=useState(null)
  const [all,setAll]=useState(false)
  const visible=all?options.map((_,i)=>i):(picks||[0,1,2])
  const [copy,setCopy]=useState(null)
  const [writing,setWriting]=useState(false)
  const [failed,setFailed]=useState(false)
  const [balance,setBalance]=useState(setup.credits)
  const base=choosing?applyLook(manualStore({...profile,industry:kind},shop,advanced),options[selected],b.localOffer):profile
  const [capturing,capture]=useState(catalogueStart)
  const [extra,setExtra]=useState([])
  const designed=choosing?withCopy(base,copy,advanced):base
  const candidate=extra.length?appendLabels(designed,extra):designed
  const resetList=()=>setExtra([])
  const locked=busy||writing
  async function chooseWithAI(){
    if(locked||!confirm(t.shareDesign+' '+setup.designAI+'?'))return
    setWriting(true)
    setFailed(false)
    try{
      const styles=options.map(({layout,theme,design,shopLayout})=>({layout,theme,design,...(shop?{shopLayout}:{})}))
      const {data}=await api.post('/experience/simple/styles',
        {businessId:b._id,kind,styles,preference,goal:shop?'shop':'enquiry',provider:setup.designAI,consent:true},{expectedSession:session})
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
    if(await save('draft',candidate)){choose(false);setCopy(null);resetList()}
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
      {canShop&&profile.website?.commerce?.mode!=='online'&&<div className="gs-goal">
        <strong>{t.storeGoal}</strong>
        <div>{[false,true].map(store=><button type="button" key={String(store)} aria-pressed={store===shop}
          disabled={locked} onClick={()=>{setShop(store);resetPicks();setAll(selected>2)}}>
          {store===shop&&<Check size={15}/>}{store?t.storeChoice:t.leadChoice}</button>)}</div>
        {shop&&<p>{t.shopHelp}</p>}
      </div>}
      {setup.designAI&&<label className="gs-preference">{t.styleChoice}
        <select value={preference} disabled={locked} onChange={e=>{prefer(e.target.value);resetPicks();setAll(selected>2)}}>
          <option value="any">{t.flexible}</option>
          {['Modern','Editorial','Elegant'].map(key=><option key={key} value={key}>{t[key]}</option>)}
        </select>
      </label>}
      <div className="gs-templates">
        {visible.map(i=>{const look=options[i];return <button type="button" key={look.theme+look.design} aria-pressed={i===selected} disabled={locked}
          onClick={()=>{select(i);setCopy(null)}}>
          <span className="gs-mini" data-shop={shop?look.shopLayout:undefined} data-style={look.design} data-ink={look.theme}>
            <span><Icon size={18}/>{b.name}</span><small>{b.city}</small>
            <span aria-hidden="true"><i/><i/><i/></span>
          </span>
          <strong>{shop?layoutName(look):t[look.design]}{i===selected&&<Check size={16}/>}</strong>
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
    {extra.length?<div className="gs-new" role="status">
      <strong>{t.listPreview}</strong><p>{extra.join(' · ')}</p>
      <button type="button" onClick={resetList} disabled={locked}><Undo2 size={16}/>{t.undoList}</button>
    </div>:designed.catalogue.length<pageLimit?<button type="button" className="gs-add-button" disabled={locked} onClick={()=>capture(true)}>
      <ListPlus size={23}/><span>{t.addList}<small>{t.addHint}</small></span><ChevronRight size={18}/>
    </button>:<p>{t.listFull}</p>}
    {capturing&&designed.catalogue.length<pageLimit&&<CatalogueCapture existing={designed.catalogue} t={t} session={session}
      language={language} close={()=>capture(false)} apply={names=>{setExtra(names);capture(false)}}/>}
    <p>{choosing||extra.length?t.siteSafety:t.savedPage}</p>
    <div className="gs-full-site"><Site key={kind+selected} p={candidate}/></div>
    <div className="gs-approval">
      {choosing||extra.length?<button type="button" disabled={locked} className="gs-save" onClick={approve}>{busy?t.loading:t.approvePage}</button>:
        <>
          <button type="button" disabled={locked} onClick={()=>choose(true)}>{t.chooseLook}</button>
          {!live&&canShop&&shop&&<StoreStart business={b._id} names={profile.catalogue} {...{manage,session,t}} disabled={locked}/>}
          {!live&&quotePilot&&<LaunchQuote key={revision} blocked={Boolean(registration)} business={b._id} {...{session,revision,language}} disabled={locked}/>}
          {!live&&(registration||<button type="button" disabled={locked} className="gs-save" onClick={()=>save('publish')}>{t.continuePage}</button>)}
        </>}
      <button type="button" disabled={locked} onClick={()=>edit(candidate)}>{t.changePage}</button>
      {stored&&!choosing&&!extra.length&&!capturing&&!catalogueStart&&!writing&&history}
      {note&&<p role="status">{note}</p>}
    </div>
  </section>
}
