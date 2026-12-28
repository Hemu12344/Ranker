import Scan from '../models/Scan.js'
import GrowthEvent from '../models/GrowthEvent.js'
import { eventEnabled } from '../services/monitoringEvidence.js'
import Recommendation from '../models/recommendation.js'
import NotificationPreference from '../models/NotificationPreference.js'
import NotificationCursor from '../models/NotificationCursor.js'
const identity = req=>({user:req.user._id,workspace:req.workspaceId})
export const activityFeed=async(req,res)=>{
 const [prefs,cursor]=await Promise.all([NotificationPreference.findOne(identity(req)).lean(),NotificationCursor.findOne(identity(req)).lean()])
 const p=prefs?.preferences||{},seen=new Date(cursor?.seenThrough||0)
 if(p.inAppNotifications===false)return res.json({success:true,data:{items:[],unread:0,enabled:false}})
 const statuses=['completed','failed'].filter(s=>p[s==='completed'?'scanCompleted':'scanFailed']!==false)
 const tasks=[]
 if(statuses.length)tasks.push(Scan.find({workspaceId:req.workspaceId,status:{$in:statuses}}).select('status completedAt businessId').populate({path:'businessId',match:{workspaceId:req.workspaceId},select:'name'}).sort({completedAt:-1}).limit(40).lean().then(list=>list.filter(x=>x.businessId&&x.completedAt).map(x=>({id:String(x._id),title:x.status==='completed'?'AI scan completed':'AI scan failed',description:x.businessId.name,date:x.completedAt,path:'/dashboard/scans/'+x._id}))))
 if(p.recommendations!==false)tasks.push(Recommendation.find({workspaceId:req.workspaceId,status:'pending'}).select('title createdAt businessId').populate({path:'businessId',match:{workspaceId:req.workspaceId},select:'name'}).sort({createdAt:-1}).limit(40).lean().then(list=>list.filter(x=>x.businessId).map(x=>({id:String(x._id),title:x.title,description:x.businessId.name,date:x.createdAt,path:'/dashboard/recommendations'}))))
 const eventTypes=['competitorActivity','rankingChanges','weeklyReports','websiteIssues','monitoringAlerts'].filter(type=>eventEnabled(type,p))
 if(eventTypes.length) tasks.push(GrowthEvent.find({workspaceId:req.workspaceId,type:{$in:eventTypes}}).select('title description observedAt path businessId').populate({path:'businessId',match:{workspaceId:req.workspaceId},select:'name'}).sort({observedAt:-1}).limit(40).lean().then(list=>list.filter(x=>x.businessId).map(x=>({id:'growth:'+x._id,title:x.title,description:x.businessId.name+' · '+x.description,date:x.observedAt,path:x.path}))))
 const items=(await Promise.all(tasks)).flat().sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,50).map(x=>({...x,unread:new Date(x.date)>seen}))
 res.json({success:true,data:{items,unread:items.filter(x=>x.unread).length,enabled:true}})
}
export const markActivityRead=async(req,res)=>{
 await NotificationCursor.findOneAndUpdate(identity(req),{$max:{seenThrough:new Date()},$setOnInsert:identity(req)},{upsert:true,returnDocument: 'after'})
 res.json({success:true})
}

