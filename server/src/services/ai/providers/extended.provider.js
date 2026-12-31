import BaseAIProvider from './base.provider.js'
import {budgeted,extendedScanProviders,spendWorkspace} from '../../aiSpend.js'

// Direct model answers only. Never label this path as search, citations or
// Google AI Overviews. Authorization is checked again inside worker execution.
export default class ExtendedProvider extends BaseAIProvider {
  constructor(provider,request=fetch){
    super(provider)
    this.request=request
    this.maxRetries=0
  }
  async generateResponse(prompt){
    const provider=this.providerName
    if(!extendedScanProviders(spendWorkspace()).includes(provider))throw Error('Provider unavailable')
    const claude=provider==='claude'
    const model=claude?process.env.ANTHROPIC_MODEL:process.env.PERPLEXITY_MODEL
    const url=claude?'https://api.anthropic.com/v1/messages':'https://api.perplexity.ai/v1/agent'
    const headers=claude?{'x-api-key':process.env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01'}:
      {Authorization:'Bearer '+process.env.PERPLEXITY_API_KEY}
    const body=claude?{model,messages:[{role:'user',content:prompt}],max_tokens:2000}:
      {model,input:prompt,max_output_tokens:2000,tools:[]}
    return this.executeWithRetry(async signal=>{
      const data=await budgeted({provider,model,prompt,maxOutput:2000,action:'scan'},async()=>{
        const response=await this.request(url,{method:'POST',redirect:'error',signal,
          headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)})
        if(!response.ok)throw Object.assign(Error('Provider unavailable'),{status:response.status})
        return response.json()
      })
      const parts=claude?data.content:data.output?.filter(item=>item.type==='message').flatMap(item=>item.content||[])
      const text=parts?.filter(p=>p.type===(claude?'text':'output_text')&&typeof p.text==='string').map(p=>p.text).join('\n').trim()
      if(!text||text.length>50000||data.stop_reason==='max_tokens'||data.status==='incomplete')
        throw Error('Incomplete answer')
      const u=data.usage
      const input=u?.input_tokens,output=u?.output_tokens
      const usage=Number.isSafeInteger(input)&&Number.isSafeInteger(output)?
        {inputTokens:input,outputTokens:output,totalTokens:input+output}:null
      return {provider,text,model:data.model||model,sources:[],usage,evidenceType:'ai_generated'}
    })
  }
}
