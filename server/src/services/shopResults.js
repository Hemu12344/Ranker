import mongoose from 'mongoose'
import StoreOrder from '../models/StoreOrder.js'
import {Lead} from '../routes/leads.js'
import {SiteVisit} from '../routes/siteStats.js'
import {paymentTotals} from './storeFulfilment.js'

// Calendar days in India, labelled as such in all three languages. Same
// creation-date and refund basis as the existing shop insights.
export async function shopResults(scope,commerce,days,now=Date.now()) {
  const day=86400000,offset=19800000
  const since=new Date(Math.floor((now+offset)/day)*day-offset-(days-1)*day)
  const window={$gte:since,$lte:new Date(now)}
  const match={workspaceId:new mongoose.Types.ObjectId(scope.workspaceId),businessId:new mongoose.Types.ObjectId(scope.businessId)}
  const [visits,enquiries,rows]=await Promise.all([
    SiteVisit.countDocuments({...match,started:window}),
    Lead.countDocuments({...match,source:'Website',createdAt:window}),
    commerce?StoreOrder.aggregate([
      {$match:{...match,createdAt:window,testOrder:{$ne:true},paymentMode:{$ne:'test'}}},
      {$group:{_id:null,orders:{$sum:1},...paymentTotals}}
    ]):[],
  ])
  return {days,since,visits,enquiries,...(commerce?{orders:rows[0]?.orders||0,netMinor:rows[0]?.paidMinor||0}:{})}
}
