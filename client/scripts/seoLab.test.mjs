import test from 'node:test'
import assert from 'node:assert/strict'
import {tags,compare} from '../src/seoHelpers.mjs'
test('escaped text',()=>assert.ok(tags('</title>','"hello"').includes('&lt;/title&gt;')))
test('different URLs are not compared',()=>assert.equal(compare({url:'a'},{url:'b'}),null))
test('new checks excluded from regression count',()=>assert.deepEqual(compare({url:'a',checks:[{key:'title',title:'Title',status:'passed'},{key:'extra',status:'needs_attention'}]},{url:'a',checks:[{key:'title',status:'needs_attention'}]}),{fixed:['Title'],regressed:[]}))
