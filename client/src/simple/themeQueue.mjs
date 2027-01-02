// Resume only on an explicit queue ticket. A timeout, failed transport or
// rejected response never starts another model request.
function pause(ms,signal){
 return new Promise((resolve,reject)=>{
  const stop=()=>{clearTimeout(timer);reject(signal.reason)}
  const timer=setTimeout(()=>{signal.removeEventListener('abort',stop);resolve()},ms)
  if(signal.aborted)return stop()
  signal.addEventListener('abort',stop,{once:true})
 })
}
export async function themeRequest(post,brief,signal,waiting,sleep=pause){
 let ticket
 const start=Date.now()
 while(!signal.aborted&&Date.now()-start<900000){
  const response=await post(ticket?{...brief,ticket}:brief)
  if(response.status!==202)return response
  const queue=response.data?.queue
  if(!queue||typeof queue.ticket!=='string'||!/^[0-9a-f-]{36}$/.test(queue.ticket)||
    (ticket&&ticket!==queue.ticket)||!Number.isInteger(queue.position)||queue.position<1||
    !Number.isFinite(queue.retryMs))throw Error('Invalid queue response')
  ticket=queue.ticket
  waiting(queue.position)
  await sleep(Math.min(10000,Math.max(1200,queue.retryMs))+Math.random()*250,signal)
 }
 throw Error('Theme request expired')
}
