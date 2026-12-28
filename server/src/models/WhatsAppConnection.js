import mongoose from 'mongoose'
const id = mongoose.Schema.Types.ObjectId
const schema=new mongoose.Schema({
 workspaceId:{type:id,required:true},businessId:{type:id,required:true},
 wabaId:{type:String,required:true},phoneNumberId:{type:String,required:true},
 encryptedToken:{type:String,required:true,select:false},expiresAt:Date,
 status:{type:String,enum:['connecting','active'],required:true},
 createdBy:{type:id,required:true},
},{timestamps:true})
schema.index({workspaceId:1,businessId:1},{unique:true})
schema.index({phoneNumberId:1},{unique:true})
export const WhatsAppConnection=mongoose.model('WhatsAppConnection',schema)
const stateSchema=new mongoose.Schema({
 hash:{type:String,required:true,unique:true},workspaceId:{type:id,required:true},businessId:{type:id,required:true},userId:{type:id,required:true},expiresAt:{type:Date,required:true},
})
stateSchema.index({expiresAt:1},{expireAfterSeconds:0})
export const WhatsAppSignupState=mongoose.model('WhatsAppSignupState',stateSchema)
