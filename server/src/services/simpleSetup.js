import {privateNumber} from './shopBrief.js'
import {enrollLocalOwner} from './dashboardAccess.js'
import {createHash} from 'node:crypto'
import mongoose from 'mongoose'
import {z} from 'zod'
import Business from '../models/Business.js'
import PlatformAudit from '../models/PlatformAudit.js'
import {simpleSetupEnabled} from '../config/simpleSetup.js'

const text = limit => z.string().trim().min(1).max(limit).regex(/[^\s]/).refine(v=>!privateNumber.test(v))
export const confirmation = z.object({
  approved: z.literal(true),
  language: z.enum(['en','hi','hinglish']),
  name: text(120),
  city: text(100).refine(value=>/\p{L}/u.test(value)),
  offer: text(180),
  category: text(180),
  about: text(500).optional(),
}).strict()

// One first shop per workspace. Reuse the receipt after an ambiguous network
// failure. No changes to the existing Business collection or paid plan.
const objectId = mongoose.Schema.Types.ObjectId
const Receipt = mongoose.model('SimpleSetupReceipt', new mongoose.Schema({
  _id: objectId,
  owner: {type:objectId,required:true},
  business: {type:objectId,required:true},
  digest: {type:String,required:true},
}, {timestamps:true}))

const conflict = res => res.status(409).json({code:'EXISTING_BUSINESS'})
export function confirmFirstShop(Preference) {
  return async (req,res) => {
    const {workspaceId, user} = req
    if (!simpleSetupEnabled(workspaceId)) return res.sendStatus(404)
    const parsed = confirmation.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({code:'INVALID_SETUP'})
    const {name,city,offer,category,language,about} = parsed.data
    const digest = createHash('sha256').update(JSON.stringify(parsed.data)).digest('hex')
    const scope = {userId:user._id,workspaceId}
    const preferences = {mode:'simple',businessType:'small',goal:'sales',language}
    async function replay() {
      const prior = await Receipt.findOne({_id:workspaceId,owner:user._id,digest}).lean()
      if (!prior || !await Business.exists({_id:prior.business,workspaceId,isActive:true})) return conflict(res)
      return res.json({businessId:prior.business,replayed:true})
    }
    try {
      const id = await mongoose.connection.transaction(async session => {
        if (await Business.exists({workspaceId}).session(session)) return null
        const businessId = new mongoose.Types.ObjectId()
        await Receipt.create([{_id:workspaceId,owner:user._id,business:businessId,digest}],{session})
        await enrollLocalOwner(user._id,workspaceId,session)
        await Business.create([{_id:businessId,workspaceId,name,city,country:'India',category,localOffer:offer,description:about || offer}],{session})
        await Preference.updateOne(scope,{$set:preferences},{session,upsert:true,runValidators:true})
        await PlatformAudit.create([{workspace:workspaceId,actor:user._id,action:'confirm_first_shop',
          reason:'Owner confirmed private business profile',after:{businessId}}],{session})
        return businessId
      })
      if (!id) return replay()
      return res.status(201).json({businessId:id,replayed:false})
    } catch (err) {
      if (err.code===11000) return replay()
      throw err
    }
  }
}
