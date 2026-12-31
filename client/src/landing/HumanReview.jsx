import {useLayoutEffect,useRef,useState} from 'react'
import {ArrowRight,Building2,Check,CheckCheck,FileChartColumn,Globe2,LockKeyhole,
  PencilLine,RotateCcw,Search,Sparkles,Store,UserRoundCheck,X} from 'lucide-react'
import {Pottery} from '../src/components/ShopWindow'
import {cases} from './reviewExamples.mjs'
import './humanReview.css'

const paths=[
  ['local',Store,['Shop','दुकान','Dukaan']],
  ['web',Globe2,['Website','वेबसाइट','Website']],
  ['team',Building2,['Team','टीम','Team']],
]

function Proposal({intent,t}){
  const item=cases[intent]
  const [selection,select]=useState(0)
  const [state,setState]=useState('review')
  const focus=useRef(null)
  const shouldFocus=useRef(false)
  function move(next){
    shouldFocus.current=true
    setState(next)
  }
  useLayoutEffect(()=>{
    if(shouldFocus.current){
      shouldFocus.current=false
      focus.current?.focus({preventScroll:true})
      focus.current?.scrollIntoView({block:'nearest',behavior:'instant'})
    }
  },[state])
  const editing=state==='edit'
  const approved=state==='approved'
  const rejected=state==='rejected'
  const done=approved||rejected
  const status=approved?['Sample approved','नमूना मंज़ूर','Sample approved']:
    rejected?['Sample rejected','नमूना नामंज़ूर','Sample reject hua']:
    editing?['Editing','बदलाव करें','Edit karein']:
    ['Waiting for you','आपकी मंज़ूरी बाकी है','Aapki haan baaki hai']
  const Symbol=intent==='team'?FileChartColumn:Search
  return <div className="gb-proposal" data-state={state} data-kind={intent}>
    <div className="gb-proposal-top">
      <span><Sparkles size={15}/>{item.model} · {t(['Sample draft','नमूना','Sample draft'])}</span>
      <span className="gb-decision" role="status">{done?(approved?<CheckCheck size={16}/>:<X size={15}/>):<i/>}{t(status)}</span>
    </div>
    <div className="gb-proposal-inner">
      <div className="gb-proposal-subject">
        <span>{intent==='local'?<Pottery item={0}/>:<Symbol size={26}/>}</span>
        <div><small>Meera Ceramics</small><h3>{t(item.title)}</h3></div>
      </div>
      <div className="gb-changes">
        <div><small>{t(['Current','अभी','Abhi'])}</small><strong>{t(item.before)}</strong></div>
        <ArrowRight size={19} aria-hidden="true"/>
        <div><small>{t(selection===0?['AI suggestion','AI का सुझाव','AI suggestion']:['Your edit','आपका बदलाव','Aapka edit'])}</small>
          <strong key={selection}>{t(item.choices[selection])}</strong></div>
      </div>
      <div className="gb-checkpoint">
        <UserRoundCheck aria-hidden="true" size={20}/>
        <div><b>{t(item.owner)}</b><p>{done?t(approved?
          ['Sample approved. Nothing sent or published.','नमूना मंज़ूर है। कुछ भेजा या प्रकाशित नहीं हुआ।','Sample approve hua. Kuch send ya publish nahi hua.']:
          ['You kept the original. Nothing changed.','आपने पुराना विकल्प रखा। कुछ नहीं बदला।','Purana option rakha. Kuch nahi badla.']):t(item.prompt)}</p></div>
      </div>
      {editing?<fieldset className="gb-edit-sample">
        <legend>{t(item.edit)}</legend>
        {item.choices.map((option,i)=>i!==selection&&
          <button type="button" key={i} ref={i===(selection===0?1:0)?focus:null}
            onClick={()=>{select(i);move('review')}}>{t(option)}<ArrowRight size={16}/></button>)}
        <button type="button" onClick={()=>move('review')}>{t(['Cancel','रद्द करें','Cancel'])}</button>
      </fieldset>:
      <div className="gb-decide">
        {done?<button ref={focus} type="button" onClick={()=>{select(0);move('review')}}>
          <RotateCcw size={17}/>{t(['Try again','दोबारा आज़माएँ','Phir dekhein'])}</button>:<>
          <button ref={focus} type="button" onClick={()=>move('edit')}>
            <PencilLine size={16}/>{t(['Edit','बदलें','Edit'])}</button>
          <button type="button" onClick={()=>move('rejected')}>
            <X size={17}/>{t(['Reject','मना करें','Reject'])}</button>
          <button type="button" className="gb-approve" onClick={()=>move('approved')}>
            <Check size={17}/>{t(['Approve sample','नमूना मंज़ूर करें','Sample approve karein'])}</button>
        </>}
      </div>}
    </div>
  </div>
}

export default function HumanReview({t,intent,change,language}){
  const panel=useRef(null)
  const selectedHere=useRef(false)
  useLayoutEffect(()=>{
    if(!selectedHere.current)return
    selectedHere.current=false
    panel.current.scrollIntoView({block:'start',behavior:'instant'})
  },[intent])
  return <section className="gb-human" id="human-review" lang={language==='hi'?'hi':'en'}
    ref={panel} tabIndex={-1} aria-labelledby="gb-human-title">
    <div className="gb-human-intro">
      <div className="gb-human-kicker"><UserRoundCheck size={19}/>{t(['Human in the loop','आपकी मंज़ूरी','Human in the loop'])}</div>
      <h2 id="gb-human-title">{t(['AI suggests.','AI का सुझाव।','AI ka idea.'])}
        <em>{t(['You decide.','फ़ैसला आपका।','Faisla aapka.'])}</em></h2>
      <p>{t(cases[intent].consequence)} {t(['Try editing, rejecting or approving this example.','नमूना बदलें, मना करें या मंज़ूरी दें।','Sample edit, reject ya approve karke dekhein.'])}</p>
      <div className="gb-review-paths" role="group" aria-label={t(['Review example','जाँच का उदाहरण','Review example'])}>
        {paths.map(([key,Icon,label])=><button key={key} type="button" aria-pressed={key===intent}
          onClick={()=>{if(key!==intent){selectedHere.current=true;change(key)}}}>
          <Icon size={16}/>{t(label)}
        </button>)}
      </div>
      <small><LockKeyhole size={14}/>{t(['Demo only. Nothing is published or sent.','सिर्फ़ डेमो। कुछ प्रकाशित या भेजा नहीं जाएगा।','Sirf demo. Kuch publish ya send nahi hoga.'])}</small>
    </div>
    <Proposal key={intent} t={t} intent={intent}/>
  </section>
}
