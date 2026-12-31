import {sendVerifyCode,twilioReady} from './twilioVerify.js'
const origins={'growbhaya.com':'APEX','www.growbhaya.com':'WWW'}
// Vi Business DLT uses typed variables for new registrations. The second
// literal '#' belongs to WebOTP and must survive OTP substitution.
const numeric='{#num#}'
const messages={
  en:code=>'Your Growbhaya code is '+code+'. Do not share it.',
  hi:code=>'Growbhaya कोड '+code+'। किसी को न दें।',
  hinglish:code=>'Growbhaya OTP '+code+'. Kisi ko na batayein.',
}

export function templates(){
  return Object.entries(origins).flatMap(([host,key])=>Object.keys(messages).map(language=>({
    host,language,idKey:'SMS_TEMPLATE_'+key+'_'+language.toUpperCase(),
    text:messages[language](numeric)+'\n\n@'+host+' #'+numeric,
  })))
}

function requireSetting(env,key,rule){
  const value=env[key]
  if(typeof value!=='string'||!rule.test(value))throw new Error('Missing or invalid '+key)
  return value
}

export function smsInput({host,language,destination,code},env){
  if(!/^\+91[6-9][0-9]{9}$/.test(destination)||!/^\d{6}$/.test(code))throw Error('Missing or invalid SMS input')
  const routes=templates()
  const row=routes.find(t=>t.host===host&&t.language===language)
  if(!row)throw new Error('Unsupported origin or language')
  const price=requireSetting(env,'SMS_MAX_USD',/^0\.(?!0+$)[0-9]{1,5}$/)
  // A misconfigured pilot ceiling must not silently allow the costlier ILDO route.
  if(Number(price)>0.01)throw new Error('Missing or invalid SMS_MAX_USD')
  const templateId=requireSetting(env,row.idKey,/^[0-9]{1,64}$/)
  if(routes.some(t=>t.idKey!==row.idKey&&env[t.idKey]===templateId))
    throw new Error('Missing or invalid distinct SMS template IDs')
  return {
    DestinationPhoneNumber:destination,
    OriginationIdentity:requireSetting(env,'SMS_SENDER_ID',/^[A-Z]{6}$/),
    DestinationCountryParameters:{
      IN_ENTITY_ID:requireSetting(env,'SMS_ENTITY_ID',/^[0-9]{1,64}$/),
      IN_TEMPLATE_ID:templateId,
    },
    MessageType:'TRANSACTIONAL',
    MessageBody:row.text.replaceAll(numeric,code),
    TimeToLive:300,
    MaxPrice:price,
    DryRun:true,
  }
}

// Only the two approved first-party SMS origins may select a DLT template.
// Pilot staging deliberately cannot reach a paid transport.
export function smsScope(origin,env=process.env){
  if(!env.MOBILE_OTP_SECRET||env.MOBILE_OTP_SECRET.length<32||env.MOBILE_OTP_SECRET===env.JWT_SECRET)return null
  if(env.NODE_ENV==='test')return {test:true,limit:50,host:'growbhaya.com'}
  if(env.NODE_ENV!=='production'||env.GROWBHAYA_PILOT_STAGING==='true'||
    env.SMS_DLT_APPROVED!=='true'||env.SMS_LIVE_APPROVED!=='true'||
    !/^[1-9][0-9]?$/.test(env.SMS_DAILY_LIMIT)||Number(env.SMS_DAILY_LIMIT)>50)return null
  const host=Object.keys(origins).find(name=>origin==='https://'+name)
  if(!host)return null
  if(env.SMS_PROVIDER==='twilio-verify'){
    if(!twilioReady(templates(),env))return null
    return {host,limit:Number(env.SMS_DAILY_LIMIT),provider:'twilio-verify'}
  }
  if((env.SMS_PROVIDER&&env.SMS_PROVIDER!=='aws')||!env.AWS_ACCESS_KEY_ID||!env.AWS_SECRET_ACCESS_KEY)return null
  try{
    for(const row of templates())smsInput({...row,destination:'+919000000000',code:'000000'},env)
    return {host,limit:Number(env.SMS_DAILY_LIMIT)}
  }catch{return null}
}

let client
export async function deliverSMS(req,details){
  const scope=smsScope(req.headers.origin)
  if(!scope)throw Error('SMS unavailable')
  if(scope.test)return req.app.locals.sendDualCode(details)
  if(scope.provider==='twilio-verify')return sendVerifyCode({...details,host:scope.host},templates(),process.env,fetch)
  const {PinpointSMSVoiceV2Client,SendTextMessageCommand}=await import('@aws-sdk/client-pinpoint-sms-voice-v2')
  const input=smsInput({...details,host:scope.host},process.env)
  client??=new PinpointSMSVoiceV2Client({
    region:'ap-south-1',maxAttempts:1,ignoreConfiguredEndpointUrls:true,
    credentials:{accessKeyId:process.env.AWS_ACCESS_KEY_ID,secretAccessKey:process.env.AWS_SECRET_ACCESS_KEY,
      sessionToken:process.env.AWS_SESSION_TOKEN||undefined},
  })
  const response=await client.send(new SendTextMessageCommand({...input,DryRun:false}),
    {abortSignal:AbortSignal.timeout(8000)})
  if(!response.MessageId)throw Error('Delivery not accepted')
}
