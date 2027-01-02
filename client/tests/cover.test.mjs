import test from 'node:test'
import assert from 'node:assert/strict'
import {adjust,newLayer,validCover} from '../src/v2/cover.mjs'
test('Bounds hold on every screen and resizing never moves another viewport',()=>{
 const n=newLayer('title',[])
 const desktop=n.desktop
 n.phone=adjust(n.phone,100,-50,false)
 assert.deepEqual(n.phone,[14,0,86,20])
 assert.deepEqual(adjust(n.phone,-120,400,true),[14,0,8,100])
 assert.deepEqual(desktop,[7,5,86,20])
 assert.equal(validCover({layers:[n]}),false)
 n.text='नया काम'
 assert.ok(validCover({layers:[n]}))
 const photo={...newLayer('photo',[n]),text:'Handmade'}
 assert.equal(validCover({layers:[n,photo]}),false)
 assert.ok(validCover({layers:[n,photo]},[{src:'uploaded'}]))
})
