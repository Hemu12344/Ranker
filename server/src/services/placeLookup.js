import SetupBudget from '../models/SetupBudget.js'
import {z} from 'zod'
const input=z.object({query:z.string().trim().min(2).max(160),location:z.string().trim().min(2).max(140)}).strict()
export function profile(p){
 const part=type=>p.addressComponents?.find(c=>c.types?.includes(type))?.longText||''
 return {
  googlePlaceId:p.id,name:p.displayName?.text,category:p.primaryTypeDisplayName?.text,
  address:p.formattedAddress,city:part('locality')||part('postal_town')||part('administrative_area_level_2'),
  state:part('administrative_area_level_1'),country:part('country'),postalCode:part('postal_code'),
  area:part('sublocality_level_1')||part('neighborhood'),phone:p.internationalPhoneNumber,
  website:p.websiteUri,googleBusinessUrl:p.googleMapsUri,hours:p.regularOpeningHours?.weekdayDescriptions?.join('\n')
 }
}
export async function lookup(req,res){
 res.set('Cache-Control','no-store')
 const parsed=input.safeParse(req.body)
 if(!parsed.success)return res.status(400).json({message:'Enter a business name and a city or PIN code.'})
 const key=process.env.GOOGLE_PLACES_API_KEY
 if(!key)return res.status(503).json({message:'Google search is not configured. Enter your details below.'})
 try{
  if(!await SetupBudget.reserve(req.workspaceId,'places'))
   return res.status(429).json({message:'Search limit reached. Enter details manually or try again later.'})
  const response=await fetch('https://places.googleapis.com/v1/places:searchText',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(6500),
   headers:{'Content-Type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'places.id,places.displayName,places.formattedAddress,places.addressComponents,places.primaryTypeDisplayName,places.internationalPhoneNumber,places.googleMapsUri,places.websiteUri,places.regularOpeningHours.weekdayDescriptions,places.businessStatus'},
   body:JSON.stringify({textQuery:parsed.data.query+', '+parsed.data.location,languageCode:'en',pageSize:5})
  })
  if(!response.ok)throw Error()
  const {places=[]}=await response.json()
  res.json({data:places.filter(p=>p.id&&p.displayName?.text&&p.businessStatus!=='CLOSED_PERMANENTLY').map(profile)})
 }catch{return res.status(503).json({message:'Google search is unavailable. Try again or enter your details below.'})}
}
