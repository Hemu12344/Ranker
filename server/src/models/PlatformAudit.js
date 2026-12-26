import mongoose from 'mongoose'
const schema=new mongoose.Schema({actor:{type:mongoose.Schema.Types.ObjectId,required:true,ref:'User'},workspace:{type:mongoose.Schema.Types.ObjectId,required:true,ref:'Workspace'},action:{type:String,required:true},reason:{type:String,required:true,maxlength:500},before:mongoose.Schema.Types.Mixed,after:mongoose.Schema.Types.Mixed},{timestamps:true})
schema.index({workspace:1,createdAt:-1})
export default mongoose.model('PlatformAudit',schema)
