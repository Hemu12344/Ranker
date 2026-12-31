// The order is editorial. IDs resolve only to first-party assets in public/tours.
export const audiences = {
  local: ['Local business', 'स्थानीय व्यवसाय', 'Local business'],
  web: ['Website growth', 'वेबसाइट की पहुँच', 'Website growth'],
  team: ['Agency', 'एजेंसी', 'Agency'],
}

export const stories = {
  local: [
    ['local', ['From a voice note to a website', 'आवाज़ से वेबसाइट तक', 'Baat se website tak'],
      ['Meera describes her shop and picks a design.', 'मीरा दुकान के बारे में बताकर डिज़ाइन चुनती हैं।', 'Meera dukaan ke baare mein batakar design chunti hain.']],
    ['local-shop', ['A bakery takes orders', 'बेकरी में ऑनलाइन ऑर्डर', 'Bakery ka online order'],
      ['Choose a cake, check the total and pick it up.', 'केक चुनें, कुल दाम देखें और दुकान से लें।', 'Cake chunein, total dekhein aur shop se lein.']],
    ['local-book', ['Salon appointments', 'सैलून की बुकिंग', 'Salon booking'],
      ['A customer requests a time. The salon confirms.', 'ग्राहक समय चुनता है। सैलून पुष्टि करता है।', 'Customer time chunta hai. Salon confirm karta hai.']],
    ['local-route', ['Track a delivery', 'डिलीवरी का रास्ता', 'Delivery track karein'],
      ['See the route and estimated arrival time.', 'रास्ता और पहुँचने का अनुमानित समय देखें।', 'Route aur pahunchne ka andaaza dekhein.']],
  ],
  web: [
    ['web', ['Compare AI answers', 'AI के जवाबों की तुलना', 'AI answers compare karein'],
      ['See which answers mention Meera’s shop.', 'देखें किन जवाबों में मीरा की दुकान का नाम है।', 'Kaun se answers mein Meera ki shop ka naam hai?']],
    ['web-title', ['A clearer search title', 'खोज में बेहतर शीर्षक', 'Behtar search title'],
      ['Replace a generic title with the product and city.', 'शीर्षक में उत्पाद और शहर का नाम जोड़ें।', 'Title mein product aur city ka naam jodein.']],
    ['web-sources', ['Check AI citations', 'AI के स्रोत जाँचें', 'AI ke sources check karein'],
      ['Compare opening hours on two cited pages.', 'दोनों स्रोतों पर दुकान का समय मिलाएँ।', 'Dono sources par dukaan ka time milayein.']],
    ['web-leads', ['Where leads come from', 'पूछताछ कहाँ से आई?', 'Enquiries kahaan se aayi?'],
      ['Compare search, AI referrals and direct visits.', 'खोज, AI और सीधे आए ग्राहकों की तुलना करें।', 'Search, AI aur direct visits compare karein.']],
  ],
  team: [
    ['team', ['Compare competitors', 'प्रतिस्पर्धियों की तुलना', 'Competitors compare karein'],
      ['Count brand mentions in the same 20 answers.', 'उन्हीं 20 जवाबों में हर ब्रांड का ज़िक्र गिनें।', 'Wahi 20 answers mein brand mentions ginein.']],
    ['team-branches', ['Three branches in Jaipur', 'जयपुर में तीन शाखाएँ', 'Jaipur mein teen branches'],
      ['Find the branch with the most enquiries.', 'देखें सबसे ज़्यादा पूछताछ किस शाखा में हुई।', 'Kis branch mein sabse zyada enquiries aayi?']],
    ['team-access', ['Team permissions', 'टीम की अनुमतियाँ', 'Team ki permissions'],
      ['Limit an editor to one client location.', 'एडिटर को एक ही शाखा की अनुमति दें।', 'Editor ko sirf ek branch ka access dein.']],
    ['team-report', ['A report for one client', 'हर क्लाइंट की अलग रिपोर्ट', 'Har client ki alag report'],
      ['Check the reporting period and recipient.', 'तारीख और पाने वाले का नाम जाँचें।', 'Report ki date aur recipient check karein.']],
  ],
}

export function playlist(start, mixed = false, offset = 0) {
  const keys = Object.keys(stories)
  const first = keys.indexOf(start)
  const order = mixed ? [...keys.slice(first), ...keys.slice(0, first)] : [start]
  return stories[start].flatMap((_, i) => order.map(intent => {
    const group = stories[intent]
    const index = (i + offset) % group.length
    const [id, title, detail] = group[index]
    return {intent, index, id, title, detail}
  }))
}
