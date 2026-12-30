import {randomBytes} from 'node:crypto'
import {MfaChallenge,MfaAttempt} from '../models/Mfa.js'
import {challengeHash} from './mfaCrypto.js'
export function versionFilter(version){return version?version:{$in:[0,null]}}
export async function issueMfaChallenge(user,workspaceId,{session,linkSubject}={}){
  const raw=randomBytes(32).toString('hex')
  await MfaChallenge.create([{_id:challengeHash(raw),userId:user._id,workspaceId,version:user.tokenVersion||0,
    expires:new Date(Date.now()+300000),attempts:0,...(linkSubject?{linkSubject}:{})}],{session})
  return {mfaRequired:true,challenge:raw}
}
export async function reserveMfaAttempt(userId){
  const now=Date.now(),bucket=Math.floor(now/600000)
  try{
    const result=await MfaAttempt.findOneAndUpdate({_id:String(userId)+':'+bucket,attempts:{$lt:10}},
       {$inc:{attempts:1},$setOnInsert:{expires:new Date((bucket+2)*600000)}},{upsert:true,returnDocument:'after'})
    return Boolean(result)
  }catch(e){if(e.code===11000)return false;throw e}
}
