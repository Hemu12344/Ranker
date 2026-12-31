// Operator-only AWS validation. Not imported by the running API. No delivery mode.
import {PinpointSMSVoiceV2Client,SendTextMessageCommand} from '@aws-sdk/client-pinpoint-sms-voice-v2'
import {pathToFileURL} from 'node:url'

const origins={'growbhaya.com':'APEX','www.growbhaya.com':'WWW'}
const messages={
  en:code=>'Your Growbhaya code is '+code+'. Do not share it.',
  hi:code=>'Growbhaya कोड '+code+'। किसी को न दें।',
  hinglish:code=>'Growbhaya OTP '+code+'. Kisi ko na batayein.',
}

export function templates(){
  return Object.entries(origins).flatMap(([host,key])=>Object.keys(messages).map(language=>({
    host,language,idKey:'SMS_TEMPLATE_'+key+'_'+language.toUpperCase(),
    text:messages[language]('{#var#}')+'\n\n@'+host+' #{#var#}',
  })))
}

function requireSetting(env,key,rule){
  const value=env[key]
  if(typeof value!=='string'||!rule.test(value))throw new Error('Missing or invalid '+key)
  return value
}

export function dryRunInput({host,language},env){
  const row=templates().find(t=>t.host===host&&t.language===language)
  if(!row)throw new Error('Unsupported origin or language')
  return {
    DestinationPhoneNumber:requireSetting(env,'SMS_TEST_RECIPIENT',/^\+91[6-9][0-9]{9}$/),
    OriginationIdentity:requireSetting(env,'SMS_SENDER_ID',/^[A-Z]{6}$/),
    DestinationCountryParameters:{
      IN_ENTITY_ID:requireSetting(env,'SMS_ENTITY_ID',/^[0-9]{1,64}$/),
      IN_TEMPLATE_ID:requireSetting(env,row.idKey,/^[0-9]{1,64}$/),
    },
    MessageType:'TRANSACTIONAL',
    MessageBody:row.text.replaceAll('{#var#}','000000'),
    TimeToLive:300,
    MaxPrice:requireSetting(env,'SMS_MAX_USD',/^0\.(?!0+$)[0-9]{1,5}$/),
    DryRun:true,
  }
}

export async function validateRoutes(client,env){
  const inputs=templates().map(row=>dryRunInput(row,env))
  for(const input of inputs){
    await client.send(new SendTextMessageCommand(input),{abortSignal:AbortSignal.timeout(10000)})
    // AWS permits at most five dry runs per second.
    await new Promise(resolve=>setTimeout(resolve,300))
  }
}

async function main(){
  if(process.argv[2]==='--templates'){
    for(const row of templates())console.log(row.idKey+'\n'+row.text+'\n')
    return
  }
  if(process.argv[2]!=='--dry-run'||process.env.SMS_DLT_APPROVED!=='true'){
    console.error('Stopped before contacting AWS. Use --templates for the offline DLT drafts.')
    process.exitCode=1
    return
  }
  try{for(const row of templates())dryRunInput(row,process.env)}
  catch(error){console.error(error.message);process.exitCode=1;return}
  const client=new PinpointSMSVoiceV2Client({region:'ap-south-1',maxAttempts:1,ignoreConfiguredEndpointUrls:true})
  try{
    await validateRoutes(client,process.env)
    console.log('Six AWS dry runs accepted. No SMS delivered. Live delivery remains disabled.')
  }catch{
    console.error('AWS validation failed. Check the account, region, permissions and approved sender templates.')
    process.exitCode=1
  }finally{client.destroy()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
