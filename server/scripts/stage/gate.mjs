import {randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import express from 'express'
import {bindReview,reviewScript,sessionReport} from './review.mjs'
import helmet from 'helmet'
import {rateLimit} from 'express-rate-limit'

const hours=6*3600*1000
const cookie='__Host-gb-review'
const styles=`
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui;color:#172d29;background:#f4f7f4;display:grid;min-height:100svh;place-items:center}
main{width:min(92vw,490px);padding:clamp(22px,5vw,36px);background:white;box-shadow:0 16px 50px #15342b10;border-radius:24px;margin:20px 0}
header{display:flex;align-items:center;justify-content:space-between}small{color:#24624e;background:#edfaf3;padding:4px 10px;border-radius:25px}
h1{font-size:clamp(26px,6vw,34px);line-height:1.1;letter-spacing:-.04em;margin:36px 0 12px}p{color:#50655f;font-size:15px;margin:12px 0 25px}
h2{font-size:18px;margin:22px 0 8px}label{display:block;margin-top:10px}button:disabled{opacity:.6}button,input,select{width:100%;border:1px solid #c8d4cc;border-radius:12px;background:white;padding:14px;font:inherit;margin:6px 0;text-align:left;color:inherit}
button{font-weight:600;cursor:pointer}button:hover{background:#ecf9f2}button span{float:right}button.primary{background:#115842;color:white;text-align:center}
a{color:#125d46}footer{display:flex;justify-content:space-between;align-items:center;margin-top:22px;font-size:14px}footer button{padding:4px;width:auto;border:0}
`
const page=(content)=>`<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<meta charset="utf-8"><title>Growbhaya · Private preview</title><style>${styles}</style></head>
<body><main><header><b>Growbhaya</b><small>Private preview</small></header>${content}</main></body></html>`
const lock=page(`<h1>Open your preview</h1><p>Use the private review code. This test environment resets when it sleeps or restarts. Use sample details only.</p>
<form method="post" action="/_stage/open"><label>Review code<input type="password" name="code" autocomplete="off" required maxlength="80"></label>
<button class="primary">Continue</button></form>`)
export const profiles={store:'New store',website:'New website',web:'Existing website',team:'Agency'}
const chooser=page(`<h1>Choose a workspace</h1><p>Each opens a separate test account. For a new business, confirm store or website during setup. External AI, payments and delivery are off.</p>
${Object.entries(profiles).map(([key,value])=>'<button disabled data-choice="'+key+'">'+value+'<span>→</span></button>').join('')}
<div role="status"></div><p><a href="/_stage/review">Review this session</a><br>Only progress times are kept for the session. You choose whether to export a review.</p><footer><a href="/">View home page</a><form method="post" action="/_stage/close"><button>Lock preview</button></form></footer>
<script src="/_stage/choose.js"></script>`)
const review=page(`<h1>How did it go?</h1><a href="/_stage">Back to workspaces</a>
<p>These checks show successful requests during this visit. A dash means we haven’t seen that step. To check a saved draft, open its workspace again and view the draft.</p>
<section id="checks" aria-live="polite"></section>
<form><h2>Your feedback</h2>
<label>Workspace<select name="workspace" required></select></label>
<label>Could you finish your task?<select name="result" required><option value="">Choose an answer</option>
<option>Yes, on my own</option><option>Yes, with help</option><option>I got stuck</option><option>Still trying</option></select></label>
<label>What was difficult?<select name="blocker" required><option value="">Choose an answer</option>
<option>Nothing</option><option>Choosing a path</option><option>Language</option><option>Setup</option><option>Editing</option><option>Saving</option><option>Finding my work</option><option>Other</option></select></label>
<label>Test device<select name="device" required><option value="">Choose device</option><option>Phone</option><option>Tablet</option><option>Computer</option></select></label>
<label>Language used<select name="language" required><option value="">Choose language</option><option>Hindi</option><option>English</option><option>Hinglish</option><option>Other</option></select></label>
<p>Your answers stay on this device. The download includes the selected workspace type, progress times, version and your answers. It excludes sign-in details and business content.</p>
<button disabled class="primary">Download my review</button></form><script src="/_stage/review.js"></script>`)
const chooseScript=`
for (const button of document.querySelectorAll('[data-choice]')) button.onclick=async()=>{
  const status=document.querySelector('[role=status]')
  const post=async (url,body)=>{
    const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!r.ok)throw Error()
    return r.json()
  }
  document.querySelectorAll('[data-choice]').forEach(b=>b.disabled=true)
  status.textContent='Opening your workspace…'
  try{
    const credentials=await post('/_stage/profile',{profile:button.dataset.choice})
    const login=await post('/api/auth/login',credentials)
    localStorage.setItem('rankai_token',login.data.token)
    localStorage.setItem('rankai_onboarding_pending','true')
    location.replace('/dashboard')
  }catch{
    status.textContent='Could not open this workspace. Refresh to check access or try again later.'
    document.querySelectorAll('[data-choice]').forEach(b=>b.disabled=false)
  }
}
document.querySelectorAll('[data-choice]').forEach(b=>b.disabled=false)
`
export function accessSettings(env,now=Date.now()){
  const until=Date.parse(env.STAGE_UNTIL)
  if(!/^[a-f0-9]{64}$/.test(env.STAGE_DIGEST||'')||!Number.isFinite(until)||until>now+8*86400000)
    throw Error('Check review access settings.')
  return {digest:Buffer.from(env.STAGE_DIGEST,'hex'),until,origin:env.RENDER_EXTERNAL_URL}
}

export function gate({digest,until,origin}, makeProfile, now=Date.now) {
  const app=express()
  const sessions=new Map()
  const flags={sameSite:'strict',httpOnly:true,secure:true,path:'/'}
  app.set('trust proxy',1)
  app.use(helmet({referrerPolicy:{policy:'same-origin'},contentSecurityPolicy:{directives:{
    'connect-src':["'self'"],'font-src':["'self'",'data:'],'img-src':["'self'",'data:','blob:'],
    'frame-src':["'none'"],'frame-ancestors':["'none'"],'form-action':["'self'"]
  }}}))
  app.use((req,res,next)=>{
    res.set({'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow, noarchive'})
    if(req.method==='GET'&&/^\/api\/health\/(live|ready)$/.test(req.path)) return next()
    if(now()>=until) return res.status(410).send('This review has ended.')
    if(req.get('Origin') && req.get('Origin')!==origin) return res.sendStatus(403)
    if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('Origin')!==origin)return res.sendStatus(403)
    const id=req.headers.cookie?.split(/; */).find(p=>p.startsWith(cookie+'='))?.slice(cookie.length+1)
    const session=sessions.get(id)
    if(session?.expires>now()){
      if(req.path==='/_stage/close' && req.method==='POST'){
        sessions.delete(id)
        return res.clearCookie(cookie,flags).set('Clear-Site-Data','"storage"').redirect(303,'/_stage')
      }
      res.locals.review=session
    }
    next()
  })
  app.post('/_stage/open', rateLimit({limit:12,windowMs:60000}),express.urlencoded({extended:false,limit:'1kb'}),(req,res)=>{
    const code=req.body?.code
    if(typeof code!=='string'||!timingSafeEqual(digest,createHash('sha256').update(code.trim()).digest()))
      return res.status(403).send(lock)
    for(const [id,s] of sessions)if(s.expires<=now())sessions.delete(id)
    if(sessions.size>=48)return res.sendStatus(429)
    const id=randomBytes(32).toString('hex')
    const expires=Math.min(now()+hours,until)
    if(res.locals.review){
      for(const [key,s] of sessions)if(s===res.locals.review)sessions.delete(key)
    }
    sessions.set(id,{expires,accounts:new Map(),tokens:new Map(),checks:new Map()})
    res.cookie(cookie,id,{...flags,maxAge:expires-now()}).redirect(303,'/_stage')
  })
  app.use((req,res,next)=>{
    if(res.locals.review || (req.method==='GET'&&/^\/api\/health\/(live|ready)$/.test(req.path)))return next()
    if((req.path==='/'||req.path==='/_stage')&&req.method==='GET')return res.send(lock)
    return res.sendStatus(401)
  })
  bindReview(app,now)
  app.get('/_stage/review',(_,res)=>res.send(review))
  app.get('/_stage/review.js',(_,res)=>res.type('js').send(reviewScript))
  app.get('/_stage/checks',(_,res)=>res.json(sessionReport(res.locals.review,process.env.RENDER_GIT_COMMIT)))
  app.get('/_stage',(_,res)=>res.send(chooser))
  app.get('/_stage/choose.js',(_,res)=>res.type('js').send(chooseScript))
  app.post('/_stage/profile',express.json({limit:'1kb'}),async(req,res)=>{
    const k=req.body?.profile
    if(typeof k!=='string'||!Object.hasOwn(profiles,k))return res.sendStatus(400)
    const {accounts}=res.locals.review
    if(!accounts.has(k))accounts.set(k,Promise.resolve().then(()=>makeProfile(k)))
    try{res.json(await accounts.get(k))}catch{accounts.delete(k);res.sendStatus(503)}
  })
  return app
}
