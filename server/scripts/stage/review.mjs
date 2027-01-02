import express from 'express'
import {createHash} from 'node:crypto'

const fingerprint=token=>createHash('sha256').update(token).digest('hex')
const draft=/^\/api\/presence\/manage\/[a-f0-9]{24}(\/market)?$/
const setup=/^\/api\/experience\/(simple|entry)\/confirm$/
const login='/api/auth/login'
const iso=time=>new Date(time).toISOString()

export function sessionReport(session,revision){
 const checks={}
 for(const [profile,record] of session.checks){
  const {opened,confirmed,saved,reopened}=record
  checks[profile]={opened,confirmed,saved,reopened}
 }
 return {revision,environment:'isolated preview',checks}
}

// Only the isolated review bundle installs this middleware. A reviewer can
// re-open their own work, but neither credentials nor bearer tokens transfer
// between review cookies. Keep only milestone times, never content or IDs,
// in the export. Real auth and workspace permissions still run downstream.
export function bindReview(app,now){
 app.post(login,express.json({limit:'1kb'}))
 app.use(async(req,res,next)=>{
  const session=res.locals.review
  if(!session||!req.path.startsWith('/api/')||req.method==='OPTIONS')return next()
  let profile
  const auth=req.get('Authorization')
  const token=auth?.match(/^Bearer ([^ ]+)$/i)?.[1]
  if(auth){
   profile=token&&session.tokens.get(fingerprint(token))
   if(!profile)return res.sendStatus(401)
  }
  const isLogin=req.method==='POST'&&req.path===login
  if(isLogin){
   if(auth||!req.is('application/json')||typeof req.body?.email!=='string'||typeof req.body?.password!=='string')return res.sendStatus(401)
   for(const [key,pending] of session.accounts){
    const credentials=await pending.catch(()=>null)
    if(credentials?.email===req.body.email&&credentials.password===req.body.password){profile=key;break}
   }
   if(!profile)return res.sendStatus(401)
   req.body={email:req.body.email,password:req.body.password}
  }
  if(!profile)return next()
  if(isLogin||req.path==='/api/auth/switch-workspace'){
   const send=res.json.bind(res)
   res.json=body=>{
    const issued=body?.data?.token
    if(res.statusCode>=200&&res.statusCode<300&&typeof issued==='string'&&issued){
     session.tokens.set(fingerprint(issued),profile)
     if(session.tokens.size>64)session.tokens.delete(session.tokens.keys().next().value)
     if(!session.checks.has(profile))session.checks.set(profile,{opened:iso(now())})
     const record=session.checks.get(profile)
     if(isLogin&&record.saved)record.returned=true
    }
    return send(body)
   }
  }
  const path=req.path
  res.once('finish',()=>{
   if(res.statusCode<200||res.statusCode>=300)return
   const record=session.checks.get(profile)
   if(!record)return
   if(path==='/api/auth/logout-all'){
    for(const [key,owner] of session.tokens)if(owner===profile)session.tokens.delete(key)
   }
   if(setup.test(path)&&req.method==='POST')record.confirmed??=iso(now())
   if(!draft.test(path))return
   if(req.method==='PUT'){
    record.saved=iso(now())
    record.path=path
    record.returned=false
    delete record.reopened
   }else if(req.method==='GET'&&record.returned&&record.path===path){
    record.reopened??=iso(now())
   }
  })
  next()
 })
}

export const reviewScript=String.raw`
const labels={store:'New store',website:'New website',web:'Existing website',team:'Agency'}
const stages={opened:'Opened workspace',confirmed:'Confirmed setup',saved:'Saved a draft',reopened:'Read that draft after signing back in'}
const form=document.querySelector('form')
const area=document.querySelector('#checks')
const submit=form.querySelector('button')
async function load(){
 const response=await fetch('/_stage/checks',{cache:'no-store'})
 if(!response.ok)throw Error()
 return response.json()
}
function line(tag,content){
 const el=document.createElement(tag)
 el.textContent=content
 area.appendChild(el)
}
async function start(){
 const {checks}=await load()
 if(!Object.keys(checks).length)return line('p','Open a workspace to start your review.')
 for(const [profile,report] of Object.entries(checks)){
  form.elements.workspace.add(new Option(labels[profile],profile))
  line('h2',labels[profile])
  for(const [key,label] of Object.entries(stages)){
   if(!['store','website'].includes(profile)&&key!=='opened')continue
   line('div',(report[key]?'✓  ':'—  ')+label)
  }
 }
 submit.disabled=false
}
function expired(){area.textContent='Could not load this session. Reopen the preview to try again.';submit.disabled=true}
start().catch(expired)
form.onsubmit=async event=>{
 event.preventDefault()
 try{
  const {revision,environment,checks}=await load()
  const {workspace,result,blocker,device,language}=Object.fromEntries(new FormData(form))
  if(!checks[workspace])return expired()
  const report={revision,environment,workspace,observed:checks[workspace],
   selfReported:{result,blocker,device,language},exportedAt:new Date().toISOString()}
  const file=new Blob([JSON.stringify(report,null,2)],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file)
  a.download='growbhaya-review-'+workspace+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{expired()}
}
`
