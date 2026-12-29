import mongoose from 'mongoose'
const schema=new mongoose.Schema({
 workspaceId:{type:mongoose.Schema.Types.ObjectId,required:true,immutable:true},
 businessId:{type:mongoose.Schema.Types.ObjectId,required:true,immutable:true},
 reference:{type:String,required:true,immutable:true,match:/^[a-f0-9]{32}$/},
 requestHash:{type:String,required:true,select:false,immutable:true},
 service:{type:String,required:true,maxlength:150},
 date:{type:String,required:true,match:/^\d{4}-\d{2}-\d{2}$/},
 time:{type:String,required:true,match:/^(?:[01]\d|2[0-3]):(?:00|30)$/},
 timezone:{type:String,required:true},
 customerName:{type:String,required:true,maxlength:100},
 customerPhone:{type:String,required:true,match:/^\+[1-9]\d{6,14}$/},
 notes:{type:String,default:'',maxlength:300},
 status:{type:String,enum:['requested','confirmed','rejected','completed','cancelled'],default:'requested'}
},{timestamps:true})
schema.index({workspaceId:1,businessId:1,reference:1},{unique:true})
schema.index({workspaceId:1,businessId:1,createdAt:-1})
schema.index({workspaceId:1,businessId:1,date:1,time:1},{unique:true,partialFilterExpression:{status:'confirmed'}})
export default mongoose.model('WebsiteBooking',schema)
