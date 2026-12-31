import Audit from '../src/models/PlatformAudit.js'
// Install in the private loopback registration rehearsal only. Receipts never
// leave this process and cannot create a production verification record.
export function installBusinessSandbox(app){
  if(process.env.NODE_ENV!=='test')throw Error('Isolated tests only')
  const records=new Map()
  const key=s=>JSON.stringify([s.workspace,s.business,s.owner])
  app.locals.simulateBusinessCheck=async(scope,scenario)=>{
    await Audit.create({workspace:scope.workspace,actor:scope.owner,action:'sandbox_business_'+scenario,
      reason:'Synthetic verification rehearsal',after:{business:scope.business}})
    if(scenario==='revoke')return records.delete(key(scope))
    records.set(key(scope),{...scope,udyam:true,aadhaar:true,gst:scenario==='complete',
      expiresAt:Date.now()+(scenario==='expire'?-1:300000)})
  }
  app.locals.pilotVerification=async scope=>records.get(key(scope))
}
