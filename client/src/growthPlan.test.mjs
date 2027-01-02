import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,report} from './growthPlan.mjs'
import {runSEOProfileAudit} from '../../server/src/services/seoIntelligence.services.js'
const b={name:'Demo',city:'Mathura',category:'Restaurant',products:['Thali']}
const a=runSEOProfileAudit(b)
test('seven tasks tailored to business',()=>{assert.equal(plan(b,a).length,7);assert.match(plan(b,a)[3],/Thali in Mathura/)})
test('offline listing check',()=>assert.match(plan(b,a)[1],/existing listing/))
test('linked website flow',()=>assert.match(plan(b,runSEOProfileAudit({...b,website:'https://example.org'}))[1],/hours/))
test('report includes evidence and scope',()=>{const s=report(b,{...a,auditedAt:new Date()});assert.match(s,/No external rankings/);assert.ok(a.findings.every(x=>s.includes(x.title)))})
test('city is not repeated',()=>assert.ok(!plan({...b,area:'Sector 63 Noida',city:'Noida'},a)[3].includes('Noida, Noida')))
