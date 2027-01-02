// These IDs resolve only to the bundled, credited image library. Never accept
// model-supplied URLs or save a brief, a voice transcript or a data URL here.
const studio='arch villa dining flowers wedding study business creative art hands trip summit resort yoga salon tools clinic'.split(' ')
const shop='clay vase ring jewel chain fashion5 model6 jackets men camera lens lounge chair lamp bakery cake cookies kitchen fresh fruit serum beauty cream petals roses guitar headphone watch tech lights'.split(' ')
export const pictures=['graphic',...shop,...studio]
export const compositions=['panorama','split','poster','overlap','gallery','masthead','orbit','folio','ribbon']
export const faces=['serif','italic','sans']
export const crops=['center','top','bottom','left','right']
export const imagePath=id=>studio.includes(id)?'/studio/'+id+'.webp':shop.includes(id)?'/store-themes/'+id+'.webp':null
export const marks=['none','petal','facet','sun','loop']
export const buttons=['square','pill','soft']
export const displays=['plain','journal','index','mosaic']
const optional={mark:v=>marks.includes(v),button:v=>buttons.includes(v),display:v=>displays.includes(v),
 sequence:v=>Array.isArray(v)&&v.length>=2&&v.length<=6&&new Set(v).size===v.length&&
 v.every(k=>['Services','About','Booking','Gallery','FAQ','Reviews'].includes(k))}
const required=['image','paper','face','crop','composition']
export const validDirection=d=>!!d&&typeof d.paper==='string'&&/^#[\da-f]{6}$/i.test(d.paper)&&
 required.every(k=>Object.hasOwn(d,k))&&Object.keys(d).every(k=>required.includes(k)||(Object.hasOwn(optional,k)&&optional[k](d[k])))&&
 pictures.includes(d.image)&&faces.includes(d.face)&&crops.includes(d.crop)&&compositions.includes(d.composition)

const families=[
 [/jewel|jwell|ornament|jhumk|pendant|bracelet|necklace|rings?\b|gold\b|silver|kundan|आभूषण|गहन|ज्वेल|अंगूठ/i,'jewel ring chain','#302318'],
 [/furnit|chair|sofa|interior|architect|home decor|फर्नीचर|इंटीरियर/i,'arch lounge chair','#373a2f'],
 [/propert|villa|real estate|rental|मकान/i,'villa arch lounge','#213830'],
 [/ceramic|ceramik|potter|clay|tableware|मिट्टी|बर्तन/i,'vase clay hands','#723b25'],
 [/apparel|boutique|cloth|sari|saree|fashion|kurta|dresses|वस्त्र|कपड़|साड़ी/i,'fashion5 model6 jackets','#301c24'],
 [/wedding|events?\b|shaadi|शादी/i,'wedding flowers roses','#542c35'],
 [/photo|portrait|cinema|video|camera|फोटो|कैमरा/i,'lens camera lights','#1b2528'],
 [/bake|baking|bread|cake|cookie|croissant|pastry|बेकरी|केक/i,'bakery cake cookies','#582c18'],
 [/salon|barber|hair|सैलून/i,'salon cream beauty','#513831'],
 [/serum|cosmetic|beauty|skincare|skin care|spa\b|perfume|सौंदर्य/i,'serum cream beauty','#573938'],
 [/cafe|coffee|restaurant|food|kitchen|dining|खाना|रेस्टोरेंट/i,'dining kitchen bakery','#264338'],
 [/fresh|fruit|veg|grocery|किराना|सब्जी/i,'fresh fruit kitchen','#243825'],
 [/flower|flori|bouquet|blossom|फूल/i,'roses petals flowers','#4b2436'],
 [/travel|trek|tour|holiday|यात्रा/i,'trip summit resort','#1b373b'],
 [/hotel|resort|homestay|होटल/i,'resort villa arch','#183644'],
 [/yoga|fitness|योग|फिटनेस/i,'yoga summit trip','#254344'],
 [/music|guitar|audio|संगीत/i,'guitar headphone lights','#272434'],
 [/learn|coach|trainin|tutor|classes|academy|शिक्षा|पढ़ा/i,'study business creative','#173258'],
 [/clinic|medic|dental|health|अस्पताल/i,'clinic graphic business','#184348'],
 [/consult|accountant|lawyer|financ|legal|कर सलाह|फाइनेंस/i,'business tech arch','#1d293d'],
 [/softwar|digit|web design|technology|सॉफ्टवेयर/i,'tech creative lights','#17274c'],
 [/repair|plumb|install|carpenter|मरम्मत/i,'tools graphic hands','#382b23'],
 [/illustrat|paper|notebook|paint|artist|prints|craft|कला/i,'hands art creative','#53322d']
]
// A non-AI comparison set while a model is unavailable or before consent.
// Unknown businesses use abstract artwork instead of unrelated products.
export function localDirection(work,index=0){
 const [,images,paper]=families.find(([match])=>match.test(work))||[null,'graphic graphic graphic','#15382f']
 const i=Math.max(0,index)%6
 return {composition:compositions[i],face:['serif','sans','italic','serif','italic','sans'][i],
   image:images.split(' ')[i%3],crop:['center','center','center','top','right','left'][i],
   paper:[paper,'#f2ede3',paper,'#f9f5ef','#181916','#e9dfd1'][i]}
}
export function inkFor(paper){
 const [r,g,b]=paper.slice(1).match(/../g).map(hex=>{
  const n=parseInt(hex,16)/255
  return n<=.04045?n/12.92:((n+.055)/1.055)**2.4
 })
 return .2126*r+.7152*g+.0722*b>.179?'#000000':'#ffffff'
}
export function brandTokens(direction){
 if(!validDirection(direction))return {}
 return {'--at-chip':direction.paper,'--at-text':inkFor(direction.paper),'--at-paper':direction.paper,'--at-ink':inkFor(direction.paper),
  '--at-type':direction.face==='sans'?'system-ui, sans-serif':'Georgia, "Times New Roman", serif',
  '--at-slant':direction.face==='italic'?'italic':'normal','--at-crop':direction.crop}
}
