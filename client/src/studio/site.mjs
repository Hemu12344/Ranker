import {directions,palettes,plans,picture,words} from './planner.mjs'

export function sectionNames(lang){
 return Object.fromEntries(Object.entries({
  work:['What we offer','हमारी पेशकश','Hum kya karte hain'],about:['About','परिचय','Parichay'],
  gallery:['Gallery','फ़ोटो','Gallery'],faq:['Questions','सवाल','Sawaal'],contact:['Contact','संपर्क','Contact']
 }).map(([k,line])=>[k,words(lang,line)]))
}
const esc=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
export const validEmail=value=>/^[a-z0-9_+.%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value)&&value.length<=128
export const images=site=>{
 const list=directions.find(d=>d.id===site.category).photos.map(picture)
 return [site.cover||list[0],...list.slice(1)]
}
const style=`
*{box-sizing:border-box}
html{scroll-behavior:smooth;color:var(--ink);background:var(--bg);font-family:Arial,sans-serif;overflow-wrap:anywhere}
body,h1,h2,p{margin:0}
header,footer,nav{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}
header,footer{padding:23px 5.5%;font-size:14px}
header>b{max-width:65%;font-size:clamp(20px,3vw,32px);line-height:1.04;letter-spacing:-.055em}
a{color:inherit;text-decoration:none}a:hover{text-decoration:underline}
img{display:block;width:100%;object-fit:cover}
h1,h2{font:normal clamp(42px,7.9vw,112px)/.99 Georgia,serif;letter-spacing:-.062em;text-wrap:balance}
h2{font-size:clamp(31px,5.3vw,76px);margin:0 0 26px}
p{line-height:1.55;font-size:clamp(16px,1.9vw,22px);max-width:660px}
.hero{display:grid;grid-template-columns:1fr .92fr;align-items:center;gap:5%;padding:3% 5.5% 7%}
.hero>div{min-width:0}
.hero p{margin-top:23px}
.hero img{height:clamp(335px,54vw,760px);border-radius:3px}
.cta{display:inline-flex;gap:14px;align-items:center;justify-content:center;padding:15px 23px;margin-top:24px;background:var(--accent);color:var(--bg);font-size:16px;border-radius:40px;max-width:100%;font-weight:600}
.cta:after{content:'';width:9px;height:9px;border-top:1.7px solid;border-right:1.7px solid;transform:rotate(45deg)}
.English .cta,.English header,.English footer,.English h1,.English h2{letter-spacing:-.03em}
section{padding:7% 5.5%;border-top:1px solid color-mix(in srgb,var(--ink) 17%,transparent)}
#work>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(195px,100%),1fr));gap:14px}
article{padding:22px 8px 23px 0;border-top:1px solid currentColor;font-size:clamp(20px,2.35vw,35px);line-height:1.15;letter-spacing:-.03em}
article p{font:400 16px/1.5 system-ui;letter-spacing:normal}
article small{font:12px/1.5 monospace;display:block;margin-bottom:16px;opacity:.7}
#gallery>div{display:grid;grid-template-columns:1.25fr 1fr;gap:16px}
#gallery img{height:36vw;min-height:174px}
#contact{background:var(--ink);color:var(--bg)}
#contact a{font-size:clamp(18px,2.5vw,32px);text-decoration:underline;text-underline-offset:5px}
summary{cursor:pointer;font-weight:bold;font-size:18px;margin:12px 0}
details{border-top:1px solid;padding:6px 0 15px}
footer{font-size:14px}
.Modern h1,.Modern h2{font-family:Arial,sans-serif;font-weight:700}
.Modern .hero{position:relative;isolation:isolate;color:white;min-height:clamp(420px,52vw,840px);padding-top:12%;align-items:end;grid-template-columns:1fr}
.Modern .hero div{max-width:900px}.Modern .hero img{position:absolute;inset:0;width:100%;height:100%;z-index:-2;border-radius:0}
.Modern .hero:after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,#030713b8,#03071325),linear-gradient(0deg,#05081675,transparent);z-index:-1}
.Modern .cta{background:white;color:#111}
.Elegant .hero{grid-template-columns:1fr;justify-items:center;text-align:center;gap:40px}
.Elegant .hero div{max-width:880px}.Elegant .hero p{margin-inline:auto}
.Elegant .hero img{height:clamp(240px,46vw,665px);border-radius:50% 50% 0 0/16% 16% 0 0}
.Elegant header b,.Editorial header b{font-family:Georgia,serif;font-weight:normal}
.Elegant h1{font-style:italic}
[lang=hi] h1,[lang=hi] h2,[lang=hi] b,[lang=hi] article{line-height:1.26;letter-spacing:0}
@media(max-width:620px){
 header{gap:13px;padding-block:20px}header>b{max-width:100%}nav{gap:8px 15px;font-size:13px}
 .hero{grid-template-columns:1fr;gap:26px;padding:8% 5.5%}.hero img{height:72vw}
 .hero p{margin-top:14px}.hero .cta{margin-top:18px}
 h1{font-size:clamp(36px,10.7vw,65px)}section{padding:38px 5.5%}
 .Modern .hero{min-height:430px}.Elegant .hero{gap:26px}
 article{padding:16px 0}article small{margin-bottom:9px}
}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`

// Only escaped text and fixed templates are rendered. Model output cannot
// supply markup, CSS, URLs, navigation targets or executable code.
export function documentFor(site,media){
 const [bg,ink,accent]=palettes[site.palette]
 const names=sectionNames(site.lang)
 const nav=site.order.filter(k=>k in names)
 const photo=i=>'<img alt="" src="'+esc(media[i])+'">'
 const detail=text=>{
  const value=site.services?.find(v=>v.name===text)?.description
  return value?'<p>'+esc(value)+'</p>':''
 }
 const sections={
  work:'<h2>'+names.work+'</h2><div>'+site.items.map((text,i)=>'<article><small>'+String(i+1).padStart(2,'0')+'</small>'+esc(text)+detail(text)+'</article>').join('')+'</div>',
  about:'<h2>'+esc(site.aboutTitle)+'</h2><p>'+esc(site.about)+'</p>',
  gallery:'<h2>'+names.gallery+'</h2><div>'+photo(1)+photo(2)+'</div>',
  faq:'<h2>'+names.faq+'</h2>'+site.faq.map(f=>'<details><summary>'+esc(f.question)+'</summary><p>'+esc(f.answer)+'</p></details>').join(''),
  contact:'<h2>'+esc(site.contact)+'</h2>'+(validEmail(site.email)?'<a href="mailto:'+esc(site.email)+'">'+esc(site.email)+'</a>':'<p>'+esc(site.name)+'</p>')
 }
 const primary=validEmail(site.email)&&nav.includes('contact')?'contact':nav[0]
 const lang=site.lang==='hi'?'hi':'en'
 return '<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
 '<meta name="referrer" content="no-referrer"><title>'+esc(site.name)+' · '+esc(site.headline)+'</title><meta name="description" content="'+esc(site.intro.slice(0,160))+'">'+
 '<style>:root{--bg:'+bg+';--ink:'+ink+';--accent:'+accent+'}'+style+'</style></head><body class="'+(plans.includes(site.layout)?site.layout:'Modern')+'">'+
 '<header id="top"><b>'+esc(site.name)+'</b><nav>'+nav.map(k=>'<a href="#'+k+'">'+names[k]+'</a>').join('')+'</nav></header>'+
 '<main><div class="hero"><div><h1>'+esc(site.headline)+'</h1><p>'+esc(site.intro)+'</p><a class="cta" href="#'+primary+'">'+esc(site.action)+'</a></div>'+photo(0)+'</div>'+
 nav.map(k=>'<section id="'+k+'">'+sections[k]+'</section>').join('')+'</main>'+
 '<footer><b>'+esc(site.name)+'</b><a href="#top">'+words(site.lang,['Back to top','ऊपर जाएँ','Upar jaayein'])+' ↑</a></footer></body></html>'
}
export function asData(blob){
 return new Promise((resolve,reject)=>{
  const file=new FileReader()
  file.onload=()=>resolve(file.result)
  file.onerror=()=>reject(file.error)
  file.readAsDataURL(blob)
 })
}
export async function downloadSite(site){
 const media=await Promise.all(images(site).map(async src=>{
  if(src.startsWith('data:image/'))return src
  const r=await fetch(src,{credentials:'omit'})
  if(!r.ok)throw Error('photo')
  const blob=await r.blob()
  if(!blob.type.startsWith('image/'))throw Error('photo')
  return asData(blob)
 }))
 const url=URL.createObjectURL(new Blob([documentFor(site,media)],{type:'text/html;charset=utf-8'}))
 const a=document.createElement('a')
 a.href=url
 a.download='Growbhaya-website.html'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
