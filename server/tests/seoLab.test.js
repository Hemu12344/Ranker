import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectHTML} from '../src/services/websiteAudit.js'
const status=(html,key)=>inspectHTML(html,{},'https://example.com/').find(c=>c.key===key)?.status
test('empty alt supported, missing flagged',()=>{
 assert.equal(status('<img alt="">','image_alt'),'passed')
 assert.equal(status('<img src="a.png">','image_alt'),'needs_attention')
 assert.equal(status('','image_alt'),undefined)
})
test('internal links exclude external and anchors',()=>{
 assert.equal(status('<a href="#nav"><a href="https://other.com/">','internal'),'needs_attention')
 assert.equal(status('<a href="/contact">','internal'),'passed')
})
test('social tags',()=>assert.equal(status('<meta property="og:title" content="Demo">','og_title'),'passed'))
test('duplicate title',()=>assert.equal(status('<title>A</title><title>B</title>','title'),'needs_attention'))
test('second robots directive',()=>assert.equal(status('<meta name="robots" content="index"><meta name="robots" content="none">','index'),'needs_attention'))
test('duplicate canonical',()=>assert.equal(status('<link rel="canonical" href="/"><link rel="canonical" href="/two">','canonical'),'needs_attention'))
