import {mobilePilot} from '../config/mobileSignup.js'
import Business from '../models/Business.js'
import {enrolled} from '../config/merchantPilot.js'

export const checks=['udyam','aadhaar','gst']

// Hosting policy for this product cohort. No identifiers, scans, user-supplied
// declarations, registration flags or raw provider responses are accepted.
export function managedScope(req) {
  return Boolean(req.workspace?.guidedStart==='local' || req.workspace?.mobileLocal || (req.localShop &&
    (mobilePilot() || enrolled(req.workspaceId,process.env.MANAGED_VERIFICATION_WORKSPACES))))
}

export async function pendingChecks(req) {
  if(!managedScope(req))return []
  const verify=req.app?.locals?.pilotVerification
  // Only a private fixture may provide evidence in this batch. A production
  // provider needs a reviewed, revocable adapter. Until then keep drafts private.
  if(process.env.NODE_ENV!=='test'||typeof verify!=='function'||!req.localShop)return [...checks]
  try{
    const shop=await Business.findOne({_id:req.pageScope.businessId,workspaceId:req.workspaceId,isActive:true}).select("name").lean()
    const scope={workspace:String(req.workspaceId),business:String(req.pageScope.businessId),
      owner:String(req.workspace.owner),name:shop?.name}
    const receipt=await verify({...scope})
    if(!receipt || !scope.name || !Number.isSafeInteger(receipt.expiresAt) || receipt.expiresAt<=Date.now() ||
      !Object.keys(scope).every(key=>receipt[key]===scope[key]))return [...checks]
    return checks.filter(key=>receipt[key]!==true)
  }catch{return [...checks]}
}

export function rejectLaunch(res,pending){
  return res.status(409).json({code:'MANAGED_VERIFICATION_REQUIRED',pending})
}

// An isolated test process injects a synthetic issuer. No form accepts identity
// numbers, uploads or proof flags. There is no sandbox issuer in a public build.
export const rehearsalAvailable=req=>process.env.NODE_ENV==='test'&&req.workspaceRole==='owner'&&
  req.localShop&&managedScope(req)&&String(req.workspace.owner)===String(req.user._id)&&
  typeof req.app?.locals?.simulateBusinessCheck==='function'
export async function simulateCheck(req,res){
  if(!rehearsalAvailable(req))return res.sendStatus(404)
  if(!req.body||Object.keys(req.body).length!==1||!['complete','reject','expire','revoke'].includes(req.body.scenario))
    return res.sendStatus(400)
  const shop=await Business.findOne({_id:req.pageScope.businessId,workspaceId:req.workspaceId,isActive:true}).select('name').lean()
  if(!shop)return res.sendStatus(404)
  const scope={workspace:String(req.workspaceId),business:String(req.pageScope.businessId),
    owner:String(req.workspace.owner),name:shop.name}
  await req.app.locals.simulateBusinessCheck(scope,req.body.scenario)
  res.json({pending:await pendingChecks(req),testOnly:true})
}
