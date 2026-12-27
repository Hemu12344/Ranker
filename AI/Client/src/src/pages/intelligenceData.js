import { useEffect, useState } from 'react'
import api from '../services/api'
export const errorText = err => err.response?.data?.message || err.message || 'Request failed.'
export const fmtDate = value => value ? new Date(value).toLocaleString('en-IN') : '—'
export function useBusinesses() {
  const [businesses,setBusinesses]=useState([])
  const [businessId,setBusinessId]=useState('')
  const [error,setError]=useState('')
  const [loading,setLoading]=useState(true)
  useEffect(()=>{
    let active=true
    api.get('/businesses',{params:{status:'active',limit:100}}).then(r=>{if(active){setBusinesses(r.data.data||[]);setBusinessId(r.data.data?.[0]?._id||'')}}).catch(e=>active&&setError(errorText(e))).finally(()=>active&&setLoading(false))
    return ()=>{active=false}
  },[])
  return {businesses,businessId,setBusinessId,error,loading}
}
