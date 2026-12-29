import mongoose from 'mongoose'
import {z} from 'zod'
import WebsiteBooking from '../models/WebsiteBooking.js'
import {Lead} from './leads.js'
import {recordVisit} from './siteStats.js'
import {bookingTimezone,validBookingSlot,bookingRequestHash,bookingTransition,publicBooking} from '../services/websiteBooking.js'
const ref=z.string().regex(/^[a-f0-9]{32}$/)
const line=n=>z.string().trim().max(n)
const input=z.object({reference:ref,visit:ref.optional(),name:line(100).min(1),phone:z.string().regex(/^\+[1-9]\d{6,14}$/),service:line(150).min(1),date:z.string(),time:z.string(),notes:line(300),consent:z.literal(true)}).strict()
export function registerBookingRoutes(router,{visible,publicStore,storeAllowed,rateLimit}){
 const limit=rateLimit({windowMs:15*60000,limit:8,standardHeaders:'draft-7',legacyHeaders:false})
 router.post('/public/:slug/bookings/status',limit,visible,publicStore,async(req,res)=>{
  const parsed=z.object({reference:ref}).strict().safeParse(req.body)
  if(!parsed.success)return res.sendStatus(400)
  const booking=await WebsiteBooking.findOne({...req.storeScope,...parsed.data}).lean()
  if(!booking)return res.sendStatus(404)
  res.json({data:publicBooking(booking)})
 })
 router.post('/public/:slug/bookings',limit,visible,publicStore,async(req,res)=>{
  if(!req.listing.live.website?.booking)return res.sendStatus(404)
  const parsed=input.safeParse(req.body)
  if(!parsed.success)return res.status(400).json({message:'Check booking details and consent.'})
  const {reference,visit,name,phone,service,date,time,notes}=parsed.data,scope=req.storeScope
  const zone=bookingTimezone(req.listingWorkspace.settings?.timezone||'Asia/Kolkata')
  const requestHash=bookingRequestHash(parsed.data)
  const find=()=>WebsiteBooking.findOne({...scope,reference}).select('+requestHash').lean()
  const reply=(b,status=200)=>b.requestHash===requestHash?res.status(status).json({data:publicBooking(b)}):res.status(409).json({message:'Reference already belongs to a different request.'})
  const existing=await find()
  if(existing)return reply(existing)
  if(!req.listing.live.catalogue.includes(service)||!validBookingSlot(date,time,zone))return res.status(400).json({message:'Select an available service and future half-hour time within 90 days.'})
  const session=await mongoose.startSession()
  let booking
  try{
   await session.withTransaction(async()=>{
    booking=await WebsiteBooking.findOne({...scope,reference}).select('+requestHash').session(session)
    if(booking)return
    ;[booking]=await WebsiteBooking.create([{...scope,reference,requestHash,service,date,time,timezone:zone,customerName:name,customerPhone:phone,notes}],{session})
    await Lead.create([{...scope,name,phone,source:'Website',stage:'New',notes:'Appointment request · '+reference+' · '+service+' · '+date+' '+time+' ('+zone+')',nextDate:'',campaign:'',label:''}],{session})
   })
   if(visit)await recordVisit(req.listing,visit,true).catch(()=>console.warn('Booking analytics unavailable'))
   return reply(booking,201)
  }catch(e){
   if(e.code===11000){const prior=await find();if(prior)return reply(prior)}
   throw e
  }finally{await session.endSession()}
 })
 router.get('/manage/:id/bookings',storeAllowed,async(req,res)=>{
  const rows=await WebsiteBooking.find(req.pageScope).sort({createdAt:-1}).limit(100).lean()
  res.json({data:rows})
 })
 router.patch('/manage/:id/bookings/:bookingId',storeAllowed,async(req,res)=>{
  if(!mongoose.isObjectIdOrHexString(req.params.bookingId))return res.sendStatus(404)
  const parsed=z.object({status:z.enum(['confirmed','rejected','completed','cancelled'])}).strict().safeParse(req.body)
  if(!parsed.success)return res.sendStatus(400)
  const filter={...req.pageScope,_id:req.params.bookingId}
  const current=await WebsiteBooking.findOne(filter).lean()
  if(!current)return res.sendStatus(404)
  const target=parsed.data.status
  if(current.status===target)return res.json({data:current})
  if(!bookingTransition(current.status,target)||(target==='confirmed'&&!validBookingSlot(current.date,current.time,current.timezone)))return res.status(409).json({message:'Booking cannot be changed to this status.'})
  try{
   const saved=await WebsiteBooking.findOneAndUpdate({...filter,status:current.status},{$set:{status:target}},{returnDocument:'after',runValidators:true}).lean()
   if(!saved)return res.status(409).json({message:'Booking changed. Refresh and try again.'})
   res.json({data:saved})
  }catch(e){if(e.code===11000)return res.status(409).json({message:'Another confirmed appointment already uses that slot.'});throw e}
 })
}
