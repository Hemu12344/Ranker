// Attach only to a dedicated Cloudflare for SaaS fallback origin, never to the admin host.
export default {async fetch(request,env){
 const url=new URL(request.url)
 if(!['GET','HEAD'].includes(request.method)||url.pathname!=='/'||url.protocol!=='https:'||
    !/^[a-z0-9.-]+$/.test(url.hostname)||!/^https:\/\/[a-z0-9-]+\.(growbhaya\.com|onrender\.com)$/.test(env.API_ORIGIN))
  return new Response('Unavailable',{status:404})
 const response=await fetch(env.API_ORIGIN+'/api/operations/resolve/'+url.hostname,{redirect:'error',signal:AbortSignal.timeout(4500)})
 const slug=response.ok&&(await response.json()).slug
 if(!slug||!/^[a-f0-9]{24}$/.test(slug))return new Response('Unavailable',{status:404})
 return new Response(null,{status:302,headers:{Location:'https://www.growbhaya.com/p/'+slug,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
}}
