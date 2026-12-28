import { WhatsAppConnection, WhatsAppSignupState } from '../models/WhatsAppConnection.js'
import { forBusiness, forSender } from './whatsappPilot.js'
import { signupConfig, bindingFor, openToken, sealToken, newState, hashState, exchangeSignup, subscribeAccount, registerPhone } from './whatsappSignup.js'

const scope=(workspaceId,businessId)=>({workspaceId,businessId})
function resolveRecord(record,config){
 if(!record||!config||record.status!=='active'||(record.expiresAt&&+record.expiresAt<=Date.now()))return null
 const c={workspaceId:String(record.workspaceId),businessId:String(record.businessId),wabaId:record.wabaId,phoneNumberId:record.phoneNumberId}
 try{return {...c,binding:bindingFor(c),accessToken:openToken(record.encryptedToken,c,config.key),kind:'embedded',connectionId:String(record._id)}}catch{return null}
}
// Pilot bindings always win. Never resolve a second scope for a reserved sender.
export async function businessConnection(pilot,workspaceId,businessId){
 if(!pilot)return null
 const existing=forBusiness(pilot,workspaceId,businessId)
 if(existing)return {...existing,kind:'pilot'}
 const config=signupConfig();if(!config)return null
 const r=await WhatsAppConnection.findOne(scope(workspaceId,businessId)).select('+encryptedToken').lean()
 if(pilot.connections.some(x=>x.phoneNumberId===r?.phoneNumberId))return null
 return resolveRecord(r,config)
}
export async function senderConnection(pilot,wabaId,phoneNumberId){
 if(!pilot)return null
 if(pilot.connections.some(x=>x.phoneNumberId===phoneNumberId))return forSender(pilot,wabaId,phoneNumberId)||null
 const config=signupConfig();if(!config)return null
 const r=await WhatsAppConnection.findOne({wabaId,phoneNumberId}).select('+encryptedToken').lean()
 if(r&&forBusiness(pilot,r.workspaceId,r.businessId))return null
 return resolveRecord(r,config)
}
export async function beginSignup(workspaceId,businessId,userId){
 const state=newState()
 await WhatsAppSignupState.create({...scope(workspaceId,businessId),userId,hash:hashState(state),expiresAt:new Date(Date.now()+15*60*1000)})
 return state
}
export async function completeSignup({pilot,config,workspaceId,businessId,userId,state,code,wabaId,phoneNumberId,pin}){
 const key=scope(workspaceId,businessId)
 const attempt=await WhatsAppSignupState.findOneAndDelete({...key,userId,hash:hashState(state),expiresAt:{$gt:new Date()}})
 if(!attempt)throw Error('Signup expired or already used. Start a new connection.')
 if(forBusiness(pilot,workspaceId,businessId)||pilot.connections.some(x=>x.phoneNumberId===phoneNumberId))throw Error('This business or phone already has a pilot connection.')
 if(await WhatsAppConnection.exists({$or:[key,{phoneNumberId}]}))throw Error('This business or phone is already connected or being configured.')
 const authorised=await exchangeSignup(config,code,wabaId,phoneNumberId)
 const c={workspaceId:String(workspaceId),businessId:String(businessId),wabaId,phoneNumberId,accessToken:authorised.token}
 let record
 try{record=await WhatsAppConnection.create({...key,wabaId,phoneNumberId,encryptedToken:sealToken(authorised.token,c,config.key),expiresAt:authorised.expiresAt,status:'connecting',createdBy:userId})}
 catch(e){if(e.code===11000)throw Error('This business or phone is already connected or being configured.');throw Error('Unable to safely reserve the connection.')}
 try{
  // Only standard onboarding with explicit new-number registration is supported in this release.
  await registerPhone(config,c,pin)
  await subscribeAccount(config,c)
  await WhatsAppConnection.updateOne({_id:record._id,...key,status:'connecting'},{$set:{status:'active'}})
 }catch{
  // Remove local access on partial failure; remote registration/subscription may already have occurred.
  await WhatsAppConnection.deleteOne({_id:record._id,...key,status:'connecting'})
  throw Error('Meta setup was not confirmed. Check the number and registration in WhatsApp Manager before reconnecting.')
 }
 return {displayNumber:authorised.displayNumber,verifiedName:authorised.verifiedName}
}
