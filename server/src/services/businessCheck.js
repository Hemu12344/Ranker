import Business from '../models/Business.js'
import mongoose from 'mongoose'

const canonical = name => typeof name === 'string' ? name.trim().toLowerCase().replace(/\s+/g,' ') : ''
const unavailable = {error:'GST lookup unavailable. Retry later or finish registration without a GSTIN.',status:503}

export async function checkRegistration(name, gstin, env=process.env, request=fetch) {
 const id = typeof gstin === 'string' ? gstin.trim().toUpperCase() : ''
 if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(id))
  return {error:'Enter a valid 15-character GSTIN.',status:400}
 if (!env.CASHFREE_VERIFICATION_ID || !env.CASHFREE_VERIFICATION_SECRET) return unavailable
 try {
  const response = await request('https://api.cashfree.com/verification/gstin',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
   headers:{'Content-Type':'application/json','x-client-id':env.CASHFREE_VERIFICATION_ID,
    'x-client-secret':env.CASHFREE_VERIFICATION_SECRET},
   body:JSON.stringify({GSTIN:id})
  })
  if (!response.ok) return unavailable
  const record = await response.json()
  if (record.gst_in !== id || record.valid !== true || canonical(record.gst_in_status) !== 'active')
   return {error:'Could not confirm active GST registration. Check your GSTIN.',status:422}
  if (!canonical(name) || ![record.legal_name_of_business,record.trade_name_of_business].some(n=>canonical(n)===canonical(name)))
   return {error:'Business name must match the GST legal or trade name.',status:422}
  return {kind:'gst',suffix:id.slice(-4)}
 } catch {return unavailable}
}

export function proof(result,name,user) {
 return {...result,name,actor:user._id,checkedAt:new Date()}
}
export function hasRegistration({workspaceId,businessId}) {
 return Business.exists({_id:businessId,workspaceId,isActive:true,
  'registration.kind':{$in:['gst','declared']},$expr:{$eq:['$registration.name','$name']}})
}
export async function registerForWebsite(req,res) {
 const {_id:actor}=req.user
 const filter={_id:req.params.businessId,workspaceId:req.workspaceId,isActive:true}
 if(!mongoose.isObjectIdOrHexString(filter._id))return res.sendStatus(400)
 const business=await Business.findOne(filter).select('name').lean()
 if(!business)return res.sendStatus(404)
 const result=req.body?.unregistered===true&&!req.body.gstin ? {kind:'declared'} :
  await checkRegistration(business.name,req.body?.gstin)
 if(result.error)return res.status(result.status).json({message:result.error})
 const saved=await Business.updateOne({...filter,name:business.name},
  {$set:{registration:proof(result,business.name,{_id:actor})}})
 if(!saved.matchedCount)return res.status(409).json({message:'Business changed. Reload and try again.'})
 res.json({kind:result.kind})
}
