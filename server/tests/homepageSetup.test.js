import {test} from 'node:test'
import assert from 'node:assert/strict'
import {homepage,homepageFacts,readHomepage} from '../src/services/homepageSetup.js'
import {businessConfirmation} from '../src/services/simpleSetup.js'
import {adaptiveEntryEnabled} from '../src/config/simpleSetup.js'

const domain='bakery.example.com'
const site='https://'+domain+'/'
const input={intent:'web',website:domain,name:'Riya',city:'Agra',country:'India',language:'hi',category:'Bakery',approved:true}
test('new entry requires two opt-ins and accepts no client permission or plan',()=>{
  const id='5'.repeat(24)
  const env={SIMPLE_SETUP_WORKSPACES:id}
  assert.equal(adaptiveEntryEnabled(id,env),false)
  assert.equal(adaptiveEntryEnabled(id,{...env,ADAPTIVE_ENTRY_WORKSPACES:'*'}),false)
  assert.equal(adaptiveEntryEnabled(id,{...env,ADAPTIVE_ENTRY_WORKSPACES:id}),true)
  assert.equal(businessConfirmation.parse(input).website,site)
  assert.ok(businessConfirmation.safeParse({...input,intent:'team',website:undefined}).success)
  for(const extra of [{website:undefined},{intent:'local'},{city:'123'},{name:'1234 5678 9012'},
    {plan:'growth'},{mode:'advanced'},{workspaceId:id},{role:'owner'},{approved:false}])
    assert.equal(businessConfirmation.safeParse({...input,...extra}).success,false)
})
test('only a bare public HTTPS domain may enter the reader',async()=>{
  assert.equal(homepage(domain.toUpperCase()),site)
  for (const value of ['http://'+domain,'https://user@'+domain,'localhost','https://127.0.0.1',
    '192.168.1.1','[::1]','host.internal','printer.local','a.home.arpa',domain+':8000',
    domain+'/login',domain+'?key=abc',domain+'#token','a.test','bad\\name.com','0x7f000001']) {
    assert.equal(homepage(value),null)
    await assert.rejects(readHomepage(value,()=>assert.fail()),/Invalid homepage/)
  }
})
test('import is a bounded, editable suggestion with no contact, price or invented city',()=>{
  const ld={'@type':'Bakery',name:'बेकरी',address:{addressLocality:'आगरा'},telephone:'1234567890'}
  const markup='<script type="application/ld+json">'+JSON.stringify({'@graph':[ld]})+'</script>'
  assert.deepEqual(homepageFacts(markup),{name:'बेकरी',city:'आगरा',category:'Bakery',about:''})
  assert.equal(homepageFacts(markup+markup).city,'')
  assert.deepEqual(homepageFacts('<title>Riya | Bakery</title><meta name="description" content="Contact 1234567890"><script>location.href="bad"</script>'),
    {name:'Riya',city:'',category:'',about:''})
  assert.throws(()=>homepageFacts('<meta name="robots" content="noindex">'))
})
test('unavailable robots, non-home redirects and restricted pages produce manual fallback',async()=>{
  let reads=0
  const policy=(allowed=true,crawlDelay=0)=>async()=>({allowed:()=>allowed,report:{crawlDelay}})
  const read=async(url,root,{allow})=>{
    reads++
    assert.equal(url,site)
    assert.equal(root,site)
    assert.equal(allow(site+'private'),false)
    return {statusCode:200,headers:{},contentType:'text/html',body:'<title>Riya</title>'}
  }
  await assert.rejects(readHomepage(domain,policy(false),read))
  await assert.rejects(readHomepage(domain,policy(true,8),read))
  assert.equal(reads,0)
  assert.equal((await readHomepage(domain,policy(),read)).name,'Riya')
  await assert.rejects(readHomepage(domain,policy(),async()=>({
    statusCode:200,headers:{'x-robots-tag':'noindex'},contentType:'text/html',body:'<title>Private</title>'})))
})
