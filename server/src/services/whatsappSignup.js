import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

export const metaId = value => typeof value === 'string' && /^\d{5,30}$/.test(value)
export const hashState = value => createHash('sha256').update(value).digest('hex')
export const newState = () => randomBytes(32).toString('hex')
export const bindingFor = c => createHash('sha256').update(`${c.workspaceId}:${c.businessId}:${c.wabaId}:${c.phoneNumberId}`).digest('hex')
export function signupConfig(env = process.env) {
  if (env.WHATSAPP_EMBEDDED_SIGNUP_ENABLED !== 'true' || env.WHATSAPP_API_ENABLED !== 'true') return null
  const {WHATSAPP_APP_ID: appId, WHATSAPP_SIGNUP_CONFIG_ID: configId, WHATSAPP_TOKEN_ENCRYPTION_KEY: key, WHATSAPP_APP_SECRET: secret, WHATSAPP_GRAPH_VERSION: version} = env
  if (!metaId(appId) || !metaId(configId) || !/^[a-f0-9]{64}$/i.test(key || '') || !secret || secret.length < 16 || !/^v\d+\.\d+$/.test(version || '')) return null
  return {appId,configId,key,secret,version}
}
const aad = c => Buffer.from(`${c.workspaceId}:${c.businessId}:${c.wabaId}:${c.phoneNumberId}`)
export function sealToken(token, c, key) {
  const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv)
  cipher.setAAD(aad(c))
  return [iv,cipher.update(token,'utf8'),cipher.final(),cipher.getAuthTag()].map(b=>b.toString('base64url')).join('.')
}
export function openToken(value,c,key) {
  const [iv,body,tail,tag]=value.split('.').map(x=>Buffer.from(x,'base64url'))
  const cipher=createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv)
  cipher.setAAD(aad(c));cipher.setAuthTag(tag)
  return Buffer.concat([cipher.update(Buffer.concat([body,tail])),cipher.final()]).toString('utf8')
}
const tokenValid = v => typeof v==='string' && v.length>0 && v.length<=4096 && !/\s/.test(v)
async function graph(config,path,{token,query,body}={},fetcher=fetch) {
  const url=new URL(`https://graph.facebook.com/${config.version}/${path}`)
  for(const [key,value] of Object.entries(query||{}))url.searchParams.set(key,value)
  const options={headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(12000)}
  if(token)options.headers.Authorization=`Bearer ${token}`
  if(body){options.method='POST';options.headers['Content-Type']='application/json';options.body=JSON.stringify(body)}
  try{const response=await fetcher(url.toString(),options), data=await response.json();if(!response.ok||data?.error)throw Error();return data}
  catch{throw Error('Meta request failed. Check the granted permissions and account status.')}
}
export async function exchangeSignup(config,code,wabaId,phoneNumberId,fetcher=fetch) {
  if(!metaId(wabaId)||!metaId(phoneNumberId)||!tokenValid(code))throw Error('Invalid signup result.')
  const result=await graph(config,'oauth/access_token',{query:{client_id:config.appId,client_secret:config.secret,code}},fetcher)
  if(!tokenValid(result?.access_token))throw Error('Meta did not provide an integration token.')
  const token=result.access_token
  const info=(await graph(config,'debug_token',{token:`${config.appId}|${config.secret}`,query:{input_token:token}},fetcher))?.data
  if(!info?.is_valid||String(info.app_id)!==config.appId||!Array.isArray(info.scopes)||!['whatsapp_business_management','whatsapp_business_messaging'].every(s=>info.scopes.includes(s)))throw Error('Required Meta permissions are missing.')
  const grants=Array.isArray(info.granular_scopes)?info.granular_scopes.filter(x=>x.scope==='whatsapp_business_management'&&Array.isArray(x.target_ids)):[]
  if(grants.length&&!grants.some(x=>x.target_ids.includes(wabaId)))throw Error('The selected account was not authorised.')
  const data=await graph(config,`${wabaId}/phone_numbers`,{token,query:{fields:'id,display_phone_number,verified_name',limit:'100'}},fetcher)
  const phone=data?.data?.find?.(x=>x.id===phoneNumberId)
  if(!phone||typeof phone.display_phone_number!=='string'||!/^\+?[\d\s().-]{7,35}$/.test(phone.display_phone_number))throw Error('The selected phone does not belong to the authorised WhatsApp account.')
  const expiries=[Number(info.expires_at)*1000,Number(info.data_access_expires_at)*1000,Date.now()+Number(result.expires_in)*1000].filter(x=>Number.isFinite(x)&&x>Date.now())
  if((info.expires_at>0&&info.expires_at*1000<=Date.now())||(info.data_access_expires_at>0&&info.data_access_expires_at*1000<=Date.now()))throw Error('The Meta authorisation expired.')
  return {token,expiresAt:expiries.length?new Date(Math.min(...expiries)):null,displayNumber:phone.display_phone_number,verifiedName:String(phone.verified_name||'').slice(0,120)}
}
export async function subscribeAccount(config,c,fetcher=fetch){
  const result=await graph(config,`${c.wabaId}/subscribed_apps`,{token:c.accessToken,body:{}},fetcher)
  if(result?.success!==true)throw Error('Meta did not confirm webhook subscription.')
}
export async function registerPhone(config,c,pin,fetcher=fetch){
  if(!/^\d{6}$/.test(pin||''))throw Error('Choose a six-digit registration PIN.')
  const result=await graph(config,`${c.phoneNumberId}/register`,{token:c.accessToken,body:{messaging_product:'whatsapp',pin}},fetcher)
  if(result?.success!==true&&result?.success!=='true')throw Error('Meta did not confirm number registration.')
}
