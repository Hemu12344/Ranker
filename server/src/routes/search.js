import {Router} from 'express'
import mongoose from 'mongoose'
import {rateLimit} from 'express-rate-limit'
import {z} from 'zod'
import Business from '../models/Business.js'
import auth from '../middleware/requireAuth.js'
import role from '../middleware/requireWorkspaceRole.js'
import {effectiveAllowance,getPlanStatus} from '../config/entitlements.js'

const Snapshot=mongoose.model('SearchSnapshot',new mongoose.Schema({
 workspaceId:mongoose.Schema.Types.ObjectId,businessId:mongoose.Schema.Types.ObjectId,
 engine:String,query:String,domain:String,position:Number,depth:Number,link:String,
 source:String,leaders:[String],observedAt:Date
},{timestamps:true}).index({workspaceId:1,businessId:1,createdAt:-1}))
const Budget=mongoose.model('SearchBudget',new mongoose.Schema({_id:String,used:Number}))
const input=z.object({engine:z.enum(['google','bing']),query:z.string().trim().min(2).max(160),
 urls:z.array(z.string().trim().max(1024)).min(1).max(10).optional()}).strict()
const invalid=(message,status=400)=>Object.assign(Error(message),{status})
export function host(value){
 try{
  const u=new URL(value)
  if(/^https?:$/.test(u.protocol)&&!u.username&&!u.password&&u.hostname.includes('.'))
   return u.hostname.toLowerCase().replace(/^www\./,'').replace(/\.$/,'')
 }catch{}
 return null
}
export function assess(domain,rows){
 if(!Array.isArray(rows)||!rows.length)throw invalid('No organic results returned. Try a different query.',502)
 const group=rows.slice(0,10)
 if(group.some(r=>!host(r?.link)||!Number.isInteger(r.position)||r.position<1))throw invalid('Incomplete organic results.',502)
 const match=group.find(r=>host(r.link)===domain)
 return {position:match?.position??null,link:match?.link??null,depth:group.length,leaders:group.slice(0,3).map(r=>host(r.link))}
}
const search=Router()
search.use(auth,role('owner','admin','agency_manager','member'))
search.use('/:id',async(req,res,next)=>{
 if(!mongoose.isObjectIdOrHexString(req.params.id))throw invalid('Invalid business.')
 req.scope={businessId:req.params.id,workspaceId:req.workspaceId}
 const business=await Business.findOne({_id:req.params.id,workspaceId:req.workspaceId,isActive:{$ne:false}})
 if(!business)throw invalid('Business unavailable.',404)
 const website=business.website?.trim()
 req.domain=host(/^https?:\/\//i.test(website)?website:'https://'+website)
 req.budget=req.workspaceId+'-'+new Date().toISOString().slice(0,7)
 req.cap=effectiveAllowance(req.workspace).searches
 next()
})
search.get('/:id',async(req,res)=>{
 const rows=await Snapshot.find(req.scope).sort({createdAt:-1}).limit(150).lean()
 const used=(await Budget.findById(req.budget))?.used||0
 res.json({rows,domain:req.domain,used,limit:req.cap,live:Boolean(process.env.SERPAPI_KEY),active:getPlanStatus(req.workspace).allowed})
})
search.post('/:id',rateLimit({windowMs:60000,limit:20}),async(req,res)=>{
 if(!getPlanStatus(req.workspace).allowed)throw invalid('Renew your plan to run checks.',403)
 if(!req.domain)throw invalid('Add a website to this business first.')
 const parsed=input.safeParse(req.body)
 if(!parsed.success)throw invalid('Enter a query and up to ten valid result URLs.')
 const {engine,query,urls}=parsed.data
 let rows,observedAt=new Date()
 if(urls){
  if(urls.some(url=>!host(url)))throw invalid('Paste one full http or https address per line.')
  rows=urls.map((link,i)=>({link,position:i+1}))
 }else{
  if(!process.env.SERPAPI_KEY)throw invalid('Live search is not configured.',503)
  try{
   await Budget.findOneAndUpdate({_id:req.budget,used:{$lt:req.cap}},{$inc:{used:1}},{upsert:true})
  }catch(err){if(err.code===11000)throw invalid('Monthly search allowance reached.',429);throw err}
  try{
   const params=new URLSearchParams({engine,q:query,api_key:process.env.SERPAPI_KEY,no_cache:'true',
    ...(engine==='google'?{gl:'in',hl:'en',google_domain:'google.co.in'}:{cc:'in'})})
   const response=await fetch('https://serpapi.com/search.json?'+params,{signal:AbortSignal.timeout(20000)})
   const body=await response.json()
   if(!response.ok||body.error)throw Error()
   rows=body.organic_results
  }catch{throw invalid('Search provider unavailable. Check credentials and credits.',502)}
 }
 const result=assess(req.domain,rows)
 const row=await Snapshot.create({...req.scope,...result,engine,query,domain:req.domain,source:urls?'manual':'serpapi',observedAt})
 res.status(201).json(row)
})
export default search

