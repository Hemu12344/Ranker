import {z} from 'zod'
import {adaptiveEntryEnabled,simpleSetupEnabled} from './simpleSetup.js'

const choice=z.object({
  intent:z.enum(['local','web','team']),
  language:z.enum(['en','hi','hinglish']),
}).strict()

// Only on creation. No changes to existing users signing in, linking Google or joining a team.
export function registrationFields(input,env=process.env){
  if(input===undefined)return {}
  const parsed=choice.safeParse(input)
  if(!parsed.success||env.GUIDED_REGISTRATION==='false')return null
  return {guidedStart:parsed.data.intent,guidedLanguage:parsed.data.language}
}

export function ownerMembership(workspace){
  const member={workspace:workspace._id,role:'owner',status:'active'}
  if(workspace.guidedStart==='local'){
    member.advancedDashboard={status:'locked',revision:0,changedAt:new Date()}
  }
  return member
}

// A new guided workspace gets its own setup flow. Paid tools, AI, test
// providers and launch pilots still require their separate enrollments.
export function setupAllowed(req,professional=false){
  const {workspace,workspaceId,user}=req
  if(!workspace?.guidedStart){
    return professional?adaptiveEntryEnabled(workspaceId):simpleSetupEnabled(workspaceId)
  }
  if(req.workspaceRole!=='owner'||!user?._id||String(user._id)!==String(workspace.owner)||
    String(workspaceId)!==String(workspace._id))return false
  return professional?['web','team'].includes(workspace.guidedStart):workspace.guidedStart==='local'
}
