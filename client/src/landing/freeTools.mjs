// No fetches, persistence or credit use. Work only with text the visitor can review.
export function privateInput(text){
  return /[<>@\p{Cc}\p{Cf}]|(?:\p{N}[ .()-]*){8,}|(?:https?:|www\.)|(?:password|token|api[_-]?key)\s*[:=]/iu.test(text)
}

export function publicLabel(value){
  const label=value.trim().replace(/ +/g,' ')
  return label.length>=2&&label.length<=60&&/\p{L}/u.test(label)&&!privateInput(label)?label:''
}

export function inspectAddress(raw){
  const input=raw.trim()
  if(!input||input.length>200||/[\s@?#\\<>\p{Cc}\p{Cf}]|(?:\p{N}-*){8,}/u.test(input))return null
  const match=input.match(/^(?:(https?):\/\/)?([a-z0-9.-]+)(\/[^:]*)?$/i)
  if(!match)return null
  try{
    const url=new URL(match[1]?input:'https://'+input)
    const host=url.hostname
    if(!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)||
        /\.(?:local|internal|localhost|invalid|test|example|onion|lan|home|arpa)$/.test(host))return null
    const path=decodeURIComponent(url.pathname)
    if(privateInput(path)||/[?#\\]|%(?:[0-9a-f]{2})|(?:^|\/)(?:reset|verify|invite|token|auth)(?:\/|$)/i.test(path))return null
    const parts=path.split('/').filter(Boolean)
    const brand=host.replace(/^www\./,'').split('.')[0]
    const slug=parts.at(-1)?.replace(/[-_]+/g,' ').trim()
    const title=[slug,brand].filter(Boolean).map(part=>part[0].toUpperCase()+part.slice(1)).join(' | ')
    return {host,path,title,secure:match[1]?url.protocol==='https:':null,depth:parts.length,
      clean:!/[A-Z_ ]|--|\/\//.test(path),brief:input.length<=75}
  }catch{return null}
}

export function compareMentions(total,client,rival){
  if(![total,client,rival].every(n=>/^\d{1,4}$/.test(n)))return null
  if(+total<1||+client>+total||+rival>+total)return null
  const pct=count=>Math.round(count*1000/total)/10
  return {client:pct(client),rival:pct(rival),gap:pct(client-rival)}
}
