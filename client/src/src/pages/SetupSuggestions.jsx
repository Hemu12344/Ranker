import {useState} from 'react'
const examples={
  Restaurant:['Dine-in','Takeaway','Home delivery'],
  Gym:['Personal training','Strength training','Group classes'],
  Clinic:['Consultation','Follow-up appointment'],
  'Coaching centre':['Trial class','Exam preparation','Doubt sessions'],
  Hotel:['Room booking','Breakfast','Airport transfer'],
  'Real estate':['Property viewing','Rental assistance'],
}
export default function SetupSuggestions({business,setBusiness}){
  const [presence,select]=useState('')
  const category=business.category?.trim().toLowerCase()||''
  const choices=Object.keys(examples).filter(k=>k.toLowerCase().includes(category))
  const services=examples[choices.find(k=>k.toLowerCase()===category)]||[]
  const add=service=>setBusiness(b=>{
    const list=Array.isArray(b.services)?b.services:String(b.services||'').split(',').map(v=>v.trim()).filter(Boolean)
    if(list.some(v=>v.toLowerCase()===service.toLowerCase()))return b
    const next=[...list,service]
    return {...b,services:Array.isArray(b.services)?next:next.join(', ')}
  })
  return <section className="ri-panel">
    <h3>Business setup</h3>
    <p>Pick a category or type your own in the category field.</p>
    <div className="ri-row">{choices.map(k=><button type="button" className="secondary-button" key={k} onClick={()=>setBusiness(b=>({...b,category:k}))}>{k}</button>)}</div>
    {!!services.length&&<><p>Add only services you offer</p><div className="ri-row">{services.map(k=><button type="button" className="secondary-button" key={k} onClick={()=>add(k)}>+ {k}</button>)}</div></>}
    <label>Where can customers find you online?
      <select value={presence} onChange={e=>select(e.target.value)}>
        <option value="">Choose an option</option><option value="none">Nowhere yet</option><option value="profile">Listing or social profile only</option><option value="web">Website</option><option value="unknown">Unsure</option>
      </select>
    </label>
    <p aria-live="polite">{({
      none:'Start with your service area, hours, contact and one offer. Prepare a page, share it with customers and count enquiries each week.',
      profile:'Confirm your listing details, add a contact link and track enquiries before launching a website.',
      web:'Add your website URL for an audit. Compare search visibility and enquiries after each change.',
      unknown:'Check your business name and city with the owner before claiming a listing.'
    })[presence]}</p>
  </section>
}
