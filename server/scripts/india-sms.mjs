// Operator-only AWS validation. Not imported by the running API. No delivery mode.
import {
  DescribeAccountAttributesCommand,DescribeSenderIdsCommand,DescribeSpendLimitsCommand,
  PinpointSMSVoiceV2Client,SendTextMessageCommand,
} from '@aws-sdk/client-pinpoint-sms-voice-v2'
import {pathToFileURL} from 'node:url'

import {smsInput,templates} from '../src/services/indiaSMS.js'
export {templates}

// This diagnostic is usable before DLT approval, with a read-only operator
// role. Do not print SDK responses, identifiers, or provider error details.
export async function inspectAccount(client,sender){
  if(sender&&!/^[A-Z]{6}$/.test(sender))throw Error('Invalid sender')
  const read=command=>client.send(command,{abortSignal:AbortSignal.timeout(10000)})
  const {AccountAttributes}=await read(new DescribeAccountAttributesCommand({}))
  const {SpendLimits}=await read(new DescribeSpendLimitsCommand({}))
  const tier=AccountAttributes?.find(a=>a.Name==='ACCOUNT_TIER')?.Value
  const sms=SpendLimits?.find(s=>s.Name==='TEXT_MESSAGE_MONTHLY_SPEND_LIMIT')
  const limit=sms?.Overridden?sms.EnforcedLimit:sms?.MaxLimit
  let indiaSender='not checked'
  if(sender){
    const {SenderIds}=await read(new DescribeSenderIdsCommand({
      SenderIds:[{SenderId:sender,IsoCountryCode:'IN'}],
    }))
    const registered=SenderIds?.some(s=>s.SenderId===sender&&s.IsoCountryCode==='IN'&&
      s.Registered===true&&s.MessageTypes?.includes('TRANSACTIONAL'))
    indiaSender=registered?'registered':'unconfirmed'
  }
  return {
    tier:['SANDBOX','PRODUCTION'].includes(tier)?tier:'unknown',
    monthlyLimitUSD:Number.isFinite(limit)?limit:null,indiaSender,
  }
}

export function dryRunInput({host,language},env){
  return smsInput({host,language,destination:env.SMS_TEST_RECIPIENT,code:'000000'},env)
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
  const inspect=process.argv[2]==='--account'
  if(!inspect&&(process.argv[2]!=='--dry-run'||process.env.SMS_DLT_APPROVED!=='true')){
    console.error('Stopped before contacting AWS. Use --templates for the offline DLT drafts.')
    process.exitCode=1
    return
  }
  if(!inspect){
    try{for(const row of templates())dryRunInput(row,process.env)}
    catch(error){console.error(error.message);process.exitCode=1;return}
  }
  const client=new PinpointSMSVoiceV2Client({region:'ap-south-1',maxAttempts:1,ignoreConfiguredEndpointUrls:true})
  try{
    if(inspect){
      console.log(await inspectAccount(client,process.env.SMS_SENDER_ID))
      console.log('Read-only Mumbai snapshot. Check DLT, spend and device approvals separately.')
      return
    }
    await validateRoutes(client,process.env)
    console.log('Six AWS dry runs accepted. No SMS delivered. Live delivery remains disabled.')
  }catch{
    console.error('AWS validation failed. Check the account, region, permissions and approved sender templates.')
    process.exitCode=1
  }finally{client.destroy()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
