import test from 'node:test'
import assert from 'node:assert/strict'
import {brief,compare} from '../src/geoView.mjs'
const row={names:['River','River'],hit:false,domains:[],prompt:'कहाँ?',provider:'gemini',date:'2026-12-26'}
test('distinct rival counts ordered by misses',()=>assert.deepEqual(compare([{names:['Sky','River'],hit:true},row]),[{name:'River',total:2,gaps:1},{name:'Sky',total:1,gaps:0}]))
test('offline brief includes question and profile action',()=>{
 const text=brief({name:'Store'},row)
 assert.match(text,/कहाँ/)
 assert.match(text,/public business profile/)
})
test('own citation changes suggested action',()=>assert.match(brief({name:'Store'},{...row,cited:true}),/cited pages/))
