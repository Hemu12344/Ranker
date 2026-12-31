import {z} from 'zod'
import {simpleSetupEnabled} from '../config/simpleSetup.js'
import {setupAllowed} from '../config/guidedRegistration.js'
import {enrolled} from '../config/merchantPilot.js'
import {getPlanStatus} from '../config/entitlements.js'
import Business from '../models/Business.js'
import SetupBudget from '../models/SetupBudget.js'
import {spendWorkspace,hasDesignBudget} from './aiSpend.js'
import {designInput,providerText} from './shopBrief.js'
import {meteredDraft,shopBalance} from './shopCredits.js'
import {websiteTier} from './premiumWebsite.js'

const sources=[['gemini','GEMINI'],['openai','OPENAI'],['claude','ANTHROPIC'],['perplexity','PERPLEXITY']]
export const designLevel=plan=>['agency','enterprise'].includes(plan)?{tier:'Luxury',limit:4}:
  plan==='growth'?{tier:'Premium',limit:2}:{tier:'Basic',limit:1}

function available(req){
  const {workspace:w,workspaceId:id}=req
  if(!req.dashboardAccess||!simpleSetupEnabled(id)||!setupAllowed(req)||
    !enrolled(id,process.env.DESIGN_STUDIO_WORKSPACES)||process.env.LOCAL_STUDIO_ENABLED==='false'||
    !(w.guidedStart==='local'||w.mobileLocal)||!getPlanStatus(w).allowed)return null
  const {tier,limit}=designLevel(w.plan)
  const configs=sources.map(([provider,prefix])=>({provider,model:process.env[prefix+'_MODEL'],key:process.env[prefix+'_API_KEY']}))
    .filter(c=>c.key&&c.model&&hasDesignBudget(id,w.plan,c.provider,c.model)).slice(0,limit)
  return {tier,limit,configs}
}
export function studioOffer(req){
  const info=available(req)
  if(info)return {tier:info.tier,limit:info.limit,providers:info.configs.map(c=>c.provider)}
}

const number=z.number().int().min(1).max(5)
export const rhythm=z.object({scale:number,space:number,curve:number}).strict()
const proposal=designInput.omit({provider:true}).extend({
  providers:z.array(designInput.shape.provider).min(1).max(4),
  goal:designInput.shape.goal.unwrap(),preference:designInput.shape.preference.unwrap(),
}).strict()

// No merchant-supplied text or images, links, IDs, prices or contact data.
export async function suggest(config,{kind,styles,goal,preference},transport){
  const count=Math.min(4,styles.length)
  const prompt='Art-direct a mobile storefront for an Indian merchant. Choose '+count+
    ' distinct zero-based template indices in order of fit. Prioritise readability, category, customer task and requested style. '+
    'Choose integer scale (small to large heading), space (compact to airy), curve (square to round buttons) from 1 through 5. '+
    'Return only JSON with keys picks (array), scale, space, curve. '+JSON.stringify({kind,styles,goal,preference})
  const text=await providerText(config,prompt,transport,'storeDesign')
  const {picks,...tokens}=rhythm.extend({picks:z.array(z.number().int().min(0).lt(styles.length))
    .length(count).refine(v=>new Set(v).size===count)}).strict().parse(JSON.parse(text))
  return {provider:config.provider,picks,tokens}
}

const median=values=>{
  const list=[...values].sort((a,b)=>a-b)
  return (list[Math.floor(list.length/2)]+list[Math.floor((list.length-1)/2)])/2
}
export function combine(votes){
  if(!votes.length)throw Error('No usable proposals')
  const options=[...new Set(votes.flatMap(v=>v.picks))]
  const ranked=options.map(id=>{
    const ranks=votes.map(({picks})=>picks.includes(id)?picks.indexOf(id):picks.length)
    return {id,rank:median(ranks),sum:ranks.reduce((a,b)=>a+b,0)}
  }).sort((a,b)=>a.rank-b.rank||a.sum-b.sum||a.id-b.id)
  // Include every first choice. If several agree, use the next ranked alternatives.
  const best=ranked[0].id
  const top=new Set(votes.map(v=>v.picks[0]))
  top.add(best)
  for(const {id} of ranked)if(top.size<Math.max(3,votes.length))top.add(id)
  const picks=ranked.filter(r=>top.has(r.id)).map(r=>r.id)
  const blend=Object.fromEntries(['scale','space','curve'].map(k=>[k,Math.round(median(votes.map(v=>v.tokens[k])))]))
  return {picks,best,blend,votes}
}

export async function designStudio(req,res){
  res.set('Cache-Control','no-store')
  const offer=available(req)
  if(!offer||spendWorkspace()!==String(req.workspaceId))return res.sendStatus(404)
  const parsed=proposal.safeParse(req.body)
  if(!parsed.success)return res.sendStatus(400)
  const {businessId,providers,goal,styles,kind,preference}=parsed.data
  if(providers.length!==offer.configs.length||offer.configs.some((c,i)=>c.provider!==providers[i]))return res.sendStatus(409)
  const tier=websiteTier(req.workspace)
  if((goal==='shop'&&tier!=='advanced')||(tier==='basic'&&styles.length>3))return res.sendStatus(403)
  const business=await Business.findOne({_id:businessId,workspaceId:req.workspaceId,isActive:true}).select('localOffer').lean()
  if(!business?.localOffer)return res.sendStatus(404)
  if((await shopBalance(req.workspace)).remaining<providers.length||
     !await SetupBudget.reserve(String(req.workspaceId),'suggestions'))return res.sendStatus(429)
  const options={kind,styles,goal,preference}
  const results=await Promise.allSettled(offer.configs.map(config=>
    meteredDraft(req,'storeDesign',config.provider,[businessId,options],()=>suggest(config,options))))
  const votes=results.flatMap(r=>r.status==='fulfilled'&&r.value?[r.value]:[])
  if(!votes.length)return res.sendStatus(results.every(r=>r.status==='fulfilled'||r.reason?.status===429)?429:503)
  res.json({data:{...combine(votes),missing:providers.filter(p=>!votes.some(v=>v.provider===p))}})
}
