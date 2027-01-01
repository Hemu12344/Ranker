// Closed illustration set. A recommendation may choose a theme, never SVG,
// executable content, third-party assets or a claim about this business.
export default function WorkArt({mark,style}){
 const modern=style==='Modern',editorial=style==='Editorial'
 const gold='var(--sun)',ivory='var(--cream)'
 const accent=modern?'#f8a579':editorial?'#84d2c4':'#c8a0e7'
 const leaf=editorial?'#38836b':'#407869'
 return <svg className="ds-art" data-mark={mark} viewBox="0 0 320 290" fill="none" aria-hidden="true">
  <ellipse cx="160" cy="266" rx="124" ry="8" fill="#080d17" opacity=".19"/>
  <path fill={ivory} opacity=".11" d={modern?'M35 259V106Q35 30 108 30H273V259Z':editorial?
    'M31 176C4 74 150 -23 248 55S281 241 177 251Q48 261 31 176Z':'M44 256V139a116 116 0 0 1 232 0v117Z'}/>
  <g stroke={gold} strokeWidth="2" opacity=".66">
   {!modern&&<path d="M52 247V141a108 108 0 0 1 216 0v106"/>}
   {modern&&<path d="M23 238V99Q23 20 103 20H257"/>}
  </g>
  {mark==='landscape'?<>
   <circle cx={editorial?118:201} cy={modern?88:100} r={modern?45:54} fill={gold}/>
   <path fill="#8bc5ac" d="M32 179 94 101l38 38 24-14 56 54 47-48 31 48Z"/>
   <path fill={leaf} d="M23 202q45-68 133-37l81-48 60 72-12 26Z"/>
   <path fill="#b7d382" d="M20 177q158-44 273 72H56Z"/>
   <path fill="#eab467" d="M293 170Q147 171 50 249h223Z"/>
   <path d="M270 178Q181 186 74 249m218-61q-105 15-177 61m170-43q-57 9-121 43m117-25-62 25" stroke="#ae623e" strokeWidth="6"/>
   <path fill="#225948" d="M74 249Q107 222 163 202 100 198 27 248Z"/>
   <g fill={ivory}><path d="M53 83q14-4 23 7 5-17 27-17-21 6-25 25ZM120 64q9-4 18 4 9-11 19-8-13 5-18 15Z"/></g>
   <path d="M31 190q46-16 101 0" stroke={ivory} strokeWidth="5" strokeLinecap="round"/>
  </>:mark==='making'?<>
   <path d="M63 223 124 57l119 43-61 163Z" fill={accent}/>
   <path d="M113 74h111v168H113z" fill={ivory}/>
   <path d="M132 97h72m-72 14h49m-49 14h61" stroke={leaf} strokeWidth="5"/>
   <path d="m255 54 16 10-81 139-24 15 7-25Z" fill={gold}/>
   <circle cx="92" cy="176" r="52" fill={leaf}/>
   <path d="M92 135v82m-41-41h82m-69-28 56 56m-56 0 56-56" stroke={gold} strokeWidth="8"/>
   <circle cx="92" cy="176" r="24" fill={ivory}/>
  </>:mark==='sound'?<>
   <circle cx="146" cy="148" r="103" fill="#122533"/>
   {[96,86,74,62,53].map(r=><circle key={r} cx="146" cy="148" r={r} stroke={accent} strokeWidth="2" opacity=".6"/>)}
   <circle cx="146" cy="148" r="42" fill={accent}/><circle cx="146" cy="148" r="7" fill="#122533"/>
   <path d="M276 91v84l-61 58" stroke={ivory} strokeWidth="12" strokeLinecap="round"/>
   <circle cx="276" cy="91" r="15" fill={gold}/>
  </>:<g transform={modern?'translate(156 144)':editorial?'translate(156 144) rotate(20)':'translate(156 144) rotate(-15)'}>
   {Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+i*30+')'}
    d={modern?'M0 0v-105h31V-54Z':editorial?'M0 0Q-44-52 0-112Q35-55 0 0':'M0 0Q-32-84 0-114Q73-43 0 0'}
    fill={[gold,ivory,accent][i%3]} opacity=".92"/>)}
   <circle r="34" fill="var(--deep)"/><circle r="21" fill={ivory}/>
  </g>}
  <path d="m274 24 5 17 16 5-16 5-5 16-5-16-16-5 16-5ZM33 77l3 11 11 3-11 3-3 11-3-11-11-3 11-3Z" fill={gold}/>
 </svg>
}
