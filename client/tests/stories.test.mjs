import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {audiences, playlist, stories} from '../src/landing/stories.mjs'

test('each audience has four distinct, localised demos and matching media',()=>{
  const ids=new Set()
  for (const audience of Object.keys(audiences)) {
    const items=playlist(audience)
    assert.equal(items.length,4)
    for (const {id,index,intent,title,detail} of items) {
      assert.equal(intent,audience)
      assert.equal(stories[intent][index][0],id)
      assert.match(id,/^(local|web|team)(-[a-z]+)?$/)
      ids.add(id)
      for (const line of [title,detail]) {
        assert.equal(line.length,3)
        assert.ok(line.every(s=>s.trim()))
      }
      const bytes=ext=>readFileSync(new URL('../public/tours/'+id+'.'+ext,import.meta.url))
      const film=bytes('mp4')
      assert.equal(film.toString('ascii',4,8),'ftyp')
      assert.ok(film.indexOf('moov')>0 && film.indexOf('moov')<film.indexOf('mdat'))
      assert.equal(bytes('webp').toString('ascii',8,12),'WEBP')
    }
  }
  assert.equal(ids.size,12)
})
test('signup starts with the chosen audience, alternates all three, and covers all twelve examples',()=>{
  for (const start of Object.keys(audiences)) {
    for (const offset of [0,1]) {
      const list=playlist(start,true,offset)
      assert.equal(list[0].intent,start)
      assert.equal(list[0].index,offset)
      assert.equal(new Set(list.map(s=>s.id)).size,12)
      for(let i=0;i<12;i+=3) assert.equal(new Set(list.slice(i,i+3).map(s=>s.intent)).size,3)
    }
  }
})
