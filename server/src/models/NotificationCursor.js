import mongoose from 'mongoose'
const schema=new mongoose.Schema({user:{type:mongoose.Schema.Types.ObjectId,required:true},workspace:{type:mongoose.Schema.Types.ObjectId,required:true},seenThrough:{type:Date,default:new Date(0)}},{timestamps:true})
schema.index({user:1,workspace:1},{unique:true})
export default mongoose.model('NotificationCursor',schema)
