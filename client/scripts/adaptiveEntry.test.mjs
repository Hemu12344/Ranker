import test from 'node:test'
import assert from 'node:assert/strict'
import {applyEntryHint,entrySnapshot,homepageAddress,newEntry,registrationDestination,resumeEntry} from '../src/simple/entryDraft.mjs'
import {emptyDraft,readDraft} from '../src/simple/draft.mjs'
test('registration carries only the chosen experience and language through verification',()=>{
  assert.equal(registrationDestination('?start=web&lang=hi&plan=max&token=discard'),'/onboarding?start=web&lang=hi')
  assert.equal(registrationDestination('?start=owner&lang=hi'),'/onboarding')
  const base=emptyDraft()
  assert.equal(applyEntryHint(base,'?start=web&lang=hi',false).step,'intent')
  for (const step of ['web','team']){
    const draft=applyEntryHint(base,'?start='+step+'&lang=hinglish',true)
    assert.equal(draft.step,step)
    assert.equal(readDraft(JSON.stringify({...draft,until:5}),base,1).step,step)
  }
})
test('resume never restores approval, URL secrets, identity numbers or expired drafts',()=>{
  const data={...newEntry(),name:'Riya',website:'BAKERY.EXAMPLE.COM',review:true,approved:true,workspace:'other'}
  const snapshot=entrySnapshot(data,1)
  assert.equal(snapshot.website,'https://bakery.example.com/')
  const saved=JSON.stringify(snapshot)
  assert.equal(resumeEntry(saved,'web',2).name,'Riya')
  assert.equal(resumeEntry(saved,'web',2).approved,undefined)
  assert.equal(resumeEntry(saved,'web',2).workspace,undefined)
  assert.equal(resumeEntry(saved,'web',snapshot.until),null)
  assert.equal(entrySnapshot({...data,city:'1234-5678-9012'}),null)
  assert.equal(entrySnapshot({...data,website:'example.com?secret=x'}),null)
  for(const site of ['127.0.0.1','sample.internal','server.local','user@shop.in','shop.test','shop.in/login','http://shop.in'])
    assert.equal(homepageAddress(site),'')
})
