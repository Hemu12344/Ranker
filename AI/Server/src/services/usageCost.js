export function estimateTokenCost(usage, provider, model, env=process.env){
 if(!usage)return null
 let ratings={}
 try{ratings=JSON.parse(env.AI_TOKEN_RATES_JSON||'{}')}catch{return {...usage,estimatedCost:null,currency:'USD'}}
 const rate=ratings[provider+':'+model]
 const input=usage.inputTokens,output=usage.outputTokens
 const valid=rate&&[rate.input,rate.output,input,output].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0)
 return {...usage,estimatedCost:valid?Number(((input*rate.input+output*rate.output)/1e6).toFixed(8)):null,currency:'USD',costMethod:valid?'configured_token_rates_only':'not_configured'}
}
