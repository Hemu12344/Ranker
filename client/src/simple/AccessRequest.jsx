import {useState} from 'react'
import {useAuth} from '../src/context/authState'
import api from '../src/services/api'
import {labels} from './copy.mjs'

export default function AccessRequest({language,access}) {
  const {refreshUser}=useAuth()
  const t=labels(language)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const [session]=useState(()=>localStorage.getItem('rankai_token'))
  async function update(request) {
    if (busy || (request && !confirm(t.askConfirm))) return
    setBusy(true)
    setError(false)
    try {
      if(request) await api.post('/experience/advanced-request',{revision:access.revision},{expectedSession:session})
      await refreshUser()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  const canAsk=['locked','revoked','declined'].includes(access.status)
  return <section className="gs-access surfaceV">
    <h2>{t.advanced}</h2>
    <p>{t[access.status]}</p>
    {error&&<p role="alert">{t.requestFailed}</p>}
    {canAsk&&<button type="button" className="primary-button" disabled={busy} onClick={()=>update(true)}>{t.ask}</button>}
    <button type="button" className="secondary-button" disabled={busy} onClick={()=>update(false)}>{busy?t.loading:t.refresh}</button>
  </section>
}
