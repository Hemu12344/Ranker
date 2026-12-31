import {enrollSignup} from '../services/registrationChecks.js'
import crypto from 'node:crypto'
import {createToken} from './auth.controller.js'
import mongoose from 'mongoose'
import WorkspaceInvitation from '../models/Workspaceinvitation.js'
import User from '../models/user.js'
import Workspace from '../models/workspace.js'
const fail=(status,message)=>Object.assign(new Error(message),{status})
const findInvitation=async(token,session)=>{
  if(typeof token!=='string'||! /^[a-f0-9]{64}$/.test(token)) throw fail(404,'Invitation is invalid, expired, revoked or already used.')
  const query=WorkspaceInvitation.findOne({tokenHash:crypto.createHash('sha256').update(token).digest('hex'),status:'pending',expiresAt:{$gt:new Date()}})
  if(session) query.session(session)
  const invitation=await query
  if(!invitation) throw fail(404,'Invitation is invalid, expired, revoked or already used.')
  const workspace=await Workspace.findOne({_id:invitation.workspace,status:'active'}).session(session||null)
  if(!workspace) throw fail(403,'Workspace is unavailable.')
  return {invitation,workspace}
}
const payload=(user,workspace,role,proof)=>{
  const secret=process.env.JWT_SECRET
  if(!secret||secret.length<32) throw fail(500,'Server authentication is not configured.')
  return {
    token:createToken(user,workspace._id,proof),
    user:{id:user._id,name:user.name,email:user.email,platformRole:user.platformRole,workspaceRole:role},
    workspace:{id:workspace._id,name:workspace.name,plan:workspace.plan,status:workspace.status,trialStartsAt:workspace.trialStartsAt,trialEndsAt:workspace.trialEndsAt,paidEndsAt:workspace.paidEndsAt},
  }
}
export const validateWorkspaceInvitation=async(req,res)=>{
  res.set('Cache-Control','no-store')
  const {invitation,workspace}=await findInvitation(req.body?.token||req.query.token)
  res.json({success:true,data:{email:invitation.email,role:invitation.role,workspaceName:workspace.name,expiresAt:invitation.expiresAt}})
}
const consume=async(req,res,mode)=>{
  const {token,name,password}=req.body||{}
  if(mode==='register'&&(typeof name!=='string'||name.trim().length<2||name.trim().length>100||typeof password!=='string'||password.length<8||Buffer.byteLength(password,'utf8')>72)) throw fail(400,'Provide a valid name and password (8 characters minimum, 72 UTF-8 bytes maximum).')
  if(mode==='login'&&(typeof password!=='string'||!password||Buffer.byteLength(password,'utf8')>72)) throw fail(401,'Invalid credentials.')
  let response
  try {
    await mongoose.connection.transaction(async session=>{
      const {invitation,workspace}=await findInvitation(token,session)
      let user=await User.findOne({email:invitation.email}).select('+password').session(session)
      if(mode==='register'){
        if(user) throw fail(409,'Account already exists. Choose sign in and join.')
        user=new User({name:name.trim(),email:invitation.email,password,emailVerified:true,memberships:[]})
        await enrollSignup(req,user,workspace,session)
      }else{
        if(!user||user.status!=='active') throw fail(403,'Account is unavailable.')
        if(mode==='authenticated'&&String(req.user._id)!==String(user._id)) throw fail(403,'Sign in with the invited email.')
        if(mode==='login'&&!(await user.comparePassword(password))) throw fail(401,'Invalid credentials.')
        if(mode==='login'&&user.mfaEnabled)throw fail(409,'Sign in through Grovaya login with your authenticator, then reopen this invitation and accept it.')
        if(mode==='authenticated'&&((req.user.tokenVersion||0)!==(user.tokenVersion||0)||(user.mfaEnabled&&!req.mfaVerified)))throw fail(401,'Session changed. Sign in again.')
      }
      const membership=user.memberships.find(item=>String(item.workspace)===String(workspace._id))
      if(membership?.status==='suspended') throw fail(403,'Membership is suspended. Contact the workspace owner.')
      if(membership?.status==='active') throw fail(409,'Already a member of this workspace. Switch workspaces after signing in.')
      if(membership){membership.role=invitation.role;membership.status='active'}else user.memberships.push({workspace:workspace._id,role:invitation.role,status:'active'})
      if(!user.emailVerified)user.tokenVersion=(user.tokenVersion||0)+1
      user.emailVerified=true
      await user.save({session})
      const claimed=await WorkspaceInvitation.updateOne({_id:invitation._id,status:'pending',expiresAt:{$gt:new Date()}},{$set:{status:'accepted',acceptedBy:user._id,acceptedAt:new Date()}},{session})
      if(!claimed.modifiedCount) throw fail(409,'Invitation is no longer available.')
      response=payload(user,workspace,invitation.role,mode==='authenticated'?{mfaVerified:req.mfaVerified,authTime:req.authTime??null}:undefined)
    })
  }catch(error){if(error.code===11000) throw fail(409,'An account or membership already exists. Please sign in.');throw error}
  res.status(mode==='register'?201:200).json({success:true,data:response,message:'Workspace joined successfully.'})
}
export const registerWithWorkspaceInvitation=(req,res)=>consume(req,res,'register')
export const acceptWorkspaceInvitation=(req,res)=>consume(req,res,'authenticated')
export const loginWithWorkspaceInvitation=(req,res)=>consume(req,res,'login')

