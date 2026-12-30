import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { getPlanStatus, hasTool, billingEnabled } from '../src/config/entitlements.js'
import { verifyHmac, matchesCapturedPayment } from '../src/services/paymentProof.js'
import { isPublicIPv4, parseAuditURL, inspectHTML } from '../src/services/websiteAudit.js'
import { compareScans, evidenceGaps, localPrompts } from '../src/services/visibilityTools.js'
import { normalizePrompt, classifyPromptIntent, buildBusinessPromptSuggestions } from '../src/services/ai/prompt.generator.js'
import { normalizeResponse } from '../src/services/ai/normalizers/response.normalizer.js'
import { analyzeMention } from '../src/services/ai/analyzers/mention.analyzer.js'
import { analyzeContext } from '../src/services/ai/analyzers/context.analyzer.js'
import { analyzeSentiment } from '../src/services/ai/analyzers/sentiment.analyzer.js'
import { analyzePosition } from '../src/services/ai/analyzers/position.analyzer.js'
import { authorize } from './helpers.js'
import requireWorkspaceRole from '../src/middleware/requireWorkspaceRole.js'
import { requireActivePlan, requireTool } from '../src/middleware/requireEntitlement.js'
const now=new Date('2026-01-01'),future=new Date('2026-02-01'),past=new Date('2025-12-31')
test('seven-day trial status enforces expiration and suspended workspace',()=>{
 assert.equal(getPlanStatus({status:'active',plan:'trial',trialEndsAt:future},now).allowed,true)
 assert.equal(getPlanStatus({status:'active',plan:'trial',trialEndsAt:past},now).status,'trial_expired')
 assert.equal(getPlanStatus({status:'suspended',plan:'trial',trialEndsAt:future},now).allowed,false)
})
test('paid tools require active paid expiration and correct tier',()=>{
 const workspace={status:'active',plan:'starter',paidEndsAt:future,billingMode:'live'}
 assert.equal(hasTool(workspace,'website_audit',now),true)
 assert.equal(hasTool(workspace,'scan_compare',now),false)
 assert.equal(hasTool({...workspace,plan:'growth'},'scan_compare',now),true)
 assert.equal(hasTool({...workspace,paidEndsAt:past},'website_audit',now),false)
 assert.equal(hasTool({...workspace,paidEndsAt:null},'website_audit',now),false)
 assert.equal(hasTool({...workspace,billingMode:'test'},'website_audit',now,{NODE_ENV:'production',RANKAI_BILLING_MODE:'test'}),false)
})
test('billing only enables with explicit mode and matching key prefix',()=>{
 const env={RAZORPAY_KEY_ID:'rzp_test_example',RAZORPAY_KEY_SECRET:'test-secret',RAZORPAY_WEBHOOK_SECRET:'test-webhook',RANKAI_BILLING_MODE:'test',NODE_ENV:'development'}
 assert.equal(billingEnabled(env),true)
 assert.equal(billingEnabled({...env,NODE_ENV:'production'}),false)
 assert.equal(billingEnabled({...env,RAZORPAY_WEBHOOK_SECRET:''}),false)
})
test('role middleware fails closed',()=>{
 assert.equal(authorize(requireWorkspaceRole('owner','admin'),{workspaceRole:'client_viewer'}),403)
 assert.equal(authorize(requireWorkspaceRole('owner','admin'),{workspaceRole:'owner'}),200)
 assert.equal(authorize(requireWorkspaceRole('owner'),{workspaceRole:'owner',user:null}),401)
})
test('API gate prevents trial advanced tool access',()=>{
 assert.equal(authorize(requireTool('portfolio'),{workspace:{plan:'trial',status:'active',trialEndsAt:new Date(Date.now()+10000)}}),402)
 assert.equal(authorize(requireActivePlan,{workspace:{plan:'trial',status:'active',trialEndsAt:new Date(0)}}),402)
})
test('payment signature rejects tampering and capture must match order',()=>{
 const signature=createHmac('sha256','secret').update('order_abc|pay_def').digest('hex')
 assert.equal(verifyHmac('order_abc|pay_def',signature,'secret'),true)
 assert.equal(verifyHmac('order_other|pay_def',signature,'secret'),false)
 assert.equal(verifyHmac('order_abc|pay_def','bad','secret'),false)
 const order={providerOrderId:'order_abc',amount:99900,currency:'INR'}
 const payment={id:'pay_def',order_id:'order_abc',status:'captured',amount:99900,currency:'INR'}
 assert.equal(matchesCapturedPayment(payment,order),true)
 for(const changed of [{amount:1},{captured:false},{status:'authorized'},{order_id:'order_other'},{amount_refunded:1},{currency:'USD'}])assert.equal(matchesCapturedPayment({...payment,...changed},order),false)
})
test('website audits reject internal hosts, unsafe URLs and non-public IPs',()=>{
 for(const ip of ['127.0.0.1','10.1.2.3','169.254.169.254','192.168.1.1','172.16.0.1','100.64.0.1','0.0.0.0','::1','198.18.0.1','203.0.113.1'])assert.equal(isPublicIPv4(ip),false,ip)
 assert.equal(isPublicIPv4('8.8.8.8'),true)
 for(const value of ['file:///etc/passwd','http://localhost','http://127.0.0.1','http://0x7f000001','http://[::1]','https://user:pass@example.com','http://example.com:8080','http://a.internal'])assert.throws(()=>parseAuditURL(value))
 assert.equal(parseAuditURL('https://example.com/').hostname,'example.com')
})
test('static SEO findings distinguish observed fields, omitted meta and noindex',()=>{
 const checks=inspectHTML('<html lang="hi"><head><title>Actual page title</title><meta name="robots" content="noindex"><script type="application/ld+json">{"@type":"LocalBusiness"}</script></head><body><h1>Services</h1></body></html>',{},'https://example.com/')
 const map=Object.fromEntries(checks.map(c=>[c.key,c]))
 assert.equal(map.title.observation,'Actual page title');assert.equal(map.description.status,'needs_attention');assert.equal(map.index.status,'needs_attention');assert.equal(map.schema.status,'passed')
})
const response=(prompt,mention,extra={})=>({provider:'openai',model:'configured-model',prompt,status:'completed',rawResponse:'Sample result',evidenceType:'ai_generated',geoAnalysis:{mentionStatus:mention?'mentioned':'not_mentioned'},...extra})
test('comparable scan deltas exclude failed, mock, changed model, uncertain, duplicate and unmatched pairs',()=>{
 const before={results:[response('one',false),response('two',true),response('three',false),response('different model',true),response('mock',true,{provider:'mock'}),response('duplicate',true),response('duplicate',true)]}
 const after={results:[response('one',true),response('two',true),response('three',true),response('different model',true,{model:'new'}),response('mock',true,{provider:'mock'}),response('duplicate',false),response('unmatched',true)]}
 const value=compareScans(before,after);assert.equal(value.total,3);assert.equal(value.beforeCount,1);assert.equal(value.afterCount,3);assert.equal(value.deltaPoints,66.7)
 assert.equal(compareScans({results:[response('one',false)]},{results:[response('one',true)]}).deltaPoints,null)
})
test('evidence gaps exclude branded prompts, mock, and AI-generated URLs',()=>{
 const data=evidenceGaps([{_id:'scan',results:[response('best bakery',false,{sources:[{url:'https://fake.test/'}]}),response('RankAI bakery',false),response('near bakery',false,{evidenceType:'search_grounded',sources:[{url:'https://example.com/page'}]}),response('mock',false,{provider:'mock'})]}],{name:'RankAI',website:'https://example.com'},[])
 assert.equal(data.responses,2);assert.equal(data.grounded,1);assert.equal(data.missing,2);assert.equal(data.domains.length,1);assert.equal(data.domains[0].ownDomain,true)
})
test('Hindi prompts and Unicode normalization preserve meaningful text',()=>{
 assert.equal(normalizePrompt(' Best   services! '),'best services')
 assert.ok(normalizePrompt('मथुरा में सेवा').includes('मथुरा'))
 assert.equal(classifyPromptIntent('Compare two businesses'),'comparison')
 assert.equal(classifyPromptIntent('Best services near me'),'local')
 assert.ok(localPrompts({category:'bakery',city:'Mathura'}).some(x=>x.language==='Hindi'&&x.text.includes('Mathura')))
 assert.ok(buildBusinessPromptSuggestions({name:'Example Shop',category:'bakery',city:'Mathura'}).some(x=>x.includes('Mathura')))
})
test('grounding uses only provider metadata with valid HTTP URLs',()=>{
 const data=normalizeResponse({provider:'openai',prompt:'test',response:'text',evidenceType:'search_grounded',sources:[{url:'https://example.com'},{url:'javascript:alert(1)'}]})
 assert.equal(data.sources.length,1);assert.equal(data.evidenceType,'search_grounded')
 assert.equal(normalizeResponse({provider:'openai',prompt:'test',response:'text https://example.com'}).evidenceType,'ai_generated')
})
test('mention matching is word-boundary aware and ambiguous short names are not definite',()=>{
 assert.equal(analyzeMention({name:'Acme Clinic'},'Acme Clinic serves Mathura.').mentioned,true)
 assert.equal(analyzeMention({name:'Acme Clinic'},'Acme Clinics serves Delhi.').mentioned,false)
 assert.equal(analyzeMention({name:'Star',city:'Mathura'},'A star is visible.').mentionStatus,'uncertain')
 assert.equal(analyzeMention({name:'मथुरा सेवा'},'मथुरा सेवा उपलब्ध है।').mentioned,true)
})
test('context warnings override recommendation and sentiment matches complete words',()=>{
 const business={name:'Acme Clinic'},r='Acme Clinic is not recommended.'
 assert.equal(analyzeContext(business,r,analyzeMention(business,r)).isRecommended,false)
 assert.equal(analyzeSentiment('Acme Clinic is excellent.','Acme Clinic is excellent.').sentiment,'positive')
})
test('position requires a numbered list and complete name',()=>{
 const business={name:'Acme Clinic'}
 assert.equal(analyzePosition(business,'1. Other Clinic\n2. Acme Clinic').position,2)
 assert.equal(analyzePosition(business,'Acme Clinic is great').position,null)
})

import {estimateTokenCost} from '../src/services/usageCost.js'
test('cost estimates use explicitly configured token rates only',()=>{
 const usage={inputTokens:1000000,outputTokens:100000}
 assert.equal(estimateTokenCost(usage,'openai','model',{}).estimatedCost,null)
 assert.equal(estimateTokenCost(usage,'openai','model',{AI_TOKEN_RATES_JSON:'{"openai:model":{"input":2,"output":4}}'}).estimatedCost,2.4)
})
