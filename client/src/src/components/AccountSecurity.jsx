import {useEffect,useState} from 'react'
import {ShieldCheck,ImagePlus} from 'lucide-react'
import {useAuth} from '../context/authState'
import api from '../services/api'
import './accountSecurity.css'

function SetupQR({uri}){
  const [image,setImage]=useState('')
  useEffect(()=>{
    let active=true
    import('../../presenceQR/index.js').then(({default:QR})=>{
      const q=new QR(-1,0);q.addData(uri);q.make()
      const size=q.getModuleCount(),canvas=document.createElement('canvas')
      canvas.width=canvas.height=(size+8)*6
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.fillStyle='black'
      for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(q.isDark(y,x))ctx.fillRect((x+4)*6,(y+4)*6,6,6)
      if(active)setImage(canvas.toDataURL())
    }).catch(()=>{})
    return()=>{active=false}
  },[uri])
  return image?<img className="as-qr" src={image} alt="Scan this setup code in your authenticator app"/>:null
}
export function AccountSecurity(){
  const {refreshUser}=useAuth()
  const [status,setStatus]=useState(null),[setup,setSetup]=useState(null),[code,setCode]=useState('')
  const [codes,setCodes]=useState([]),[busy,setBusy]=useState(false),[note,setNote]=useState('')
  useEffect(()=>{
    let active=true
    api.get('/auth/mfa').then(({data})=>{if(active)setStatus(data)}).catch(e=>{if(active)setNote(e.response?.data?.message||'Could not load security status.')})
    return()=>{active=false}
  },[])
  async function action(path,body={}){
    setBusy(true);setNote('')
    try{
      const {data}=await api.post('/auth/mfa/'+path,body)
      if(path==='setup'){setSetup(data);setCode('');return}
      if(data.token){localStorage.setItem('rankai_token',data.token);await refreshUser()}
      setSetup(null);setCode('');setCodes(data.codes||[])
      setStatus((await api.get('/auth/mfa')).data)
      setNote(path==='disable'?'Two-step verification disabled.':'Your account security was updated. Other sessions were signed out.')
    }catch(e){setNote(e.response?.data?.message||'Could not update security. Please try again.')}
    finally{setBusy(false)}
  }
  const download=()=>{
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob(['Grovaya recovery codes (keep private; each code works once)\n'+codes.join('\n')],{type:'text/plain'}))
    link.href=url;link.download='grovaya-recovery-codes.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  return <section className="as-panel">
    <div className="as-row"><ShieldCheck size={22}/><div><h3>Two-step verification</h3><p>Protect email and Google sign-in with an authenticator app.</p></div>{status&&<b className={status.enabled?'as-active':'as-off'}>{status.enabled?'Enabled':'Off'}</b>}</div>
    {note&&<p role="status">{note}</p>}
    {status&&!status.recent&&<p>To make security changes, sign out, sign in again and return within 10 minutes.</p>}
    {status&&!status.enabled&&!setup&&<button className="settings-save-btn" type="button" disabled={busy||!status.recent} onClick={()=>action('setup')}>Set up authenticator</button>}
    {setup&&<form className="as-panel" onSubmit={e=>{e.preventDefault();action('confirm',{id:setup.id,code})}}>
      <p>Scan with Google Authenticator, Microsoft Authenticator or another TOTP app. On the same phone, enter the setup key manually as a time-based account.</p>
      <SetupQR uri={setup.uri}/>
      <code className="as-secret">{setup.secret}</code>
      <label className="settings-field">Six-digit code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value)}/></label>
      <div className="as-actions"><button className="settings-save-btn" disabled={busy||code.length!==6}>Enable 2FA</button><button type="button" disabled={busy} onClick={()=>{setSetup(null);setCode('')}}>Cancel</button></div>
    </form>}
    {status?.enabled&&<><p>{status.remainingRecoveryCodes} recovery codes available. Store them securely; each works once.</p><div className="as-actions">
      <button className="settings-save-btn" disabled={busy||!status.recent||codes.length>0} onClick={()=>{if(confirm('Replace all recovery codes and sign out other devices?'))action('recovery')}}>New recovery codes</button>
      <button type="button" disabled={busy||!status.recent||codes.length>0} onClick={()=>{if(confirm('Disable two-step verification and sign out other devices?'))action('disable')}}>Disable 2FA</button>
    </div></>}
    {codes.length>0&&<div className="as-recovery"><h4>Save your recovery codes now</h4><p>These codes will not be shown again. Keep them private and offline.</p><div className="as-code-grid">{codes.map(c=><code key={c}>{c}</code>)}</div><div className="as-actions"><button type="button" className="settings-save-btn" onClick={download}>Save codes</button><button type="button" onClick={()=>{if(confirm('Have you safely stored your recovery codes?'))setCodes([])}}>I saved them</button></div></div>}
  </section>
}
async function compress(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('Choose a JPG, PNG or WebP photo below 10 MB.')
  const url=URL.createObjectURL(file)
  try{
    const img=new Image();img.src=url;await img.decode()
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128
    const ctx=canvas.getContext('2d'),side=Math.min(img.naturalWidth,img.naturalHeight)
    ctx.fillStyle='white';ctx.fillRect(0,0,128,128);ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,128,128)
    for(const q of [.85,.65,.45,.25]){
      const photo=canvas.toDataURL('image/jpeg',q);if(photo.length<=16000)return photo
    }
    throw Error('Photo is too large. Choose another image.')
  }finally{URL.revokeObjectURL(url)}
}
export function AccountPhoto({business=false}){
  const {user,workspace,refreshUser}=useAuth()
  const [busy,setBusy]=useState(false),[note,setNote]=useState('')
  const photo=business?workspace?.brandPhoto:user?.avatar
  const allowed=!business||['owner','admin'].includes(user?.workspaceRole)
  async function save(file){
    setBusy(true);setNote('')
    try{
      const value=file?await compress(file):''
      await api.put('/auth/'+(business?'brand-photo':'avatar'),{photo:value})
      await refreshUser();setNote('Photo updated.')
    }catch(e){setNote(e.response?.data?.message||e.message||'Could not save photo.')}
    finally{setBusy(false)}
  }
  return <div className="as-panel">
    <div className="as-row">
      {photo?<img className="as-avatar" src={photo} alt={business?'Business photo':'Profile photo'}/>:<span className="as-avatar as-placeholder"><ImagePlus size={24}/></span>}
      <div><h3>{business?'Business photo':'Profile photo'}</h3><p>{allowed?'Choose a square image for your workspace.':'Only owners and admins can update this image.'}</p></div>
    </div>
    {allowed&&<div className="as-actions"><label className="settings-save-btn as-file">{busy?'Working…':'Choose photo'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)save(f)}}/></label>{photo&&<button type="button" disabled={busy} onClick={()=>save()}>Remove</button>}</div>}
    {note&&<p role="status">{note}</p>}
  </div>
}
