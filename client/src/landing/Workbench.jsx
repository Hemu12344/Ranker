import StoreThemes from './StoreThemes'
import FreeDesign from './FreeDesign'
import {publicRollout} from '../simple/startChoice.mjs'
import {useEffect,useRef,useState} from 'react'
import {ArrowRight,Check,Download,Info,LockKeyhole,X} from 'lucide-react'
import {Link} from 'react-router-dom'
import {businessKind,looks} from '../simple/styles.mjs'
import IndustryMark from '../simple/IndustryMark'
import {compareMentions,privateInput,publicLabel} from './freeTools.mjs'
import {toolCopy,kinds,unsafe} from './toolsCopy.mjs'
import {drawCover} from './cover.mjs'


function download(file,url){
  const anchor=document.createElement('a')
  anchor.href=url
  anchor.download='growbhaya-'+file
  anchor.click()
}

function Export({t,disabled=false,file,lines,canvas}){
  const [failed,setFailed]=useState(false)
  function save(){
    try{
      if(canvas)return download(file,canvas.current.toDataURL('image/png'))
      const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}))
      setTimeout(()=>URL.revokeObjectURL(url),10000)
      download(file,url)
    }catch{setFailed(true)}
  }
  return <>
    <button type="button" className="gb-export" disabled={disabled} onClick={save}>
      <Download size={18}/>{t(['Download free','मुफ़्त डाउनलोड','Free download'])} · {canvas?'PNG':'TXT'}
    </button>
    {failed&&<p role="alert">{t(['Download failed. Try another browser.','डाउनलोड नहीं हुआ। दूसरा ब्राउज़र आज़माएँ।','Download nahi hua. Doosra browser try karein.'])}</p>}
  </>
}

function LocalTool({value,t}){
  const [kind,setKind]=useState(()=>businessKind(value))
  const [palette,setPalette]=useState(0)
  const [line,write]=useState('')
  const canvas=useRef(null)
  const art=useRef(null)
  const {theme,layout}=looks(kind)[palette]
  const tag=t(kinds[kind])
  const button=t(kind==='food'?['See menu','मेन्यू देखें','Menu dekhein']:
    ['care','fitness','beauty'].includes(kind)?['Book a visit','समय लें','Visit book karein']:
    ['service','learn','other'].includes(kind)?['Get in touch','संपर्क करें','Contact karein']:['Browse shop','दुकान देखें','Shop dekhein'])
  const fallback=t({
    food:['Explore the menu','हमारा मेन्यू देखें','Hamara menu dekhein'],
    retail:['Everyday essentials','रोज़ का ज़रूरी सामान','Roz ka zaroori samaan'],
    fashion:['Explore the collection','कलेक्शन देखें','Collection dekhein'],
    learn:['Find your next class','अपनी क्लास चुनें','Apni class chunein'],
    fitness:['Find a class that fits','अपना बैच चुनें','Apna batch chunein'],
    beauty:['Plan your next look','अपना लुक चुनें','Apna look chunein'],
    care:['Plan your visit','समय और पता देखें','Timing aur pata dekhein'],
    service:['How can we help?','हम कैसे मदद करें?','Hum kaise madad karein?'],
  }[kind]||['Discover what we offer','हमारी सेवाएँ देखें','Hamari services dekhein'])
  const invalid=privateInput(line)
  useEffect(()=>{
    drawCover(canvas.current,{name:value,line:invalid?fallback:line.trim()||fallback,tag,theme,layout,
      icon:art.current.querySelector('svg'),button})
  },[value,line,invalid,tag,theme,layout,button,fallback])
  return <>
    <div hidden ref={art}><IndustryMark kind={kind}/></div>
    <canvas width="1200" height="720" ref={canvas} aria-label={value+' · '+tag+' · '+theme} role="img"/>
    <div className="gb-draft-fields">
      <label>{t(['Category','श्रेणी','Category'])}
        <select value={kind} onChange={e=>{setKind(e.target.value);setPalette(0)}}>
          {Object.entries(kinds).map(([id,name])=><option key={id} value={id}>{t(name)}</option>)}
        </select>
      </label>
      <label>{t(['Headline','शीर्षक','Headline'])}
        <input value={line} placeholder={fallback} onChange={e=>write(e.target.value)} maxLength={48} autoComplete="off"/>
      </label>
    </div>
    <div className="gb-swatches">{looks(kind).map(({theme},i)=>
      <button type="button" key={theme} data-tone={theme} aria-pressed={i===palette} onClick={()=>setPalette(i)}><i/>{theme}</button>)}</div>
    {invalid&&<p role="alert">{t(unsafe)}</p>}
    <Export t={t} canvas={canvas} file="website-draft.png" disabled={invalid}/>
  </>
}

function WebsiteTool({value,t}){
  const {host,path,secure,depth,title,clean,brief}=value
  const [heading,titleChange]=useState(title.slice(0,90))
  const [description,describe]=useState('')
  const checks=[
    [secure,secure===null?t(['Add https:// to the link you share','शेयर किए लिंक में https:// जोड़ें','Share link mein https:// jodein']):
      secure?t(['HTTPS in URL','URL में HTTPS','URL mein HTTPS']):t(['Check HTTPS support before sharing','पहले HTTPS जाँचें','Pehle HTTPS check karein'])],
    [clean,clean?t(['Readable path format','सरल पथ','Simple path']):t(['Use lower case and hyphens','छोटे अक्षर और हाइफ़न रखें','Lower case aur hyphen rakhein'])],
    [brief,t(['URL length','URL की लंबाई','URL length'])+' · '+(brief?'≤ 75':'> 75')],
    [depth<=3,t(['Path segments','पथ में हिस्से','Path segments'])+' · '+depth],
  ]
  const invalid=[heading,description].some(privateInput)
  const details=description.trim()||t(['Add what you offer, where and how to contact you.','क्या बेचते हैं, कहाँ और कैसे संपर्क करें, लिखें।','Kya offer karte hain, kahaan aur kaise contact karein, likhein.'])
  return <>
    <div className="gb-snippet">
      <small>{host}{path}</small><strong>{heading}</strong>
      <span>{details}</span>
    </div>
    <div className="gb-url-checks">{checks.map(([ok,label])=>{
      const Mark=ok?Check:Info
      return <span key={label}><Mark size={16} data-ok={!!ok}/>{label}</span>
    })}</div>
    <label>{t(['Page title','पेज का शीर्षक','Page title'])} · {heading.length}/90
      <input value={heading} maxLength={90} onChange={e=>titleChange(e.target.value)}/>
    </label>
    <label>{t(['Description','विवरण','Description'])} · {description.length}/180
      <textarea value={description} rows="2" maxLength={180} onChange={e=>describe(e.target.value)} placeholder={details}/>
    </label>
    {invalid&&<p role="alert">{t(unsafe)}</p>}
    <Export t={t} file="search-preview.txt" disabled={invalid||!heading.trim()}
      lines={[t(toolCopy.web.title),host+path,'',heading,details,'',...checks.map(([,line])=>line),'',t(toolCopy.web.note)]}/>
  </>
}

function TeamTool({value,t}){
  const [rival,change]=useState('')
  const [counts,edit]=useState(['','',''])
  const rivalName=publicLabel(rival)
  const invalid=rival&&(!rivalName||rivalName.toLowerCase()===value.toLowerCase())
  const competitor=rivalName||t(['Competitor','प्रतिस्पर्धी','Competitor'])
  const result=compareMentions(...counts)
  const fields=[t(['Answers checked','कुल जवाब','Total answers']),value,competitor]
  const gap=t(['Gap in percentage points','प्रतिशत अंकों का अंतर','Percentage points ka gap'])
  const invalidCount=!result&&counts.every(Boolean)
  return <>
    <label>{t(['Competitor name','प्रतिस्पर्धी का नाम','Competitor ka naam'])}
      <input value={rival} onChange={e=>change(e.target.value)} maxLength={60} autoComplete="off"/>
    </label>
    <div className="gb-counts">{fields.map((label,i)=>
      <label key={i}>{label}<input inputMode="numeric" maxLength={4} value={counts[i]} placeholder="—"
        onChange={e=>edit(counts.map((v,n)=>n===i?e.target.value:v))}/></label>)}</div>
    {invalid&&<p role="alert">{t(['Use a different public name.','अलग नाम लिखें।','Alag public name likhein.'])}</p>}
    {invalidCount&&<p role="alert">{t(['Use 1–9999 answers and at most one mention per brand per answer.','1–9999 जवाब रखें। हर जवाब में एक ब्रांड एक बार गिनें।','1–9999 answers rakhein. Har answer mein ek baar brand ginein.'])}</p>}
    <div className="gb-compare" aria-live="polite">
      {result&&!invalid?<>{[value,competitor].map((name,i)=>{
        const score=i?result.rival:result.client
        return <div key={i}><span>{name}</span><progress value={score} max="100" aria-label={name}/><b>{score}%</b></div>
      })}<strong>{gap} · {result.gap}</strong></>:
        <span>{t(['Enter counts to calculate a gap or download a blank worksheet.','अंतर निकालने के लिए संख्या भरें या खाली शीट डाउनलोड करें।','Gap ke liye counts bharein ya blank worksheet download karein.'])}</span>}
    </div>
    <Export t={t} file="comparison.txt" disabled={Boolean(invalid||(!result&&counts.some(Boolean)))}
      lines={[t(toolCopy.team.title),'',t(toolCopy.team.note),'',...fields.map((f,i)=>f+'   '+(counts[i]||'_____')),
        result?value+'   '+result.client+'%   /   '+competitor+'   '+result.rival+'%':'',gap+'   '+(result?.gap??'_____'),'',
        'Date / Market   __________________','Question   __________________','AI model / Source   __________________',
        'Reviewed by   __________________','Recipient   __________________']}/>
  </>
}

const tools={local:LocalTool,web:WebsiteTool,team:TeamTool}

export default function Workbench({intent,t,value,close,cta,themes}){
  const [design,show]=useState(false)
  const [shop,openShop]=useState(themes?{work:''}:null)
  const back=()=>themes?close():openShop(null)
  const available=intent==='local'&&publicRollout(import.meta.env.VITE_PUBLIC_DESIGN_STUDIO)
  const dialog=useRef(null)
  const Tool=tools[intent]
  const labels=toolCopy[intent]
  useEffect(()=>{
    const node=dialog.current
    node.showModal()
    node.querySelector('#sg-title')?.focus({preventScroll:true})
    return ()=>node.close()
  },[])
  return <dialog className="gb-workbench" data-designs={design} data-store={!!shop} aria-labelledby={shop?'sg-title':'gb-free-heading'} ref={dialog}
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}>
    {shop&&<StoreThemes {...{t,close,back}} name={value} work={shop.work} language={cta.choice.language}/>}
    {!themes&&<><div className="gb-tool-heading">
      <button type="button" className="gb-close-tool" onClick={close} aria-label={t(['Close','बंद करें','Band karein'])}><X size={21}/></button>
      <h2 id="gb-free-heading">{design?t(['Design your business page','अपने काम का पेज बनाएँ','Apne kaam ka page banayein']):t(labels.title)}</h2>
    </div>
    <div className="gb-sheet">
      {available&&<div className="gb-select-work">
       <button type="button" aria-pressed={!design} onClick={()=>show(false)}>{t(['Cover image','कवर फ़ोटो','Cover photo'])}</button>
       <button type="button" aria-pressed={design} onClick={()=>show(true)}>{t(['Try three designs','तीन डिज़ाइन देखें','Teen designs dekhein'])}</button>
      </div>}
      <p>{design?t(['Describe your work to preview layouts. Free samples run in this tab. AI edits require a workspace and approval.',
       'काम बताकर डिज़ाइन देखें। नमूने इसी टैब में बनेंगे। AI से बदलाव के लिए खाता और मंज़ूरी चाहिए।',
       'Apna kaam likhein. Free samples isi tab mein banenge. AI edits ke liye account aur approval chahiye.']):t(labels.note)}</p>
      <div className="gb-old-tool" hidden={design}><Tool value={value} t={t}/></div>
      {design&&<FreeDesign openShop={openShop} value={value} t={t} language={cta.choice.language}/>}
      <div className="gb-tool-foot"><LockKeyhole size={15}/>{t(['Only in this browser','सिर्फ़ इसी ब्राउज़र में','Sirf isi browser mein'])}
        <Link to={cta.link}>{cta.label}<ArrowRight size={15}/></Link>
      </div>
    </div></>}
  </dialog>
}
