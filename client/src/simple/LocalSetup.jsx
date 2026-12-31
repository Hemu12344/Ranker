import {useEffect, useRef} from 'react'
import {ArrowLeft, ArrowRight, LockKeyhole, MapPin, MapPinned} from 'lucide-react'
import SetupFrame from './SetupFrame'
import ShopChat from './ShopChat'
import {labels} from './copy.mjs'
import {sensitive} from './entryDraft.mjs'
import {validDetails} from './draft.mjs'
import './localSetup.css'

// Standard accounts can use the same conversation without enabling the pilot,
// remote brief extraction, credit spend, or client-side draft storage.
export default function LocalSetup({business, session, language, setLanguage, onChange,
  reviewing, onReview, onManual, onConfirm, saving, status, error, openDashboard}) {
  const t=labels(language)
  const heading=useRef(null)
  const locked=saving||Boolean(status)||error==='expired'
  const {name,city,products:offer,category,country}=business
  const draft={name,city,offer,category,language}
  const progress=reviewing?4:!name?1:!city?2:3
  const blocked=!validDetails(draft)||!category.trim()||!country.trim()||[name,city,offer,category,country].some(sensitive)
  useEffect(()=>{heading.current?.focus()},[reviewing])
  function answer({step,category:guess,offer:product,...values}) {
    const changes={...values}
    if(product!==undefined)changes.products=product
    if((product!==undefined&&product!==offer)||!category)changes.category=guess
    onChange(changes)
    if(step==='review')onReview(true)
  }
  return <SetupFrame t={t} language={language} setLanguage={setLanguage} busy={locked}
    title={name||t.local} subtitle={city||country}>
    <div className="gs-local">
      <div className="gs-progress">
        {reviewing?<button type="button" disabled={locked} onClick={()=>onReview(false)}><ArrowLeft size={17}/>{t.back}</button>
          :<strong>{t.localQuestions}</strong>}
        <div aria-hidden="true">{[1,2,3,4].map(n=><i key={n} data-done={progress>=n}/>)}</div>
      </div>
      <h1 ref={heading} tabIndex={-1}>{reviewing?t.review:t.shop}</h1>
      {reviewing?<div aria-busy={saving}>
        <div className="gs-proof">
          <strong>{name}</strong>
          <span><MapPin size={15}/>{city}</span>
          <p>{offer}</p>
        </div>
        <div className="gs-local-fields">
          {['category','country'].map(field=><label key={field}>{t[field]}
            <input required disabled={locked} maxLength={field==='country'?80:180}
              value={business[field]} onChange={e=>onChange({[field]:e.target.value})}/>
          </label>)}
        </div>
        <p className="gs-private"><LockKeyhole size={16}/>{t.checkProfile}</p>
        {(error||blocked)&&<p role="alert">{t[error]||t.fixDetails}</p>}
        {status==='unverified'||error==='expired'
          ?<button className="gs-primary" type="button" onClick={openDashboard}>{t.dashboard}</button>
          :<button type="button" className="gs-primary" disabled={saving||blocked} onClick={onConfirm}>
            {saving?t.loading:status==='created'?t.retryPreferences:t.confirm}<ArrowRight size={18}/>
          </button>}
      </div>:<ShopChat draft={draft} t={t} update={answer} session={session}/>}
      {!locked&&<div className="gs-footer">
        <button type="button" onClick={()=>onManual(1)}><MapPinned size={17}/>{t.moreSetup}</button>
        <button type="button" onClick={()=>onManual(0)}>{t.differentSetup}</button>
      </div>}
    </div>
  </SetupFrame>
}
