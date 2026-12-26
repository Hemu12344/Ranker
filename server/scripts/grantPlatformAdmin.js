import {configureDNS} from '../src/config/dns.js'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import User from '../src/models/user.js'
dotenv.config()
configureDNS()
const [email,confirmation]=process.argv.slice(2)
if(!email||confirmation!=='CONFIRM_SUPER_ADMIN'){
 console.error('Usage: node scripts/grantPlatformAdmin.js email CONFIRM_SUPER_ADMIN (trusted server operator only)')
 process.exit(1)
}
try{
 await mongoose.connect(process.env.MONGO_URL)
 const user=await User.findOneAndUpdate({email:email.toLowerCase().trim(),status:'active',emailVerified:true},{$set:{platformRole:'super_admin'},$inc:{tokenVersion:1}},{returnDocument: 'after'})
 if(!user)throw Error('Active verified user not found.')
 console.log('Platform operator role assigned. Sign in again. Keep this account protected.')
}catch(error){console.error(error.message);process.exitCode=1}finally{await mongoose.disconnect()}
