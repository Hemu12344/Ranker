import mongoose from 'mongoose'
const challengeSchema=new mongoose.Schema({
  _id:String,userId:{type:mongoose.Schema.Types.ObjectId,required:true},
  workspaceId:{type:mongoose.Schema.Types.ObjectId,required:true},
  version:{type:Number,required:true},expires:{type:Date,required:true,expires:0},
  attempts:{type:Number,default:0},linkSubject:String
},{versionKey:false})
const attemptSchema=new mongoose.Schema({_id:String,attempts:Number,expires:{type:Date,expires:0}},{versionKey:false})
export const MfaChallenge=mongoose.model('MfaChallenge',challengeSchema)
export const MfaAttempt=mongoose.model('MfaAttempt',attemptSchema)
