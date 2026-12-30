import mongoose from 'mongoose'
const schema=new mongoose.Schema({
 workspaceId:{type:mongoose.Schema.Types.ObjectId,required:true,immutable:true},
 businessId:{type:mongoose.Schema.Types.ObjectId,required:true,immutable:true},
 sku:{type:String,required:true,trim:true,maxlength:80},
 name:{type:String,required:true,trim:true,maxlength:150},
 category:{type:String,trim:true,default:'',maxlength:80},
 variantGroup:{type:String,trim:true,default:'',maxlength:120},
 variantLabel:{type:String,trim:true,default:'',maxlength:80},
 description:{type:String,default:'',maxlength:700},
 photo:{type:String,maxlength:215000,default:''},
 hasPhoto:{type:Boolean,default:false},
 tax:mongoose.Schema.Types.Mixed,
 priceMinor:{type:Number,required:true,min:0,max:100000000,validate:Number.isSafeInteger},
 currency:{type:String,enum:['INR'],default:'INR'},
 stock:{type:Number,required:true,min:0,max:1000000,validate:Number.isSafeInteger},
 active:{type:Boolean,default:false}
},{timestamps:true})
schema.index({workspaceId:1,businessId:1,sku:1},{unique:true})
schema.index({workspaceId:1,businessId:1,active:1})
export default mongoose.model('StoreProduct',schema)
