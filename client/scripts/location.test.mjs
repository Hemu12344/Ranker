import test from 'node:test'
import assert from 'node:assert/strict'
import {indexPostal} from './location-index.mjs'
import {choices,update} from '../src/src/pages/locationLogic.mjs'
const b={country:'India',state:'UP',city:'Mathura',area:'A'}
const row='IN\t01\tA\tUP\t1\tMathura'
const tree=indexPostal([row,row,'IN\t02\tB\tUP\t1\tOther','US\t03\tC\tUP\t1\tMathura'].join('\n'),'IN')
test('country isolation and duplicate removal',()=>assert.deepEqual(choices(tree,b).area,['A']))
test('district match',()=>assert.deepEqual(choices(tree,{state:'up',city:' other '}).area,['B']))
test('manual place',()=>assert.deepEqual(choices(tree,{...b,city:'Unknown'}).area,[]))
test('country reset',()=>assert.deepEqual(update(b,'country','Japan'),{country:'Japan',state:'',city:'',area:''}))
test('state reset',()=>assert.equal(update(b,'state','Delhi').city,''))
test('district reset',()=>assert.equal(update(b,'city','Other').area,''))
test('locality edit',()=>assert.equal(update(b,'area','New').city,b.city))
