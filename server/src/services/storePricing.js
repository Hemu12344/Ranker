import StoreOrder from '../models/StoreOrder.js'
import mongoose from 'mongoose'
import {z} from 'zod'

const couponSchema=new mongoose.Schema({
 code:{type:String,required:true},type:{type:String,enum:['fixed','percent'],required:true},
 value:{type:Number,required:true},minOrders:{type:Number,default:0},minimumMinor:{type:Number,default:0},maxUses:{type:Number,default:0},
 used:{type:Number,default:0},endsAt:{type:String,default:''},active:{type:Boolean,default:true}
},{_id:false})
const schema=new mongoose.Schema({
 workspaceId:{type:mongoose.Schema.Types.ObjectId,required:true},
 businessId:{type:mongoose.Schema.Types.ObjectId,required:true},
 revision:{type:Number,default:1},
 cash:{delivery:Boolean,pickup:Boolean}, slots:[String],
 delivery:{enabled:Boolean,feeMinor:Number,freeAboveMinor:Number,pins:[String]},
 returns:{enabled:Boolean,days:Number},
 coupons:[couponSchema]
},{timestamps:true})
schema.index({workspaceId:1,businessId:1},{unique:true})
export const StorePricing=mongoose.model('StorePricing',schema)
const minor=z.number().int().min(0).max(100000000)
export const couponCode=z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{1,24}$/)
export const pinCode=z.string().trim().regex(/^\d{6}$/)
const couponInput=z.object({
 code:couponCode,type:z.enum(['fixed','percent']),value:z.number().int().min(1).max(100000000),
 minOrders:z.number().int().min(0).max(1000).optional(),minimumMinor:minor,maxUses:z.number().int().min(0).max(1000000),endsAt:z.union([z.iso.date(),z.literal('')]),active:z.boolean()
}).strict().refine(c=>c.type!=='percent'||c.value<=100,{message:'Percentage must be between 1 and 100'})
export const pricingInput=z.object({
 revision:z.number().int().nonnegative(),
 cash:z.object({delivery:z.boolean(),pickup:z.boolean()}).strict().optional(),
 slots:z.array(z.string().trim().min(1).max(60)).max(12).optional(),
 delivery:z.object({enabled:z.boolean(),feeMinor:minor,freeAboveMinor:minor,pins:z.array(pinCode).max(100)}).strict(),
 returns:z.object({enabled:z.boolean(),days:z.number().int().min(1).max(30)}).strict().optional(),
 coupons:z.array(couponInput).max(30)
}).strict().refine(v=>new Set(v.coupons.map(c=>c.code)).size===v.coupons.length,{message:'Coupon codes must be unique'})
export const defaultPricing=()=>({revision:0,delivery:{enabled:false,feeMinor:0,freeAboveMinor:0,pins:[]},returns:{enabled:false,days:7},coupons:[]})
export function pricingView(record){
 if(!record)return defaultPricing()
 return {cash:record.cash,slots:record.slots,revision:record.revision,delivery:{...defaultPricing().delivery,...record.delivery},returns:{...defaultPricing().returns,...record.returns},coupons:record.coupons||[]}
}
export function calculateStorePrice({completed=0,subtotalMinor,pricing,coupon='',method='arrange',pin='',today=new Date().toISOString().slice(0,10)}){
 const delivery=pricing?.delivery
 let shippingMinor=0,discountMinor=0
 if(method==='delivery'&&delivery?.enabled){
  if(!/^\d{6}$/.test(pin)||(delivery.pins?.length&&!delivery.pins.includes(pin)))throw new Error('STORE_DELIVERY')
  shippingMinor=delivery.freeAboveMinor>0&&subtotalMinor>=delivery.freeAboveMinor?0:delivery.feeMinor
 }
 if(coupon){
  const promotion=pricing?.coupons?.find(c=>c.code===coupon)
  if((promotion?.minOrders||0)>completed)throw new Error("STORE_LOYALTY")
  if(!promotion?.active||promotion.endsAt&&promotion.endsAt<today||promotion.maxUses>0&&promotion.used>=promotion.maxUses||subtotalMinor<promotion.minimumMinor)throw new Error('STORE_COUPON')
  discountMinor=Math.min(subtotalMinor,promotion.type==='percent'?Math.floor(subtotalMinor*promotion.value/100):promotion.value)
 }
 return {subtotalMinor,shippingMinor,discountMinor,couponCode:coupon,deliveryPin:method==='delivery'?pin:'',totalMinor:subtotalMinor-discountMinor+shippingMinor}
}
export function pricingError(error){
 if(error.message==='STORE_METHOD')return 'This payment option or delivery window is unavailable. Refresh and review checkout.'
 if(error.message==='STORE_DELIVERY')return 'Enter a serviceable six-digit delivery PIN code.'
 if(error.message==='STORE_LOYALTY')return 'Sign in with an eligible account to use this loyalty reward.'
 if(error.message==='STORE_COUPON')return 'This coupon is invalid, expired, fully used or does not meet the minimum order.'
 if(error.message==='STORE_PRICE_CHANGED')return 'The price changed. Review your order total again.'
 return null
}
export async function reservePromotion({scope,pricing,coupon,session,testOrder}){
 if(!coupon||testOrder)return
 const result=await StorePricing.updateOne({...scope,revision:pricing.revision,'coupons.code':coupon},{$inc:{'coupons.$.used':1,revision:1}},{session})
 if(!result.modifiedCount)throw new Error('STORE_PRICE_CHANGED')
}
export function registerPricingRoutes(router,{storeAllowed}){
 router.get('/manage/:id/pricing',storeAllowed,async(req,res)=>{
  res.json({data:pricingView(await StorePricing.findOne(req.pageScope).lean())})
 })
 router.put('/manage/:id/pricing',storeAllowed,async(req,res)=>{
  const parsed=pricingInput.safeParse(req.body)
  if(!parsed.success)return res.status(400).json({message:'Check coupon values, dates, delivery settings and duplicate codes.'})
  const {revision,delivery,coupons,returns}=parsed.data
  const current=await StorePricing.findOne(req.pageScope).lean()
  if((current?.revision||0)!==revision)return res.status(409).json({message:'Pricing changed. Reload and review your settings.'})
  const returnPolicy=returns||current?.returns||defaultPricing().returns
  const cash=parsed.data.cash??current?.cash
  const slots=[...new Set(parsed.data.slots??current?.slots??[])]
  if(cash?.delivery&&!delivery.enabled)return res.status(400).json({message:'Enable delivery pricing and configure PIN codes for COD. A zero fee is allowed.'})
  const used=new Map(current?.coupons?.map(c=>[c.code,c.used])||[])
  // Retain used codes as inactive records so deleting and recreating cannot reset limits.
  const next=coupons.map(c=>({...c,minOrders:c.minOrders??current?.coupons?.find(old=>old.code===c.code)?.minOrders??0,used:used.get(c.code)||0}))
  for(const c of current?.coupons||[])if(c.used>0&&!next.some(n=>n.code===c.code))next.push({...c,active:false})
  if(next.length>30)return res.status(400).json({message:'At most 30 current and historical coupon codes can be stored.'})
  try{
   const record=current?await StorePricing.findOneAndUpdate({...req.pageScope,revision},{$set:{cash,slots,delivery,returns:returnPolicy,coupons:next},$inc:{revision:1}},{returnDocument:'after'}):await StorePricing.create({...req.pageScope,cash,slots,delivery,returns:returnPolicy,coupons:next,revision:1})
   if(!record)return res.status(409).json({message:'Pricing changed. Reload and review your settings.'})
   res.json({data:pricingView(record.toObject())})
  }catch(e){if(e.code===11000)return res.status(409).json({message:'Pricing changed. Reload and review your settings.'});throw e}
 })
}

export async function completedOrders(scope,buyer,session=null){
 if(!buyer)return 0
 return StoreOrder.countDocuments({...scope,buyerId:buyer._id,status:'fulfilled',
  testOrder:{$ne:true},paymentMode:{$ne:'test'},paymentStatus:{$ne:'refunded'},
  $or:[{paymentMode:{$ne:'live'}},{paymentStatus:'paid'}],
  'returnRequest.status':{$nin:['requested','approved','received','closed']}
 }).session(session)
}
export function rewardsFor(coupons,completed,today=new Date().toISOString().slice(0,10)){
 return coupons.filter(c=>c.active&&c.minOrders>0&&(!c.endsAt||c.endsAt>=today)&&(!c.maxUses||c.used<c.maxUses))
  .map(c=>({type:c.type,value:c.value,minimumMinor:c.minimumMinor,endsAt:c.endsAt,
   remaining:Math.max(0,c.minOrders-completed),...(completed>=c.minOrders?{code:c.code}:{})}))
  .sort((a,b)=>a.remaining-b.remaining)
}
