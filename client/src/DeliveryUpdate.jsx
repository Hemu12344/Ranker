import {useEffect,useState} from 'react'
import {Clock3,MapPin,Navigation} from 'lucide-react'
import api from './src/services/api'
import './deliveryUpdate.css'

const time=value=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(value))
const coarse=n=>Math.round(n*100)/100
export function DeliveryEditor({order,path,reload}) {
  const [minutes,setMinutes]=useState('30')
  const [area,setArea]=useState(null)
  const [busy,setBusy]=useState(false)
  const [message,say]=useState('')
  const [session]=useState(()=>localStorage.getItem('rankai_token'))
  function locate(){
    if(!navigator.geolocation)return say('Location unavailable. You can share just the time.')
    if(!confirm('Only use this device if it is with the order and you have permission. Read its approximate location once for review?'))return
    setBusy(true)
    say('')
    navigator.geolocation.getCurrentPosition(({coords})=>{
      setArea({lat:coarse(coords.latitude),lng:coarse(coords.longitude)})
      setBusy(false)
    },()=>{say('Location unavailable. You can still send just the time.');setBusy(false)},
    {enableHighAccuracy:false,maximumAge:0,timeout:12000})
  }
  async function submit(action){
    const remove=action==='remove'
    const text=remove?'Withdraw the update from new tracking requests?':
      'Share an estimated '+minutes+' minutes'+(area?' and the approximate area shown':' without a location')+' with this buyer? This replaces the previous update.'
    if(busy||!confirm(text))return
    setBusy(true)
    say('')
    try{
      const body={action,approved:true,version:order.deliveryVersion||0}
      if(!remove)Object.assign(body,{minutes:Number(minutes),...(area?{area}:{})})
      await api.post(path+'/orders/'+order._id+'/delivery-update',body,{expectedSession:session})
      setArea(null)
      say(remove?'Update withdrawn.':'Delivery estimate shared.')
      reload()
    }catch(err){say(err.response?.data?.message||'Could not update delivery. Check the order and retry.')}
    finally{setBusy(false)}
  }
  const shared=!!order.deliverySharedUntil
  return <details className="delivery-editor">
    <summary><Clock3 size={17}/> {shared?'Manage delivery update':'Send an arrival estimate'}</summary>
    {shared&&<p>Last update expires {time(order.deliverySharedUntil)} or at delivery.</p>}
    <label>Estimated arrival from now<select value={minutes} disabled={busy} onChange={e=>setMinutes(e.target.value)}>
      {[5,10,15,20,30,45,60,90,120,180].map(m=><option value={m} key={m}>{m} minutes</option>)}
    </select></label>
    <p>Only add a location if this device is travelling with the order. The buyer can see the approximate area until expiry or completion.</p>
    {area?<><strong>{area.lat.toFixed(2)}, {area.lng.toFixed(2)} · approximate</strong>
      <button type="button" disabled={busy} onClick={()=>setArea(null)}>Remove location</button></>:
      <button type="button" disabled={busy} onClick={locate}>Add this device’s area</button>}
    <button type="button" disabled={busy} onClick={()=>submit('share')}>{busy?'Please wait…':'Review & share update'}</button>
    {shared&&<button type="button" disabled={busy} onClick={()=>submit('remove')}>Withdraw update</button>}
    {message&&<p role="status">{message}</p>}
  </details>
}

export function DeliveryNotice({update}) {
  const [open,show]=useState(false)
  const [now,tick]=useState(()=>Date.now())
  useEffect(()=>{
    const timer=setInterval(()=>tick(Date.now()),15000)
    return ()=>clearInterval(timer)
  },[])
  const {sharedAt,arrivesAt,area,expiresAt}=update
  if(now>=Date.parse(expiresAt))return <p>Update expired. Find your order again for the latest information.</p>
  const url=area&&'https://www.openstreetmap.org/export/embed.html?'+new URLSearchParams({
    bbox:[area.lng-.025,area.lat-.018,area.lng+.025,area.lat+.018].map(n=>n.toFixed(3)).join(','),
    layer:'mapnik',marker:[area.lat,area.lng].join(',')
  })
  return <section className="delivery-notice">
    <span><Navigation size={16}/> Merchant update</span>
    <h4>{now>Date.parse(arrivesAt)?'Estimate passed · check for an update':'Expected by '+time(arrivesAt)}</h4>
    <p>Shared {time(sharedAt)}. Find your order again to refresh.</p>
    {area&&<>
      <p>Last shared area, not live GPS. Opening the map shares this approximate area and your IP with OpenStreetMap.</p>
      {open?<><iframe sandbox="allow-scripts" title="Approximate order location" src={url} referrerPolicy="no-referrer"/>
        <a href={'https://www.openstreetmap.org/?mlat='+area.lat+'&mlon='+area.lng+'#map=14/'+area.lat+'/'+area.lng}
          target="_blank" rel="noreferrer noopener">Open full map ↗</a>
        <button type="button" onClick={()=>show(false)}>Hide map</button></>:
        <button type="button" onClick={()=>show(true)}><MapPin size={16}/> Show last shared area</button>}
    </>}
  </section>
}
