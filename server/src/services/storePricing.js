import PlatformAudit from '../models/PlatformAudit.js'
import {sellerTax} from './storeTax.js'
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
 zones:{type:[mongoose.Schema.Types.Mixed],default:undefined},
 seller:mongoose.Schema.Types.Mixed,
 earnPercent:Number,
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
 zones:z.array(z.object({name:z.string().trim().min(1).max(50),eta:z.string().trim().min(1).max(60),feeMinor:minor,pins:z.array(pinCode).min(1).max(100)}).strict()).max(10).optional(),
 seller:sellerTax.nullable().optional(),
 earnPercent:z.number().int().min(0).max(25).optional(),
 cash:z.object({delivery:z.boolean(),pickup:z.boolean()}).strict().optional(),
 slots:z.array(z.string().trim().min(1).max(60)).max(12).optional(),
 delivery:z.object({enabled:z.boolean(),feeMinor:minor,freeAboveMinor:minor,pins:z.array(pinCode).max(100)}).strict(),
 returns:z.object({enabled:z.boolean(),days:z.number().int().min(1).max(30)}).strict().optional(),
 coupons:z.array(couponInput).max(30)
}).strict().refine(v=>new Set(v.coupons.map(c=>c.code)).size===v.coupons.length,{message:'Coupon codes must be unique'})
export const defaultPricing=()=>({revision:0,delivery:{enabled:false,feeMinor:0,freeAboveMinor:0,pins:[]},returns:{enabled:false,days:7},coupons:[]})
export function pricingView(record){
 if(!record)return defaultPricing()
 return {zones:record.zones||[],seller:record.seller,earnPercent:record.earnPercent||0,cash:record.cash,slots:record.slots,revision:record.revision,delivery:{...defaultPricing().delivery,...record.delivery},returns:{...defaultPricing().returns,...record.returns},coupons:record.coupons||[]}
}
export function calculateStorePrice({completed=0,subtotalMinor,pricing,coupon='',method='arrange',pin='',today=new Date().toISOString().slice(0,10)}){
 const delivery=pricing?.delivery
 let shippingMinor=0,discountMinor=0,zone
 if(method==='delivery'&&delivery?.enabled){
  zone=pricing.zones?.find(z=>z.pins.includes(pin))
  if(!/^\d{6}$/.test(pin)||(!zone&&(pricing.zones?.length||delivery.pins?.length)&&!delivery.pins.includes(pin)))throw new Error('STORE_DELIVERY')
  shippingMinor=delivery.freeAboveMinor>0&&subtotalMinor>=delivery.freeAboveMinor?0:(zone?.feeMinor??delivery.feeMinor)
 }
 if(coupon){
  const promotion=pricing?.coupons?.find(c=>c.code===coupon)
  if((promotion?.minOrders||0)>completed)throw new Error("STORE_LOYALTY")
  if(!promotion?.active||promotion.endsAt&&promotion.endsAt<today||promotion.maxUses>0&&promotion.used>=promotion.maxUses||subtotalMinor<promotion.minimumMinor)throw new Error('STORE_COUPON')
  discountMinor=Math.min(subtotalMinor,promotion.type==='percent'?Math.floor(subtotalMinor*promotion.value/100):promotion.value)
 }
 return {...(zone?{deliveryEstimate:zone.name+' · '+zone.eta}:{}),subtotalMinor,shippingMinor,discountMinor,couponCode:coupon,deliveryPin:method==='delivery'?pin:'',totalMinor:subtotalMinor-discountMinor+shippingMinor}
}
export function pricingError(error){
 if(error.message==='STORE_POINTS')return 'Check your rewards balance, sign in and leave at least ₹1 to pay.'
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
export function commercePilot(workspaceId, env=process.env){
 return Boolean(workspaceId) && (env.STORE_CASH_REWARDS_WORKSPACES||'')
  .split(',').some(value=>value.trim()===String(workspaceId))
}

// Pause new intake without changing the stored policy, order history or redemptions.
export function checkoutPricing(pricing,workspaceId){
 if(!pricing||commercePilot(workspaceId))return pricing
 return {...pricing,cash:undefined,earnPercent:0}
}
function policy(pricing){
 return {delivery:!!pricing?.cash?.delivery,pickup:!!pricing?.cash?.pickup,earnPercent:pricing?.earnPercent||0}
}
function settings(req,record){
 const pilot=commercePilot(req.workspaceId)
 return {...pricingView(record),pilot,canChangePolicy:pilot&&req.workspaceRole==='owner'}
}

export function registerPricingRoutes(router,{storeAllowed}){
 router.get('/manage/:id/pricing',storeAllowed,async(req,res)=>{
  res.json({data:settings(req,await StorePricing.findOne(req.pageScope).lean())})
 })
 router.put('/manage/:id/pricing',storeAllowed,async(req,res)=>{
  const parsed=pricingInput.safeParse(req.body)
  if(!parsed.success)return res.status(400).json({message:'Check GSTIN, address, reward rate, coupons and delivery settings.'})
  const {revision,delivery,coupons,returns}=parsed.data
  const current=await StorePricing.findOne(req.pageScope).lean()
  if((current?.revision||0)!==revision)return res.status(409).json({message:'Pricing changed. Reload and review your settings.'})
  const returnPolicy=returns||current?.returns||defaultPricing().returns
  const zones=parsed.data.zones??current?.zones??[]
  const pins=[...delivery.pins,...zones.flatMap(z=>z.pins)]
  if(new Set(pins).size!==pins.length)return res.status(400).json({message:'Enter each PIN only once, in a zone or in the default area.'})
  const seller=parsed.data.seller===undefined?current?.seller:parsed.data.seller
  if(req.workspaceRole!=='owner'&&JSON.stringify(seller??null)!==JSON.stringify(current?.seller??null))return res.status(403).json({message:'The owner must configure seller GST details.'})
  const earnPercent=parsed.data.earnPercent??current?.earnPercent??0
  const cash=parsed.data.cash??current?.cash
  const before=policy(current),after=policy({cash,earnPercent})
  const changed=Object.keys(before).some(k=>before[k]!==after[k])
  if(changed&&req.workspaceRole!=='owner')return res.status(403).json({message:'Only the owner can change cash collection and reward rates.'})
  if(changed&&!commercePilot(req.workspaceId)&&(after.delivery||after.pickup||after.earnPercent))
   return res.status(403).json({message:'Cash collection and rewards are paused for this workspace.'})
  const slots=[...new Set(parsed.data.slots??current?.slots??[])]
  if(cash?.delivery&&!delivery.enabled)return res.status(400).json({message:'Enable delivery pricing and configure PIN codes for COD. A zero fee is allowed.'})
  const used=new Map(current?.coupons?.map(c=>[c.code,c.used])||[])
  // Retain used codes as inactive records so deleting and recreating cannot reset limits.
  const next=coupons.map(c=>({...c,minOrders:c.minOrders??current?.coupons?.find(old=>old.code===c.code)?.minOrders??0,used:used.get(c.code)||0}))
  for(const c of current?.coupons||[])if(c.used>0&&!next.some(n=>n.code===c.code))next.push({...c,active:false})
  if(next.length>30)return res.status(400).json({message:'At most 30 current and historical coupon codes can be stored.'})
  const values={zones,seller,earnPercent,cash,slots,delivery,returns:returnPolicy,coupons:next}
  async function save(session){
   const record=current
    ?await StorePricing.findOneAndUpdate({...req.pageScope,revision},{$set:values,$inc:{revision:1}},{session,returnDocument:'after'})
    :await new StorePricing({...req.pageScope,...values,revision:1}).save({session})
   if(record&&changed){
    await PlatformAudit.create([{
     workspace:req.workspaceId,actor:req.user._id,action:'store_cash_rewards',
     reason:'Business '+req.pageScope.businessId+' pricing revision '+record.revision,
     before,after
    }],{session})
   }
   return record
  }
  try{
   const record=changed?await mongoose.connection.transaction(save):await save(null)
   if(!record)return res.status(409).json({message:'Pricing changed. Reload and review your settings.'})
   res.json({data:settings(req,record.toObject())})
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
