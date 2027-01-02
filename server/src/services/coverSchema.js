import {z} from 'zod'
import {paidActive} from '../config/entitlements.js'
// No HTML, third-party URLs, scripts, absolute page positioning or payment overlays.
const color=z.string().regex(/^#[0-9a-f]{6}$/i)
export const text=z.string().trim().min(1).max(128).refine(s=>!/[<>\p{Cc}\p{Cf}]/u.test(s))
const percent=z.number().int().min(0).max(100)
const box=z.tuple([percent,percent,percent,percent]).refine(([x,y,w,h])=>w>=8&&h>=6&&x+w<=100&&y+h<=100)
const layer=z.object({
 kind:z.enum(['title','copy','action','mark','photo']),text,color,
 phone:box,tablet:box,desktop:box,
 size:z.number().int().min(1).max(10),align:z.enum(['left','center','right']),
 photo:z.number().int().min(0).max(4).optional()
}).strict().refine(n=>(n.kind==='photo')===(n.photo!==undefined)&&
 (n.kind!=='mark'||Array.from(n.text).length<=4)&&(n.kind!=='action'||n.text.length<=36))
export const canvas=z.object({
 paper:color,accent:color,font:z.enum(['serif','sans','mono']),symbol:z.enum(['orbit','spark','tile','leaf']),
 layers:z.array(layer).min(1).max(12)
}).strict().refine(s=>s.layers.filter(n=>n.kind==='title').length===1&&
 s.layers.filter(n=>n.kind==='action').length<=1&&s.layers.filter(n=>n.kind==='mark').length<=1)
export const canvasLimit=w=>paidActive(w)&&process.env.RESPONSIVE_STUDIO!=='false'?
 ({starter:5,growth:8,agency:12,enterprise:12}[w.plan]||0):0
export function canvasError(site,w){
 if(!site?.canvas)return
 if(!site.enabled||site.collection||site.canvas.layers.length>canvasLimit(w))return 'Choose a supported website and layer count before saving your cover.'
}
