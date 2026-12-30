import mongoose from 'mongoose'
import {randomBytes} from 'node:crypto'
import User from '../models/user.js'
import Workspace from '../models/workspace.js'
import {MfaChallenge} from '../models/Mfa.js'
import {createToken} from './auth.controller.js'
import {generateSeed,encryptSeed,decryptSeed,matchStep,makeRecovery,recoveryHash,challengeHash,recentAuth} from '../services/mfaCrypto.js'
import {versionFilter,reserveMfaAttempt} from '../services/mfaSession.js'

const noStore=res=>res.set('Cache-Control','no-store')
const identity=req=>({_id:req.user._id,status:'active',tokenVersion:versionFilter(req.user.tokenVersion)})
const recent=(req,res)=>recentAuth(req.authTime)||(res.status(403).json({message:'For security, sign out and sign in again, then return here within 10 minutes.',code:'RECENT_LOGIN_REQUIRED'}),false)
const changed=res=>res.status(409).json({message:'Account or setup changed. Sign in again and retry.'})
const invalid=res=>res.status(400).json({message:'Invalid, used or expired code. Try a new code or sign in again.'})
const limited=res=>res.status(429).json({message:'Too many verification attempts. Try again in 10 minutes.'})
function responseToken(req,user,proof){return createToken(user,req.workspaceId,{mfaVerified:proof,authTime:req.authTime})}
export async function mfaStatus(req,res){
  noStore(res)
  const user=await User.findById(req.user._id).select('+mfaRecovery')
  res.json({enabled:Boolean(user?.mfaEnabled),remainingRecoveryCodes:user?.mfaRecovery?.length||0,recent:recentAuth(req.authTime)})
}
export async function setupMfa(req,res){
  noStore(res);if(!recent(req,res))return
  if(req.user.mfaEnabled)return changed(res)
  const seed=generateSeed(), id=randomBytes(16).toString('hex')
  const result=await User.updateOne({...identity(req),mfaEnabled:{$ne:true}},{$set:{mfaSetup:{id,secret:encryptSeed(seed,req.user._id),expires:new Date(Date.now()+600000)}}})
  if(!result.matchedCount)return changed(res)
  const label=encodeURIComponent('Grovaya:'+req.user.email)
  res.json({id,secret:seed,uri:'otpauth://totp/'+label+'?secret='+seed+'&issuer=Grovaya&algorithm=SHA1&digits=6&period=30'})
}
export async function confirmMfa(req,res){
  noStore(res);if(!recent(req,res))return
  if(!await reserveMfaAttempt(req.user._id))return limited(res)
  const {id,code}=req.body||{}
  if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id))return invalid(res)
  const filter={...identity(req),mfaEnabled:{$ne:true},'mfaSetup.id':id,'mfaSetup.expires':{$gt:new Date()}}
  const user=await User.findOne(filter).select('+mfaSetup')
  if(!user)return changed(res)
  const step=matchStep(decryptSeed(user.mfaSetup.secret,user._id),code)
  if(step===null)return invalid(res)
  const {codes,hashes}=makeRecovery(user._id)
  const updated=await User.findOneAndUpdate(filter,{$set:{mfaEnabled:true,mfaSecret:user.mfaSetup.secret,mfaLastStep:step,mfaRecovery:hashes},$unset:{mfaSetup:1},$inc:{tokenVersion:1}},{returnDocument:'after'})
  if(!updated)return changed(res)
  res.json({token:responseToken(req,updated,true),codes})
}
export async function disableMfa(req,res){
  noStore(res);if(!recent(req,res))return
  if(!req.mfaVerified||!req.user.mfaEnabled)return changed(res)
  const updated=await User.findOneAndUpdate({...identity(req),mfaEnabled:true},{$set:{mfaEnabled:false},$unset:{mfaSecret:1,mfaLastStep:1,mfaRecovery:1,mfaSetup:1},$inc:{tokenVersion:1}},{returnDocument:'after'})
  if(!updated)return changed(res)
  res.json({token:responseToken(req,updated,false)})
}
export async function renewRecovery(req,res){
  noStore(res);if(!recent(req,res))return
  if(!req.mfaVerified||!req.user.mfaEnabled)return changed(res)
  const {codes,hashes}=makeRecovery(req.user._id)
  const updated=await User.findOneAndUpdate({...identity(req),mfaEnabled:true},{$set:{mfaRecovery:hashes},$inc:{tokenVersion:1}},{returnDocument:'after'})
  if(!updated)return changed(res)
  res.json({token:responseToken(req,updated,true),codes})
}
export async function verifyMfa(req,res){
  noStore(res)
  const {challenge,code}=req.body||{}
  if(typeof challenge!=='string'||!(/^[a-f0-9]{64}$/).test(challenge)||typeof code!=='string'||code.length>32)return invalid(res)
  const filter={_id:challengeHash(challenge),expires:{$gt:new Date()},attempts:{$lt:5}}
  const attempt=await MfaChallenge.findOneAndUpdate(filter,{$inc:{attempts:1}},{returnDocument:'after'})
  if(!attempt)return invalid(res)
  if(!await reserveMfaAttempt(attempt.userId))return limited(res)
  const token=await mongoose.connection.transaction(async session=>{
    const active=await MfaChallenge.findOne({_id:attempt._id,expires:{$gt:new Date()}}).session(session)
    if(!active)return null
    const filter={_id:active.userId,status:'active',mfaEnabled:true,tokenVersion:versionFilter(active.version),memberships:{$elemMatch:{workspace:active.workspaceId,status:'active'}}}
    const user=await User.findOne(filter).select('+mfaSecret +mfaLastStep +mfaRecovery +googleSubject').session(session)
    if(!user||!await Workspace.exists({_id:active.workspaceId,status:'active'}).session(session))return null
    const update={$set:{lastLoginAt:new Date()}}
    if(active.linkSubject){
      if(user.googleSubject&&user.googleSubject!==active.linkSubject)return null
      filter.$or=[{googleSubject:{$exists:false}},{googleSubject:active.linkSubject}]
      update.$set.googleSubject=active.linkSubject
    }
    const recovery=code.replace(/[-\s]/g,'').toUpperCase()
    if(/^[A-Z2-7]{16}$/.test(recovery)){
      const hash=recoveryHash(user._id,recovery)
      if(!user.mfaRecovery?.includes(hash))return null
      filter.mfaRecovery=hash;update.$pull={mfaRecovery:hash}
    }else{
      const step=matchStep(decryptSeed(user.mfaSecret,user._id),code,user.mfaLastStep??-1)
      if(step===null)return null
      filter.mfaLastStep={$lt:step};update.$set.mfaLastStep=step
    }
    const updated=await User.findOneAndUpdate(filter,update,{returnDocument:'after',session})
    if(!updated)return null
    if(!await MfaChallenge.findOneAndDelete({_id:active._id},{session}))throw Error('MFA challenge already consumed')
    return createToken(updated,active.workspaceId,{mfaVerified:true})
  })
  if(!token)return invalid(res)
  res.json({data:{token}})
}
