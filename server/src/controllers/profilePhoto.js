import User from '../models/user.js'
import Workspace from '../models/workspace.js'
import {versionFilter} from '../services/mfaSession.js'
export function validPhoto(value){
  if(value==='')return true
  if(typeof value!=='string'||value.length>16000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return false
  const encoded=value.slice(23), bytes=Buffer.from(encoded,'base64')
  return bytes.length>=4&&bytes.toString('base64')===encoded&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes[bytes.length-2]===255&&bytes[bytes.length-1]===217
}
export async function updateAvatar(req,res){
  const photo=req.body?.photo
  if(!validPhoto(photo))return res.status(400).json({message:'Choose a small JPEG image.'})
  const result=await User.updateOne({_id:req.user._id,status:'active',tokenVersion:versionFilter(req.user.tokenVersion)},{$set:{avatar:photo}})
  if(!result.matchedCount)return res.status(409).json({message:'Session changed. Sign in again.'})
  res.json({photo})
}
export async function updateBrandPhoto(req,res){
  if(!['owner','admin'].includes(req.workspaceRole))return res.status(403).json({message:'Only the workspace owner or an admin can change the business photo.'})
  const photo=req.body?.photo
  if(!validPhoto(photo))return res.status(400).json({message:'Choose a small JPEG image.'})
  const result=await Workspace.updateOne({_id:req.workspaceId,status:'active'},{$set:{brandPhoto:photo}})
  if(!result.matchedCount)return res.status(404).json({message:'Workspace unavailable.'})
  res.json({photo})
}
