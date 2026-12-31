// Growbhaya owns expiry, redemption and attempt limits. Verify transports a
// custom code. Each origin and locale needs a reviewed, domain-bound template.
const sid=(prefix,value)=>typeof value==='string'&&new RegExp('^'+prefix+'[a-f0-9]{32}$','i').test(value)
export function twilioReady(routes,env){
  if(env.TWILIO_VERIFY_APPROVED!=='true'||!sid('VA',env.TWILIO_VERIFY_SID)||
    !sid('SK',env.TWILIO_API_KEY_SID)||!/^\S{32,128}$/.test(env.TWILIO_API_KEY_SECRET||''))return false
  const ids=routes.map(row=>env['TWILIO_'+row.idKey])
  return ids.every(id=>sid('HJ',id))&&new Set(ids.map(id=>id.toLowerCase())).size===routes.length
}

// No URL or template identifier comes from a customer. Never log the body,
// provider response, recipient, API credentials or error returned by Verify.
export async function sendVerifyCode(details,routes,env,request){
  const {destination,language,host,code}=details
  const route=routes.find(row=>row.host===host&&row.language===language)
  if(!route||!twilioReady(routes,env)||!/^\+91[6-9]\d{9}$/.test(destination)||!/^\d{6}$/.test(code))
    throw Error('SMS unavailable')
  const auth=Buffer.from(env.TWILIO_API_KEY_SID+':'+env.TWILIO_API_KEY_SECRET).toString('base64')
  const service=env.TWILIO_VERIFY_SID
  try{
    const response=await request('https://verify.twilio.com/v2/Services/'+service+'/Verifications',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Basic '+auth,'Content-Type':'application/x-www-form-urlencoded'},
      body:new URLSearchParams({To:destination,Channel:'sms',CustomCode:code,
        TemplateSid:env['TWILIO_'+route.idKey],Locale:language==='hi'?'hi':'en'}),
    })
    if(response.status===201){
      const result=await response.json()
      if(result.status==='pending'&&result.channel==='sms'&&result.to===destination&&
        result.service_sid===service&&sid('VE',result.sid))return
    }
  }catch{ /* ambiguous delivery still consumes the reservation */ }
  throw Error('SMS delivery not accepted')
}
