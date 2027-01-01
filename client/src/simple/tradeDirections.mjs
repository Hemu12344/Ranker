// Extra pilot trades share the same enquiry, store and appointment contracts.
// These labels request a conversation. They do not imply availability or a sale.
export const trades={
 stay:{
  match:/\b(hotel|resort|homestay|guest house|hostel|villa)\b|होटल|होमस्टे|धर्मशाला/i,
  title:['Hotels & stays','होटल और ठहराव','Hotel aur homestay'],
  subject:['Rooms & stays','कमरे और सुविधाएँ','Rooms aur facilities'],
  action:['Ask about dates','तारीख पूछें','Dates poochhein'],
  look:['Studio','Ocean','Elegant','fashion'],recipe:['lake','showroom','book','arch']
 },
 property:{
  match:/real estate|property dealer|properties|realtor|apartments?|मकान|प्रॉपर्टी|फ्लैट/i,
  title:['Real estate','मकान और ज़मीन','Property'],
  subject:['Listings','उपलब्ध प्रॉपर्टी','Listings'],
  action:['Request a viewing','देखने का समय पूछें','Visit ka time poochhein'],
  look:['Consultancy','Forest','Modern','fashion'],recipe:['sand','spread','clean','soft'],visit:true
 },
 supplier:{
  match:/wholesale|manufacturer|distributor|bulk suppl|थोक|निर्माता|होलसेल/i,
  title:['Wholesale & manufacturing','थोक और निर्माण','Wholesale aur manufacturing'],
  subject:['Product range','उत्पाद','Product range'],
  action:['Ask for bulk pricing','थोक के दाम पूछें','Thok ke daam poochhein'],
  look:['Classic','Forest','Modern','grocery'],recipe:['pine','spread','clean','cut']
 },
 events:{
  match:/event plan|wedding|banquet|decorator|शादी|टेंट हाउस|इवेंट/i,
  title:['Events & weddings','आयोजन और शादी','Shaadi aur events'],
  subject:['Event packages','आयोजन के पैकेज','Event packages'],
  action:['Ask about a date','तारीख पूछें','Date poochhein'],
  look:['Studio','Plum','Elegant','fashion'],recipe:['bloom','poster','display','arch']
 },
 portfolio:{
  match:/photograph|portfolio|designer|videograph|artists?|architecture|architects?|फोटोग्राफ|कलाकार/i,
  title:['Creative portfolio','कला और डिज़ाइन','Creative portfolio'],
  subject:['Selected work','चुनिंदा काम','Hamare projects'],
  action:['Discuss a project','प्रोजेक्ट पर बात करें','Project ki baat karein'],
  look:['Studio','Ocean','Editorial','fashion'],recipe:['night','showroom','book','soft']
 },
 software:{
  match:/software|saas\b|mobile apps?|web development|सॉफ्टवेयर|सॉफ़्टवेयर/i,
  title:['Software & apps','सॉफ़्टवेयर और ऐप','Software aur apps'],
  subject:['Solutions','समाधान','Solutions'],
  action:['Request a demo','डेमो माँगें','Demo maangein'],
  look:['Consultancy','Ocean','Modern','menu'],recipe:['violet','spread','clean','round']
 },
 community:{
  match:/\b(ngo|nonprofit|non-profit|charity|community|foundation)\b|संस्था|समुदाय/i,
  title:['Community & nonprofit','समुदाय और संस्था','Community aur NGO'],
  subject:['Programmes','कार्यक्रम','Programmes'],
  action:['Get involved','हमसे जुड़ें','Hamse judein'],
  look:['Classic','Forest','Editorial','menu'],recipe:['pine','poster','book','round']
 },
 travel:{
  match:/travels?|tourism|tour packages?|taxi|यात्रा|ट्रैवल|टैक्सी/i,
  title:['Travel & tours','यात्रा और पर्यटन','Travel aur tours'],
  subject:['Trips','यात्राएँ','Trips'],
  action:['Plan a trip','यात्रा पर बात करें','Trip plan karein'],
  look:['Studio','Ocean','Editorial','fashion'],recipe:['lake','showroom','display','cut']
 },
 vehicle:{
  match:/automotive|car wash|car repair|bike repair|garage|car service|two.wheeler|गैरेज|गैराज|कार सर्विस/i,
  title:['Vehicle services','वाहन सेवाएँ','Vehicle services'],
  subject:['Workshop services','वर्कशॉप सेवाएँ','Workshop services'],
  action:['Ask for an estimate','खर्च पूछें','Kharcha poochhein'],
  look:['Classic','Ocean','Modern','menu'],recipe:['night','spread','clean','cut'],visit:true
 },
 professional:{
  match:/accountant|consultant|tax consult|legal|law firm|advocate|lawyer|advisory|वकील|सलाहकार/i,
  title:['Professional services','पेशेवर सेवाएँ','Professional services'],
  subject:['Expertise','विशेषज्ञता','Expertise'],
  action:['Request a consultation','सलाह माँगें','Consultation maangein'],
  look:['Consultancy','Forest','Elegant','menu'],recipe:['sand','showroom','book','arch'],visit:true
 }
}
export const detectTrade=text=>Object.keys(trades).find(key=>trades[key].match.test(text))
export const tradeFields=field=>Object.fromEntries(Object.entries(trades).map(([key,value])=>[key,value[field]]))
