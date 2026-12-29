import mongoose from 'mongoose'
const id=mongoose.Schema.Types.ObjectId
const schema=new mongoose.Schema({
 workspaceId:{type:id,required:true,immutable:true},
 businessId:{type:id,required:true,immutable:true},
 provider:{type:String,enum:['razorpay'],default:'razorpay'},
 keyId:{type:String,required:true,match:/^rzp_(test|live)_[A-Za-z0-9]+$/},
 encryptedSecret:{type:String,required:true,select:false},
 mode:{type:String,enum:['test','live'],required:true},
 createdBy:{type:id,required:true},
 verifiedAt:{type:Date,required:true},
 webhookId:{type:String,match:/^[a-f0-9]{32}$/},
 webhookSecret:{type:String,select:false},
 webhookVerifiedAt:Date,
 enabledAt:Date
},{timestamps:true})
schema.index({workspaceId:1,businessId:1,mode:1},{unique:true})
schema.index({webhookId:1},{unique:true,sparse:true})
export default mongoose.model('StorePaymentConnection',schema)
