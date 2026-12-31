import {z} from 'zod'
import {PLANS,getPlanStatus} from '../config/entitlements.js'
import {shopLimits} from './shopCredits.js'
import {simpleSetupEnabled} from '../config/simpleSetup.js'

// A listing is a small catalogue inside Growbhaya. It carries no website,
// external payment, custom domain, customer documents or permission to host.
const sizes={trial:5,starter:15,growth:30,agency:60,enterprise:100}
export function hasMarket(workspace,env=process.env){
  return env.LOCAL_MARKET_ENABLED!=='false'&&Boolean(workspace?.guidedStart==='local'||
    workspace?.mobileLocal||(!workspace?.guidedStart&&simpleSetupEnabled(workspace?._id,env)))
}
export function marketPlan(workspace,now=new Date()){
  const active=getPlanStatus(workspace,now).allowed
  const plan=workspace.plan
  return {name:PLANS[plan]?.name,active,limit:active?sizes[plan]:0,
    endsAt:plan==='trial'?workspace.trialEndsAt:workspace.paidEndsAt,
    tiers:Object.entries(sizes).map(([id,limit])=>({name:PLANS[id].name,limit,credits:shopLimits[id]}))}
}
const label=max=>z.string().trim().min(1).max(max).refine(s=>/\p{L}/u.test(s)&&
  !/[<>@\p{Cc}\p{Cf}]|https?:|www\.|(?:\p{N}[\s.-]*){7,}/iu.test(s))
const item=z.object({name:label(50),price:z.number().int().min(1).max(100000000).nullable()}).strict()
export const listing=z.object({
  name:label(120),city:label(100),language:z.enum(['en','hi','hinglish']),
  items:z.array(item).min(1).max(100).refine(rows=>new Set(rows.map(r=>r.name.normalize('NFKC')
    .toLowerCase().replace(/\s+/gu,' '))).size===rows.length),
}).strict()
export function initialListing(b,language){
  const names=new Set()
  const items=[]
  for(const part of b.localOffer.split(/[,;।،\n]+|\s+(?:and|aur|और)\s+/iu)){
    const parsed=item.safeParse({name:part,price:null})
    if(!parsed.success)continue
    const key=parsed.data.name.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ')
    if(!names.has(key))items.push(parsed.data)
    names.add(key)
  }
  return {name:b.name,city:b.city,language:language||'en',items}
}
export const change=z.discriminatedUnion('action',[
  z.object({action:z.literal('save'),revision:z.number().int().nonnegative(),draft:listing}).strict(),
  z.object({action:z.literal('share'),revision:z.number().int().positive(),approved:z.literal(true)}).strict(),
  z.object({action:z.literal('hide'),revision:z.number().int().positive()}).strict(),
])
const selection=z.object({index:z.number().int().nonnegative(),quantity:z.number().int().min(1).max(99)}).strict()
export const enquiry=z.object({
  id:z.uuid(),channel:z.enum(['qr','link']).optional(),version:z.number().int().positive(),name:label(60),
  phone:z.string().regex(/^\+91[6-9]\d{9}$/),consent:z.literal(true),
  basket:z.array(selection).min(1).max(8).refine(rows=>new Set(rows.map(r=>r.index)).size===rows.length),
}).strict()
export function enquiryNotes(live,basket){
  if(basket.some(row=>!live.items[row.index]))return null
  return 'Store enquiry · confirm price and availability\n'+basket.map(row=>
    row.quantity+' × '+live.items[row.index].name).join('\n')
}
