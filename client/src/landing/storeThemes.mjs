import {products} from '../simple/merchantAnswers.mjs'
import {privateInput,publicLabel} from './freeTools.mjs'
import {validInvitation} from '../simple/presentation.mjs'

// All prices and names belong to the labelled sample collections only.
// When a merchant describes their own products, never invent prices or stock.
export const themes=[
 {name:'Avenue',tone:'white',grid:'tiles'},
 {name:'Muse',tone:'sand',grid:'list'},
 {name:'Pulse',tone:'night',grid:'feature'}
]
export const collections=[
 ['fashion',/fashion|shirts?|clothes|clothi?ng|jeans|wear|boutique|kapd|kapr|dress|sari|saree|handbags?|purses?|leather bags?|कपड़|बुटीक|साड़ी/i,
  ['Fashion','फ़ैशन','Fashion'],'Niva','fashion5 model6 street',
  'men model8 jackets fashion3','Denim jacket|Blush blouse|Biker jacket|Classic tee','डेनिम जैकेट|गुलाबी टॉप|बाइकर जैकेट|टी-शर्ट',[1890,1290,2450,790]],
 ['jewel',/jewel|gold|silver|earrings?|necklace|jhumk|गहन|सोना|चाँदी|ज्वेल/i,
  ['Jewellery','गहने','Jewellery'],'Saaz','chain jewel ear',
  'ring ear chain jewel','Halo ring|Drop earrings|Pendant set|Pearl necklace','अंगूठी|झुमके|पेंडेंट सेट|मोती का हार',[1290,1590,2100,2390]],
 ['bakery',/bak(e|ing)|bread|cake|cookies|mithai|बेकरी|केक|ब्रेड|मिठाई/i,
  ['Bakery','बेकरी','Bakery'],'Flour House','bakery bakery2 food',
  'cake cookies bakery food','Chocolate cake|Chunky cookies|Croissant|Sourdough','चॉकलेट केक|कुकीज़|क्रोइसाँ|ब्रेड',[850,240,160,295]],
 ['skin',/beauty|cosmetic|skincare|skin care|hair|makeup|salon|soap|ब्यूटी|साबुन|सैलून/i,
  ['Beauty','सौंदर्य','Beauty'],'Aira','skincare skin serum',
  'serum cream beauty skin','Face oil|Moisturiser|Daily cleanser|Skin set','फेस ऑयल|क्रीम|क्लेंज़र|स्किन सेट',[650,540,395,1490]],
 ['music',/sound|music|guitar|sitar|tabla|instrument|म्यूज़िक|संगीत|सितार|तबला/i,
  ['Music','संगीत','Music'],'Octave','music guitar mic',
  'mic guitar speaker headphone','Studio mic|Acoustic guitar|Speaker|Headphones','माइक|गिटार|स्पीकर|हेडफ़ोन',[3200,6500,2400,1700]],
 ['sky',/telescope|astronom|night sky|दूरबीन|खगोल/i,
  ['Stargazing','खगोल','Stargazing'],'Orbit','lights telescope lens',
  'lights telescope lens camera','Sky walk|Star map|Digital camera|Instant camera','तारे देखें|तारों का नक्शा|डिजिटल कैमरा|कैमरा',[980,120,23500,6400]],
 ['tech',/gadget|electronics?|tech|camera|mobile|audio|headphone|laptop|मोबाइल|कैमरा|इलेक्ट्रॉनिक/i,
  ['Electronics','इलेक्ट्रॉनिक्स','Electronics'],'Nova','headphone sound tech',
  'headset speaker watch camera','Headphones|Speaker|Watch|Instant camera','हेडफ़ोन|स्पीकर|घड़ी|कैमरा',[1990,3250,2490,7200]],
 ['flowers',/flower|florist|bouquet|फूल|गुलदस्त/i,
  ['Flowers','फूल','Flowers'],'Petal','flower lily roses',
  'tulips lily petals roses','Pink tulips|Spring bouquet|Blush stems|Roses','ट्यूलिप|गुलदस्ता|गुलाबी फूल|गुलाब',[540,790,490,590]],
 ['craft',/ceramic|pottery|craft|handmade|clay|handicraft|\b(?:mugs?|plates?|bowls?|vases?|stoneware|crockery)\b|मिट्टी|हस्तशिल्प|बर्तन|गमले|मग/i,
  ['Craft','हस्तशिल्प','Craft'],'Mitti','clay home decor',
  'vase clay decor2 home','Glazed plates|Stoneware set|Pendant light|Bud vase','प्लेट|सिरेमिक सेट|लैंप|फूलदान',[650,1290,2100,450]],
 ['home',/interior|furniture|home|chair|decor|sofa|lamp|सजावट|फ़र्नीचर|फर्नीचर|सोफा/i,
  ['Home & living','घर की सजावट','Home & living'],'Aangan','lounge chairs studio',
  'chair sofa lamp home','Dining chair|Coral sofa|Floor lamp|Vase set','कुर्सी|सोफा|लैंप|फूलदान सेट',[4500,24900,1990,850]],
 ['fresh',/grocery|grocer|fresh|fruit|vegetable|kirana|sabzi|किराना|फल|सब्ज़?ी/i,
  ['Groceries','किराना','Grocery'],'Khet','fruit fresh veg',
  'fruit2 veg fruit bowl','Apples|Salad mix|Fruit box|Grain bowl','सेब|सलाद|फलों का डिब्बा|अनाज बाउल',[150,110,350,250]],
 ['food',/cafe|food|restaurant|kitchen|tiffin|dhaba|खाना|ढाबा|रेस्टोरेंट/i,
  ['Food','खाना','Food'],'Dawat','kitchen dish plate',
  'dish bowl plate veg','Curry & naan|Lunch bowl|Pancakes|Fresh salad','करी और नान|लंच बाउल|पैनकेक|सलाद',[290,260,210,180]],
 ['other',null,['Other','अन्य','Other'],'Studio','package studio decor2',
  'home watch clay studio','Vases|Watch|Ceramics|Interiors','फूलदान|घड़ी|सिरेमिक|सजावट',[450,980,1150,2400]]
].map(([id,match,title,brand,covers,images,en,hi,prices])=>({
 id,match,title,brand,covers:covers.split(' '),images:images.split(' '),en:en.split('|'),hi:hi.split('|'),prices
}))

export function collectionFor(work,name){
 const detect=text=>collections.find(c=>c.match?.test(text))
 return detect(work)||detect(name)||(work?collections.at(-1):collections[0])
}

export function merchandise(collection,work,language){
 const custom=products(work)
 const names=custom.length?custom:collection[language==='hi'?'hi':'en']
 return names.map((title,i)=>({
  title,image:collection.images[i%collection.images.length],
  price:custom.length?'':String(collection.prices[i])
 }))
}
export const asset=key=>'/store-themes/'+key+'.webp'
export const photo=src=>src.startsWith('blob:')?src:asset(src)
export function validShop({name,headline,action,items}){
 return !!publicLabel(name)&&!!publicLabel(headline)&&validInvitation(action)&&items.length>0&&
  items.every(({title,price})=>title.trim()&&!privateInput(title)&&(!price||/^\d{1,7}$/.test(price)))
}
