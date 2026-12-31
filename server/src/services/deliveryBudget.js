import mongoose from 'mongoose'

const Daily=mongoose.model('MobileDaily',new mongoose.Schema({
  _id:String, count:Number, discardAt:{type:Date,expires:0},
}))

export async function reserve(key,max,day,session) {
  const result=await Daily.findOneAndUpdate({_id:day+':'+key},{
    $inc:{count:1},$setOnInsert:{discardAt:new Date((day+2)*86400000)},
  },{upsert:true,returnDocument:'after',session})
  if(result.count>max)throw new Error('MOBILE_LIMIT')
}
