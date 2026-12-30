import './setupLayout.css'
import {useState} from 'react'
import {MapPin,Search} from 'lucide-react'
import api from '../services/api'

export default function BusinessLookup({business,setBusiness}){
 const [query,setQuery]=useState(business.name)
 const [location,setLocation]=useState(business.city)
 const [rows,setRows]=useState([])
 const [busy,setBusy]=useState(false)
 const [notice,setNotice]=useState('')
 async function search(){
  if(busy)return
  setBusy(true);setRows([]);setNotice('')
  try{
   const {data}=await api.post('/businesses/places',{query,location})
   setRows(data.data)
   if(!data.data.length)setNotice('No matches. Try a nearby area or fill in the form below.')
  }catch(error){setNotice(error.response?.data?.message||'Search unavailable. Enter your details below.')}
  finally{setBusy(false)}
 }
 function select(row){
  const values=Object.fromEntries(Object.entries(row).filter(([,v])=>typeof v==='string'&&v.trim()))
  if(business.googlePlaceId&&business.googlePlaceId!==row.googlePlaceId){
   for(const field of ['name','category','address','city','state','country','postalCode','area','phone','website','googleBusinessUrl','hours'])
    values[field]??=''
  }
  const conflicts=Object.keys(values).filter(k=>business[k]&&business[k]!==values[k]&&k!=='googlePlaceId')
  if(conflicts.length&&!confirm('Replace these fields with the selected listing? '+conflicts.join(', ')))return
  setBusiness(old=>({...old,...values}))
  setRows([]);setNotice('Details filled from Google Maps. Check the branch, contact number and address before saving.')
 }
 return <section className="listing-search">
  <strong>Find your business on Google Maps</strong>
  <p>Search by name and location or enter your details below.</p>
  <div className="listing-fields">
   {[[query,setQuery,'Business or shop name'],[location,setLocation,'City, area or PIN code']].map(([value,update,label])=><label key={label}>{label}<input disabled={busy} value={value} maxLength={140} onChange={e=>{update(e.target.value);setRows([]);setNotice('')}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();search()}}}/></label>)}
   <button type="button" disabled={busy||query.trim().length<2||location.trim().length<2} onClick={search}><Search size={16}/>{busy?'Searching…':'Search'}</button>
  </div>
  {rows.map(row=><button type="button" className="listing-option" key={row.googlePlaceId} onClick={()=>select(row)}><MapPin size={18}/><span><b>{row.name}</b><small>{row.address}</small></span>Use details</button>)}
  {rows.length>0&&<small>Google Maps</small>}
  <p role="status">{notice}</p>
 </section>
}
