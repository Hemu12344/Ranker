import {shopIndustry} from './businessStudio.js'
import {z} from 'zod'
import {enrolled} from '../config/merchantPilot.js'
import {simpleSetupEnabled} from '../config/simpleSetup.js'

// No codes, URLs, prices, fulfilment options or HTML. Only the enquiry
// button can carry text. Treat its value as plain text in every surface.
export const presentationOptions={
 design:['Modern','Editorial','Elegant'],
 tone:['sand','pine','spice','lake','night','violet','bloom'],
 intent:['browse','estimate','visit','dates','bulk','consult','portfolio'],
 first:['Services','About','Gallery','FAQ','Booking','Reviews'],
 grid:['list','tiles','feature'],
 frame:['soft','arch','round','cut']
}
export const storeOptions={
 art:shopIndustry.options,
 cover:['showcase','monogram','statement'],
 spacing:['airy','compact']
}
// Browser and server agree on these local image IDs. A model cannot supply
// a URL, CSS, HTML, a customer-facing claim or an external font.
export const artFields={
 composition:['panorama','split','poster','overlap','gallery','masthead','orbit','folio','ribbon'],
 face:['serif','italic','sans'],
 image:['graphic','clay','vase','ring','jewel','chain','fashion5','model6','jackets','men','camera','lens','arch','villa','lounge','chair','lamp','bakery','cake','cookies','dining','kitchen','fresh','fruit','serum','beauty','cream','petals','roses','flowers','wedding','study','business','creative','art','hands','trip','summit','resort','yoga','salon','tools','clinic','guitar','headphone','watch','tech','lights'],
 crop:['center','top','bottom','left','right']
}
export const refinements={
 mark:['none','petal','facet','sun','loop'],
 button:['square','pill','soft'],
 display:['plain','journal','index','mosaic']
}
export const artDirection=z.object({
 ...Object.fromEntries(Object.entries(artFields).map(([name,values])=>[name,z.enum(values)])),
 ...Object.fromEntries(Object.entries(refinements).map(([k,values])=>[k,z.enum(values).optional()])),
 sequence:z.array(z.enum(presentationOptions.first)).min(2).max(6)
  .refine(row=>new Set(row).size===row.length).optional(),
 paper:z.string().regex(/^#[0-9a-fA-F]{6}$/)
}).strict()
export const presentation=z.object(Object.fromEntries(
 Object.entries(presentationOptions).map(([name,values])=>[name,z.enum(values)])
)).extend({
 direction:artDirection.optional(),
 art:shopIndustry.optional(),
 cover:z.enum(storeOptions.cover).optional(),
 spacing:z.enum(storeOptions.spacing).optional(),
 invitation:z.string().trim().min(2).max(40).regex(/^[\p{L}\p{M} '?&’–-]+$/u).regex(/\p{L}/u)
   .refine(s=>!/(?:password|passcode|otp\b|aadha{0,2}r|आधार|ओटीपी|पासवर्ड|api[ _-]?key)/iu.test(s)).optional()
}).strict()
export const presentations=z.object({
 choices:z.array(presentation).length(3)
  .refine(rows=>new Set(rows.map(p=>p.design)).size===3&&new Set(rows.map(p=>p.grid)).size===3)
}).strict().refine(({choices})=>!choices.some(p=>p.direction)||
 (choices.every(p=>p.direction)&&new Set(choices.map(p=>p.direction.composition)).size===3))

// A fresh generation is one validated batch, never a set of local substitutes.
export const themeBatch=z.object({
 choices:z.array(presentation).length(6).refine(rows=>
   rows.every(row=>row.direction&&row.invitation)&&
   new Set(rows.map(row=>row.direction.composition)).size===6&&
   new Set(rows.map(row=>row.design)).size===3&&new Set(rows.map(row=>row.grid)).size===3)
}).strict()
export function repeatsTheme(previous,next){
 return previous.some(p=>p.composition===next.composition&&p.face===next.face&&
  p.image===next.image&&p.paper.toLowerCase()===next.paper.toLowerCase())
}

export function presentationEnabled(id,env=process.env){
 return env.LOCAL_STUDIO_ENABLED!=='false'&&simpleSetupEnabled(id,env)&&
  enrolled(id,env.LOCAL_ACTION_DESIGN_WORKSPACES,env)
}
