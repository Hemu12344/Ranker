// The art contains no merchant text, stock photos or external requests.
const cream='#fff0cb',sun='#f5b35c',red='#b64831',jade='#31675d',ink='#253649'
function House({stay}){
 return <>
  <circle cx="296" cy="85" r="51" fill={sun}/>
  <path d="M15 255 100 126l46 45 51-70 186 151Z" fill="#89aa92"/>
  <path d="M62 142h149v129H62z" fill={cream}/>
  <path d="M211 142h117v129H211z" fill="#d99c63"/>
  <path d="M62 142 131 74h121l76 68Z" fill={red}/>
  <path d="M62 142 131 74l80 68Z" fill="#e47d4b"/>
  {[83,126,169,236,279].map(x=><path key={x} d={'M'+x+' 192v-25a11 11 0 0 1 22 0v25Z'} fill={jade}/>)}
  <path d="M120 271v-38a16 16 0 0 1 32 0v38M239 223h59v35h-59Z" fill={ink}/>
  <path d="M21 272h357l-25 16H42Z" fill={jade}/>
  {stay&&<path d="M57 288h277l-38 25H104Z" fill="#77b7c1"/>}
  <path d="M338 273q-24-80 1-153 21 78 5 153ZM54 276q-32-47-7-103 23 53 12 103Z" fill="#497956"/>
 </>
}
function Scene({kind}){
 switch(kind){
 case 'stay':case 'property':return <House stay={kind==='stay'}/>
 case 'supplier':return <>{[[89,161],[205,161],[147,58]].map(([x,y])=><g key={x} transform={'translate('+x+' '+y+')'}>
  <path d="m0 20 54-17 56 17-56 20Z" fill={cream}/><path d="m0 20 54 20v80L0 98Z" fill={sun}/>
  <path d="m54 40 56-20v78l-56 22Z" fill="#ba6d3f"/><path d="m25 12 15-5 55 18v26l-14 5V31Z" fill={red}/>
  <path d="m8 53 25 9v12L8 65Z" fill={cream}/>
 </g>)}</>
 case 'portfolio':return <>
  <path d="M56 119h75l18-32h82l20 32h90v149H56Z" fill={cream}/>
  <path d="M56 152h285v93H56Z" fill={jade}/>
  <circle cx="195" cy="197" r="76" fill={ink} stroke={sun} strokeWidth="9"/>
  <circle cx="195" cy="197" r="50" fill="#4d6c7f"/><circle cx="195" cy="197" r="31" fill={ink}/>
  <circle cx="211" cy="174" r="12" fill={cream}/><path d="M273 128h43v16h-43Z" fill={red}/>
 </>
 case 'travel':return <>
  <circle cx="199" cy="150" r="91" fill={sun}/>
  <path d="M14 266 148 81l119 185Z" fill={jade}/><path d="m104 142 44-61 46 73-46-24Z" fill={cream}/>
  <path d="M104 266 249 117l131 149Z" fill="#699894"/><path d="m208 160 41-43 52 59-47-20-21 15Z" fill={cream}/>
  <path d="M18 266h355l-34 37H57Z" fill="#81b7c1"/><path d="M115 277h145m-66 13h106" stroke={cream} strokeWidth="5"/>
 </>
 case 'events':return <>
  <path d="M82 292V156a117 117 0 0 1 234 0v136" stroke="#be7c41" strokeWidth="11" fill="none"/>
  <path d="m185 230 23 11-70 68Zm0 0-25-71 53 59ZM83 294l32-43 12 36Z" fill={jade}/>
  {[[86,204],[102,124],[163,67],[271,94],[317,159],[264,276],[145,262]].map(([x,y])=><g key={x} transform={'translate('+x+' '+y+')'}>
  {[0,72,144,216,288].map(a=><ellipse key={a} rx="11" ry="18" cy="-17" transform={'rotate('+a+')'} fill={x%2?red:'#d9817e'}/>)}
  <circle r="11" fill={sun}/></g>)}
 </>
 case 'community':return <>{[108,290,199].map((x,i)=><g key={x} transform={'translate('+x+' '+(i===2?0:34)+')'}>
  <circle cy="105" r="40" fill={[sun,'#9d6046','#ce8865'][i]}/>
  <path d="M-61 240v-27a61 61 0 0 1 122 0v27Z" fill={[jade,red,'#ec9c4b'][i]}/>
 </g>)}</>
 case 'vehicle':return <>
  <path d="M42 239v-52l58-17 47-63h115l56 65 37 18v49Z" fill={sun}/>
  <path d="m117 169 42-49h38v49Zm95 0v-49h43l42 49Z" fill={ink}/>
  {[113,285].map(x=><circle key={x} cx={x} cy="236" r="34" stroke={ink} strokeWidth="19" fill={cream}/>)}
  <path d="M44 197h25m258 0h26" stroke={cream} strokeWidth="9"/>
 </>
 case 'professional':return <>
  <path d="M74 295V132l188-82 61 181-181 65Z" fill={jade}/>
  <path d="M110 57h157v223H110Z" fill={cream}/>
  <path d="M130 113h103m-103 30h112m-112 30h72m-72 32h83" stroke="#986845" strokeWidth="5"/>
  <path d="m303 113 12 7-73 152-16 16 4-21Z" fill={red}/><circle cx="152" cy="246" r="18" fill={sun}/>
 </>
 default:return <>
  <rect x="48" y="66" width="304" height="203" rx="18" fill={ink}/><path d="M62 85h276v161H62Z" fill={cream}/>
  <path d="M18 268h364l-28 22H45Z" fill="#7790a4"/>
  <path d="m147 127-42 38 42 38m104-76 42 38-42 38" stroke={jade} strokeWidth="13" fill="none"/>
  <path d="m216 112-34 105" stroke={red} strokeWidth="12"/>
 </>
 }
}
export default function TradeArt({kind}){
 return <svg className="ds-art" viewBox="0 0 400 350" fill="none" aria-hidden="true">
  <ellipse cx="200" cy="294" rx="148" ry="17" fill={ink} opacity=".15"/>
  <Scene kind={kind}/>
 </svg>
}
