export function shopAction(home,canSee){
  if(home.commerce&&home.returns&&canSee('presence'))return 'returns'
  if(home.commerce&&home.orders&&canSee('presence'))return 'orders'
  if(home.enquiries&&canSee('leads'))return 'enquiries'
  if(home.commerce&&home.outOfStock&&canSee('presence'))return 'outOfStock'
  if(!canSee('presence'))return ''
  if(home.catalogue.status==='new'){
    if(home.store&&home.commerce&&home.activeItems===0)return 'stock'
    if(home.site==='draft')return 'resumeSite'
    if(home.site==='live')return 'liveSite'
    if(home.startWith==='store')return 'new'
    if(home.startWith==='website'||home.plan&&home.plan!=='Trial')return 'buildSite'
  }
  return home.catalogue.status
}
export function shopLinks(home,canSee){
  const options=[
    ['market','presence','market'],[home.site==='new'?'website':'viewWebsite','presence'],
    ['customers','leads'],['reach','scans'],
    ...(home.commerce?[['orders','presence','orders'],['products','presence','products']]:[]),
    ['addList','presence','catalogue'],['grow','growth'],['post','content'],['reviews','reputation'],
  ]
  return options.filter(([,page])=>canSee(page))
}
