import {test} from 'node:test'
import assert from 'node:assert/strict'
import {simpleSetupEnabled} from '../src/config/simpleSetup.js'
import {confirmation} from '../src/services/simpleSetup.js'

const id='507f1f77bcf86cd799439011'
test('first-shop pilot requires an exact production workspace, with test-only wildcard',()=>{
  assert.equal(simpleSetupEnabled(id,{}),false)
  assert.equal(simpleSetupEnabled(id,{SIMPLE_SETUP_WORKSPACES:'*',NODE_ENV:'production'}),false)
  assert.equal(simpleSetupEnabled(id,{SIMPLE_SETUP_WORKSPACES:'*',NODE_ENV:'test'}),true)
  assert.equal(simpleSetupEnabled(id,{SIMPLE_SETUP_WORKSPACES:' '+id+' , other'}),true)
  assert.equal(simpleSetupEnabled(id,{SIMPLE_SETUP_WORKSPACES:id+'a'}),false)
})
test('only an explicit private profile with valid language and named city is accepted',()=>{
  const body={name:'  शर्मा स्टोर ',offer:'दूध',city:'मथुरा',category:'किराना',language:'hi',approved:true}
  assert.equal(confirmation.parse(body).name,'शर्मा स्टोर')
  for(const change of [{name:' '},{offer:''},{category:''},{city:'281001'},{approved:'true'},
    {approved:undefined},{language:'fr'},{workspaceId:id},{publish:true},{about:'a'.repeat(501)},{price:1},{plan:'growth'}]){
    assert.equal(confirmation.safeParse({...body,...change}).success,false)
  }
})
