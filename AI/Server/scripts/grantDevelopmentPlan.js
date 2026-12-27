import {configureDNS} from '../src/config/dns.js'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import Workspace from '../src/models/workspace.js'
dotenv.config()
configureDNS()
if(process.env.NODE_ENV==='production'||process.env.RANKAI_BILLING_MODE!=='test'){
 console.error('Development-only command. Set NODE_ENV=development and RANKAI_BILLING_MODE=test in your local environment.');process.exit(1)
}
const [id,plan='growth']=process.argv.slice(2)
if(!mongoose.isValidObjectId(id)||!['starter','growth','agency'].includes(plan)){console.error('Usage: npm run dev:grant-plan -- <workspace-id> <starter|growth|agency>');process.exit(1)}
try{
 await mongoose.connect(process.env.MONGO_URL)
 const workspace=await Workspace.findOneAndUpdate({_id:id,status:'active'},{$set:{plan,billingMode:'test',paidEndsAt:new Date(Date.now()+30*86400000)}},{returnDocument: 'after'})
 if(!workspace)throw Error('Workspace not found or inactive.')
 console.log('Development plan granted:',workspace.name,workspace.plan,workspace.paidEndsAt.toISOString())
 console.log('No payment collected. Test entitlements cannot be used in production.')
}catch(error){console.error(error.message);process.exitCode=1}finally{await mongoose.disconnect()}
