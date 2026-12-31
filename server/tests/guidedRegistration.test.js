import test from 'node:test'
import assert from 'node:assert/strict'
import {ownerMembership,registrationFields,setupAllowed} from '../src/config/guidedRegistration.js'
import {checks,pendingChecks} from '../src/services/managedVerification.js'
import {businessConfirmation,confirmation} from '../src/services/simpleSetup.js'

test('Registration accepts only a bounded choice, preserves legacy inputs and supports rollback',()=>{
  const choice={intent:'local',language:'hinglish'}
  assert.deepEqual(registrationFields(undefined),{})
  assert.deepEqual(registrationFields(choice,{}),{guidedStart:'local',guidedLanguage:'hinglish'})
  assert.equal(registrationFields(choice,{GUIDED_REGISTRATION:'false'}),null)
  for(const extras of [{workspaceId:'other'},{verified:true},{mode:'advanced'},{intent:'admin'},{language:'other'}]){
    assert.equal(registrationFields({...choice,...extras},{}),null)
  }
})
test('Guidance stays with the creating owner and does not grant a different setup path',async()=>{
  for(const guidedStart of ['web','team','local']){
    const workspace={guidedStart,_id:'first',owner:'owner'}
    const req={workspace,workspaceId:'first',user:{_id:'owner'},workspaceRole:'owner'}
    const pro=guidedStart!=='local'
    assert.equal(ownerMembership(workspace).advancedDashboard?.status,pro?undefined:'locked')
    assert.equal(setupAllowed(req,pro),true)
    assert.equal(setupAllowed(req,!pro),false)
    for(const patch of [{user:{_id:'other'}},{workspaceId:'other'},{workspaceRole:'admin'}]){
      assert.equal(setupAllowed({...req,...patch},pro),false)
    }
    assert.deepEqual(await pendingChecks({...req,localShop:false,body:{verified:true}}),pro?[]:checks)
  }
})
test('Only the design name may accompany local preferences, never an entitlement or markup',()=>{
  const details={language:'en',name:'Shop',city:'Pune',category:'Bakery',approved:true}
  const profile={...details,offer:'Bread',preferredDesign:'Editorial'}
  assert.ok(confirmation.safeParse(profile).success)
  assert.equal(confirmation.safeParse({...profile,preferredDesign:'<html>'}).success,false)
  assert.equal(confirmation.safeParse({...profile,plan:'enterprise'}).success,false)
  assert.equal(businessConfirmation.safeParse({...details,country:'India',intent:'team',preferredDesign:'Editorial'}).success,false)
})
